// Deployment verification helper (run on YOUR machine; needs network).
//   node scripts/verify.mjs service-account ./service-account.json [--write] [--offline]
//   node scripts/verify.mjs site https://elanjimattathil-watch-house.pages.dev [--submit]
// Prints PASS/FAIL per check with the exact fix. Never prints secrets. `--write` creates and deletes one doc in collection `_healthcheck`.
import fs from "node:fs"; import crypto from "node:crypto";
const [, , mode, target, ...flags] = process.argv; const has = f => flags.includes(f);
let failed = 0; const out = (ok, msg, fix) => { if (!ok) failed++; console.log(`${ok ? "PASS" : "FAIL"}  ${msg}${!ok && fix ? "\n      -> " + fix : ""}`); };
const b64u = b => Buffer.from(b).toString("base64url");
const toml = new URL("../wrangler.toml", import.meta.url);

async function serviceAccount(file) {
  let sa; try { sa = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { return out(false, "service-account file is readable JSON", "Download a fresh key: Firebase console > Project settings > Service accounts > Generate new private key"); }
  out(sa.type === "service_account" && !!sa.project_id && !!sa.client_email && !!sa.private_key, "file has type/project_id/client_email/private_key");
  const m = fs.readFileSync(toml, "utf8").match(/^FIREBASE_PROJECT_ID\s*=\s*"([^"]+)"/m);
  out(!!m && m[1] === sa.project_id, `FIREBASE_PROJECT_ID in wrangler.toml (${m ? m[1] : "missing"}) equals service-account project_id (${sa.project_id})`, `Set FIREBASE_PROJECT_ID = "${sa.project_id}" in wrangler.toml [vars] and redeploy`);
  out(/^[\w.-]+@[\w-]+\.iam\.gserviceaccount\.com$/.test(sa.client_email), `FIREBASE_CLIENT_EMAIL looks valid (${sa.client_email})`, "Use client_email from the JSON exactly");
  let key; try { key = crypto.createPrivateKey(sa.private_key); out(key.asymmetricKeyType === "rsa", "FIREBASE_PRIVATE_KEY parses as an RSA PKCS#8 key"); } catch { return out(false, "FIREBASE_PRIVATE_KEY parses", "Paste the whole private_key value (BEGIN/END lines included)"); }
  if (has("--offline")) return console.log("(offline: network checks skipped)");
  const now = Math.floor(Date.now() / 1000), h = b64u(JSON.stringify({ alg: "RS256", typ: "JWT" })), p = b64u(JSON.stringify({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/datastore", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }));
  const sig = crypto.sign("RSA-SHA256", Buffer.from(`${h}.${p}`), key).toString("base64url");
  const tr = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${h}.${p}.${sig}` }) });
  out(tr.ok, `Google OAuth token exchange (HTTP ${tr.status})`, "Key revoked/deleted or clock skew: generate a new key"); if (!tr.ok) return;
  const H = { Authorization: `Bearer ${(await tr.json()).access_token}`, "Content-Type": "application/json" };
  const base = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(sa.project_id)}/databases/(default)/documents`;
  const r = await fetch(`${base}/enquiries?pageSize=1`, { headers: H });
  const hint = { 403: "Cloud Firestore API disabled (console.cloud.google.com/apis/library/firestore.googleapis.com) or the service account lacks a Firestore role (grant 'Cloud Datastore User')", 404: "Firestore database '(default)' does not exist: Firebase console > Firestore Database > Create database (Native mode)" }[r.status];
  out(r.ok, `Firestore reachable, API enabled, database exists, read permitted (HTTP ${r.status})`, hint);
  if (r.ok && has("--write")) {
    const id = "hc" + Date.now(), c = await fetch(`${base}/_healthcheck?documentId=${id}`, { method: "POST", headers: H, body: JSON.stringify({ fields: { t: { stringValue: "verify.mjs" } } }) });
    out(c.ok, `Firestore WRITE permitted (HTTP ${c.status})`, "Grant the service account 'Cloud Datastore User' (roles/datastore.user)");
    if (c.ok) { const d = await fetch(`${base}/_healthcheck/${id}`, { method: "DELETE", headers: H }); out(d.ok, `cleanup of test document (HTTP ${d.status})`); }
  }
}

async function site(url) {
  const o = new URL(url).origin, call = (method, body, headers = {}) => fetch(o + "/api/enquiry", { method, headers: { "Content-Type": "application/json", ...headers }, body });
  let r = await call("GET"); let j = await r.json().catch(() => null);
  out(r.status === 405 && j && j.ok === false, `GET /api/enquiry -> 405 JSON (HTTP ${r.status}): the Pages Function is deployed and routed`, "404/200-HTML means functions/ was not deployed: run 'npx wrangler pages deploy public' from the repo root (not a dashboard upload of public/)");
  r = await call("POST", JSON.stringify({ name: "", phone: "", email: "", elapsed: 5000 }), { Origin: o }); j = await r.json().catch(() => null);
  out(r.status === 400, `POST invalid enquiry -> 400 (HTTP ${r.status}): function runs and Firebase secrets are present (nothing written)`, r.status === 503 ? "Secrets missing: set FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY (wrangler pages secret put) and FIREBASE_PROJECT_ID" : "Unexpected response; check `npx wrangler pages deployment tail`");
  r = await call("POST", JSON.stringify({}), { Origin: "https://evil.example" });
  out(r.status === 403, `POST with foreign Origin -> 403 (HTTP ${r.status})`);
  const html = await (await fetch(o + "/")).text();
  out(!html.includes("YOUR-DOMAIN") && html.includes(`rel="canonical" href="${o}/"`), "home page canonical/og URLs match this origin");
  if (has("--submit")) {
    r = await call("POST", JSON.stringify({ id: crypto.randomBytes(16).toString("hex"), name: "Deployment test (delete me)", phone: "+91 90000 00000", email: "deploy-test@example.com", message: "verify.mjs", website: "", elapsed: 5000 }), { Origin: o });
    out(r.status === 200, `REAL test enquiry accepted (HTTP ${r.status})`, r.status === 502 ? "Firestore rejected the write: run the service-account check with --write" : r.status === 500 ? "OAuth/key problem: check logs with `npx wrangler pages deployment tail`" : "See logs");
    if (r.status === 200) console.log("      Now open Firestore > enquiries and delete the 'Deployment test' document; check deliveryStatus ('sent' = email accepted by Resend, 'not_configured' = email not set up, 'failed' = see logs) and the shop inbox.");
  } else console.log("(add --submit to send one REAL test enquiry; it is stored in Firestore and emailed if configured)");
}
if (mode === "service-account" && target) await serviceAccount(target); else if (mode === "site" && target) await site(target);
else { console.log("usage: node scripts/verify.mjs service-account <file.json> [--write] [--offline] | site <https://url> [--submit]"); process.exit(2); }
console.log(failed ? `\n${failed} check(s) FAILED` : "\nall checks passed"); process.exit(failed ? 1 : 0);
