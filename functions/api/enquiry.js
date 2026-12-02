// Cloudflare Pages Function: POST /api/enquiry
// Validates the enquiry, then writes it to Firestore (REST) with a service account.
// Required: FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY.
// Optional: KV binding RATE (rate limit); RESEND_API_KEY + NOTIFY_EMAIL_TO + NOTIFY_EMAIL_FROM (email the shop after the Firestore write).

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }
  });
const bad = (status, error) => json({ ok: false, error }, status);

const MAX_BODY = 10000;
const UNAVAILABLE = "Enquiries are temporarily unavailable. Please call or WhatsApp us.";

// Returns a trimmed string, or null when the value is not a string or is longer than max (never silently truncates).
const text = (v, max, multiline = false) => {
  if (typeof v !== "string") return null;
  const s = v
    .replace(/\r\n?/g, "\n")
    .replace(multiline ? /[\u0000-\u0008\u000b-\u001f\u007f]/g : /[\u0000-\u001f\u007f]/g, " ")
    .trim();
  return s.length <= max ? s : null;
};

const b64u = bytes => {
  let bin = "";
  for (const b of new Uint8Array(bytes)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const enc = value => b64u(new TextEncoder().encode(value));

async function getFirebaseToken(env) {
  const now = Math.floor(Date.now() / 1000);
  const header = enc(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = enc(JSON.stringify({
    iss: env.FIREBASE_CLIENT_EMAIL,
    scope: "https://www.googleapis.com/auth/datastore",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600
  }));

  // Accept the key pasted with real newlines, literal "\n", or wrapped in quotes.
  const b64 = String(env.FIREBASE_PRIVATE_KEY)
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/-----[^-]+-----/g, "")
    .replace(/\\n|\s/g, "");
  const key = await crypto.subtle.importKey(
    "pkcs8",
    Uint8Array.from(atob(b64), c => c.charCodeAt(0)),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(`${header}.${payload}`));

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${header}.${payload}.${b64u(sig)}`
    }),
    signal: AbortSignal.timeout(8000)
  });
  if (!res.ok) throw new Error(`Google token endpoint ${res.status}: ${await res.text()}`);
  return (await res.json()).access_token;
}

// Fails open: a KV outage must not block enquiries.
async function rateLimited(env, ip) {
  if (!env.RATE) return false;
  try {
    const key = `rl:${ip}`;
    const count = +(await env.RATE.get(key)) || 0;
    if (count >= 5) return true;
    await env.RATE.put(key, String(count + 1), { expirationTtl: 600 });
  } catch (e) {
    console.error("Rate limiter error:", e);
  }
  return false;
}

// Full origin (scheme + host + port). Browsers always send Origin on a fetch() POST; if it is absent, only a
// browser-attested same-origin request (Sec-Fetch-Site) is accepted. Trade-off: plain curl needs an Origin header.
const sameOrigin = request => {
  const origin = request.headers.get("Origin");
  if (origin) { try { return new URL(origin).origin === new URL(request.url).origin; } catch { return false; } }
  return request.headers.get("Sec-Fetch-Site") === "same-origin";
};

// Reads at most `max` bytes (a chunked body without Content-Length cannot exhaust memory). Returns null if exceeded.
async function readBody(request, max) {
  const reader = request.body?.getReader();
  if (!reader) return "";
  const chunks = []; let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  const all = new Uint8Array(size); let off = 0;
  for (const c of chunks) { all.set(c, off); off += c.byteLength; }
  return new TextDecoder().decode(all);
}

// Email the shop. Never throws; returns "sent" | "failed" | "not_configured". Idempotency-Key = enquiry id, so a retry
// of the same enquiry cannot produce a second email (provider-side, 24 h window).
async function notifyShop(env, enq) {
  if (!env.RESEND_API_KEY || !env.NOTIFY_EMAIL_TO || !env.NOTIFY_EMAIL_FROM) return "not_configured";
  const to = String(env.NOTIFY_EMAIL_TO).split(",").map(x => x.trim()).filter(Boolean);
  if (!to.length || to.length > 5 || !to.every(x => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(x))) {
    console.error("Enquiry email: NOTIFY_EMAIL_TO is not a valid address list");
    return "failed";
  }
  const payload = JSON.stringify({
    from: env.NOTIFY_EMAIL_FROM,
    to,
    reply_to: enq.email,
    subject: `New website enquiry from ${enq.name}`,
    text: `New enquiry from the website\n\nName: ${enq.name}\nPhone: ${enq.phone}\nEmail: ${enq.email}\nReceived: ${enq.createdAt}\nReference: ${enq.id}\n\nMessage:\n${enq.message || "(none)"}\n`
  });
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
          "User-Agent": "elanjimattathil-watch-house/1.0",
          "Idempotency-Key": `enquiry-${enq.id}`
        },
        body: payload,
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) return "sent";
      console.error("Enquiry email rejected:", res.status, (await res.text()).slice(0, 200));
      if (res.status !== 429 && res.status < 500) return "failed"; // retrying a 4xx cannot help
    } catch (e) {
      console.error("Enquiry email error:", e && e.name);
    }
    if (attempt === 1) await new Promise(r => setTimeout(r, 500));
  }
  return "failed";
}

// Reads the stored enquiry (used on a duplicate id). Returns null if it cannot be read, so we never guess.
async function getStored(env, token, id) {
  try {
    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(env.FIREBASE_PROJECT_ID)}/databases/(default)/documents/enquiries/${id}`,
      { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(8000) }
    );
    if (!res.ok) { console.error("Enquiry duplicate lookup failed:", res.status); return null; }
    const f = (await res.json()).fields || {}, v = k => f[k] && f[k].stringValue;
    if (typeof v("name") !== "string" || typeof v("phone") !== "string" || typeof v("email") !== "string") return null;
    return { name: v("name"), phone: v("phone"), email: v("email"), message: v("message") || "", createdAt: (f.createdAt && f.createdAt.timestampValue) || "", deliveryStatus: v("deliveryStatus") || "" };
  } catch (e) {
    console.error("Enquiry duplicate lookup error:", e && e.name);
    return null;
  }
}

// Best effort: record the email outcome on the stored enquiry so a failed notification is visible in Firestore.
async function recordDelivery(env, token, id, status) {
  try {
    const fields = { deliveryStatus: { stringValue: status } };
    let mask = "updateMask.fieldPaths=deliveryStatus";
    if (status === "sent") { fields.notifiedAt = { timestampValue: new Date().toISOString() }; mask += "&updateMask.fieldPaths=notifiedAt"; }
    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(env.FIREBASE_PROJECT_ID)}/databases/(default)/documents/enquiries/${id}?${mask}`,
      { method: "PATCH", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ fields }), signal: AbortSignal.timeout(8000) }
    );
    if (!res.ok) console.error("Enquiry delivery status not recorded:", res.status);
  } catch (e) {
    console.error("Enquiry delivery status error:", e && e.name);
  }
}

export async function onRequestPost({ request, env, waitUntil }) {
  const missing = ["FIREBASE_PROJECT_ID", "FIREBASE_CLIENT_EMAIL", "FIREBASE_PRIVATE_KEY"].filter(k => !env[k]);
  if (missing.length) {
    console.error("Enquiry: missing configuration:", missing.join(", "));
    return bad(503, UNAVAILABLE);
  }

  try {
    if (!sameOrigin(request)) return bad(403, "Request rejected.");
    if (!(request.headers.get("Content-Type") || "").includes("application/json")) return bad(415, "Unsupported request.");
    if (+request.headers.get("Content-Length") > MAX_BODY) return bad(413, "Request too large.");

    const raw = await readBody(request, MAX_BODY);
    if (raw === null) return bad(413, "Request too large.");
    let body;
    try { body = JSON.parse(raw); } catch { return bad(400, "Invalid request."); }
    if (!body || typeof body !== "object" || Array.isArray(body)) return bad(400, "Invalid request.");

    // Bot traps: honeypot must be empty; form must have been open for a human-plausible time.
    // `elapsed` is measured on the client (Date.now() difference), so a wrong device clock cannot trip it.
    if (body.website) return bad(400, "Request rejected.");
    if (!(Number(body.elapsed) >= 2000)) return bad(400, "Please wait a moment and try again.");

    const name = text(body.name, 100);
    const phone = text(body.phone, 18);
    const email = text(body.email, 120);
    const message = text(body.message ?? "", 1000, true);
    if (message === null) return bad(400, "Message is too long (1000 characters maximum).");
    const digits = (phone || "").replace(/\D/g, "").length;
    if (
      !name || name.length < 2 ||
      !phone || !/^[+()\d\s-]{7,18}$/.test(phone) || digits < 7 || digits > 15 ||
      !email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)
    ) {
      return bad(400, "Please check your details.");
    }

    // Idempotency key from the client: the same enquiry retried (double tap, timeout) maps to one document.
    const id = typeof body.id === "string" && /^[A-Za-z0-9_-]{16,64}$/.test(body.id)
      ? body.id
      : crypto.randomUUID().replace(/-/g, "");

    if (await rateLimited(env, request.headers.get("CF-Connecting-IP") || "unknown")) {
      return bad(429, "Too many enquiries. Please try again later.");
    }

    const token = await getFirebaseToken(env);
    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(env.FIREBASE_PROJECT_ID)}` +
      `/databases/(default)/documents/enquiries?documentId=${id}`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          fields: {
            name: { stringValue: name },
            phone: { stringValue: phone },
            email: { stringValue: email },
            message: { stringValue: message },
            createdAt: { timestampValue: new Date().toISOString() },
            deliveryStatus: { stringValue: "not_configured" },
            enquiryStatus: { stringValue: "new" }
          }
        }),
        signal: AbortSignal.timeout(8000)
      }
    );

    // 409 = this id already exists. Never trust the new submission: read the stored document and use ITS fields.
    let doc = { name, phone, email, message, createdAt: new Date().toISOString(), deliveryStatus: "" };
    let duplicate = false;
    if (res.status === 409) {
      const stored = await getStored(env, token, id);
      if (!stored) return bad(502, "We could not confirm your enquiry right now.");
      doc = stored; duplicate = true;
    } else if (!res.ok) {
      // Details stay in server logs only (Workers Logs / `wrangler pages deployment tail`), never in the response.
      console.error("Firestore rejected enquiry:", res.status, await res.text());
      return bad(502, "We could not save your enquiry right now.");
    }
    // Email is a separate step AFTER the enquiry is safely stored; its outcome never changes the response.
    // It uses only the STORED fields; a stored deliveryStatus of "sent" means the shop was already emailed.
    const after = async () => {
      if (duplicate && doc.deliveryStatus === "sent") return;
      const status = await notifyShop(env, { id, ...doc });
      if (status !== "not_configured") await recordDelivery(env, token, id, status);
    };
    if (waitUntil) waitUntil(after()); else await after();
    const same = doc.name === name && doc.phone === phone && doc.email === email && doc.message === message;
    if (!same) return bad(409, "An enquiry with this reference was already received, so these changes were not saved.");
    return json({ ok: true, id });
  } catch (error) {
    console.error("Enquiry error:", error);
    return bad(500, "Something went wrong.");
  }
}

export const onRequest = () =>
  new Response(JSON.stringify({ ok: false, error: "Method not allowed." }), {
    status: 405,
    headers: { "Content-Type": "application/json", Allow: "POST" }
  });
