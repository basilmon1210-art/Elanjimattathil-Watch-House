
// Cloudflare Pages Function: POST /api/enquiry
// Firebase Firestore only. Email delivery is intentionally optional.

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    }
  });

const bad = (status, error) => json({ ok: false, error }, status);

const clean = (value, max) =>
  String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, max);

const b64u = bytes =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

const enc = value =>
  b64u(new TextEncoder().encode(value));

const S = value => ({ stringValue: String(value) });

async function getFirebaseToken(env) {
  const now = Math.floor(Date.now() / 1000);

  const header = enc(JSON.stringify({
    alg: "RS256",
    typ: "JWT"
  }));

  const payload = enc(JSON.stringify({
    iss: env.FIREBASE_CLIENT_EMAIL,
    scope: "https://www.googleapis.com/auth/datastore",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600
  }));

  const der = atob(
    env.FIREBASE_PRIVATE_KEY
      .replace(/\\n/g, "\n")
      .replace(/-----[^-]+-----|\s/g, "")
  );

  const key = await crypto.subtle.importKey(
    "pkcs8",
    Uint8Array.from(der, c => c.charCodeAt(0)),
    {
      name: "RSASSA-PKCS1-v1_5",
      hash: "SHA-256"
    },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    new TextEncoder().encode(`${header}.${payload}`)
  );

  const response = await fetch(
    "https://oauth2.googleapis.com/token",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: new URLSearchParams({
        grant_type:
          "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: `${header}.${payload}.${b64u(signature)}`
      })
    }
  );

  if (!response.ok) {
    throw new Error(`Firebase authentication failed: ${response.status}`);
  }

  return (await response.json()).access_token;
}

async function rateLimited(env, ip) {
  if (!env.RATE) return false;

  const key = `rl:${ip}`;
  const count = +(await env.RATE.get(key)) || 0;

  if (count >= 5) return true;

  await env.RATE.put(key, String(count + 1), {
    expirationTtl: 600
  });

  return false;
}

export async function onRequestPost({ request, env }) {
  // Only Firebase credentials are required.
  for (const key of [
    "FIREBASE_PROJECT_ID",
    "FIREBASE_CLIENT_EMAIL",
    "FIREBASE_PRIVATE_KEY"
  ]) {
    if (!env[key]) {
      return bad(503, "Firebase service is not configured.");
    }
  }

  try {
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";

    if (await rateLimited(env, ip)) {
      return bad(429, "Too many enquiries. Please try later.");
    }

    const body = await request.json().catch(() => ({}));

    if (body.website || Date.now() - Number(body.t) < 2500) {
      return bad(400, "Request rejected.");
    }

    const name = clean(body.name, 100);
    const phone = clean(body.phone, 20);
    const email = clean(body.email, 120);
    const message = clean(body.message, 1000);

    if (
      name.length < 2 ||
      !/^[+()\d\s-]{7,18}$/.test(phone) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)
    ) {
      return bad(400, "Please check your details.");
    }

    const token = await getFirebaseToken(env);

    const url =
      `https://firestore.googleapis.com/v1/projects/` +
      `${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/enquiries`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        fields: {
          name: S(name),
          phone: S(phone),
          email: S(email),
          message: S(message),
          createdAt: {
            timestampValue: new Date().toISOString()
          },
          deliveryStatus: S("not_configured"),
          enquiryStatus: S("new")
        }
      })
    });

    if (!response.ok) {
  const error = await response.text();

  console.error("FIRESTORE_ERROR:", {
    status: response.status,
    response: error
  });

  return json({
    ok: false,
    error: "Firestore rejected the enquiry.",
    firebaseStatus: response.status,
    details: error
  }, 500);
}

    const saved = await response.json();

    return json({
      ok: true,
      id: saved.name.split("/").pop()
    });

  } catch (error) {
    console.error("Enquiry error:", error);
    return bad(500, "Something went wrong. Please try again.");
  }
}

export const onRequest = () =>
  bad(405, "Method not allowed.");
