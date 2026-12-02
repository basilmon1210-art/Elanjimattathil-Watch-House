// Backend test: runs functions/api/enquiry.js with a REAL generated RSA key, a mocked Google token endpoint and a mocked Firestore.
// Run: node tests/enquiry.test.mjs   (no network, no real credentials)
import { generateKeyPairSync, createVerify } from "node:crypto";
import assert from "node:assert/strict";
import { onRequestPost, onRequest } from "../functions/api/enquiry.js";

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const pem = privateKey.export({ type: "pkcs8", format: "pem" });

let calls, firestoreStatus, tokenStatus, store, patches, emails, emailPlan, getStatus;
globalThis.fetch = async (url, init = {}) => {
  url = String(url);
  if (url.startsWith("https://oauth2.googleapis.com/token")) {
    calls.push("token");
    const a = new URLSearchParams(init.body).get("assertion"), [h, p, s] = a.split(".");
    assert.equal(createVerify("RSA-SHA256").update(`${h}.${p}`).verify(publicKey, Buffer.from(s, "base64url")), true, "JWT signature must verify");
    const claims = JSON.parse(Buffer.from(p, "base64url"));
    assert.equal(claims.scope, "https://www.googleapis.com/auth/datastore");
    assert.equal(claims.iss, "svc@proj.iam.gserviceaccount.com");
    return tokenStatus === 200 ? new Response(JSON.stringify({ access_token: "tok" })) : new Response('{"error":"invalid_grant"}', { status: tokenStatus });
  }
  if (url.startsWith("https://api.resend.com/emails")) {
    calls.push("email");
    emails.push({ headers: init.headers, body: JSON.parse(init.body) });
    const plan = emailPlan.shift() ?? 200;
    if (plan === "throw") throw new Error("network");
    return new Response(plan === 200 ? '{"id":"em_1"}' : '{"message":"provider said no"}', { status: plan });
  }
  if (url.includes("firestore.googleapis.com") && init.method === "PATCH") {
    const pid = url.match(/enquiries\/([^?]+)/)[1], body = JSON.parse(init.body);
    patches.push({ url, body }); if (store.has(pid)) Object.assign(store.get(pid), body.fields);
    return new Response("{}");
  }
  if (url.includes("firestore.googleapis.com") && /\/enquiries\/[^?]+$/.test(url) && (init.method || "GET") === "GET") {
    calls.push("get");
    const pid = url.match(/enquiries\/([^?]+)$/)[1];
    if (getStatus !== 200) return new Response("{}", { status: getStatus });
    return store.has(pid) ? new Response(JSON.stringify({ fields: store.get(pid) })) : new Response("{}", { status: 404 });
  }
  if (url.includes("firestore.googleapis.com")) {
    calls.push("firestore");
    assert.equal(init.headers.Authorization, "Bearer tok");
    const id = new URL(url).searchParams.get("documentId");
    if (firestoreStatus !== 200) return new Response('{"error":{"message":"SECRET INTERNAL DETAIL"}}', { status: firestoreStatus });
    if (store.has(id)) return new Response("{}", { status: 409 });
    store.set(id, JSON.parse(init.body).fields);
    return new Response(JSON.stringify({ name: `projects/p/databases/(default)/documents/enquiries/${id}` }));
  }
  throw new Error("unexpected fetch " + url);
};

const env = (o = {}) => ({ FIREBASE_PROJECT_ID: "proj", FIREBASE_CLIENT_EMAIL: "svc@proj.iam.gserviceaccount.com", FIREBASE_PRIVATE_KEY: pem, ...o });
const good = (o = {}) => ({ id: "a".repeat(32), name: "Asha Nair", phone: "+91 93491 70108", email: "asha@example.com", message: "Line 1\nLine 2", website: "", elapsed: 5000, ...o });
const req = (body, { headers = {}, raw } = {}) => new Request("https://site.test/api/enquiry", {
  method: "POST", headers: { "Content-Type": "application/json", Origin: "https://site.test", ...headers }, body: raw ?? JSON.stringify(body)
});
const pending = [];
const run = async (r, e = env()) => { pending.length = 0; const res = await onRequestPost({ request: r, env: e, waitUntil: p => pending.push(p) }); const out = [res.status, await res.json()]; await Promise.all(pending); return out; };
const mail = (o = {}) => env({ RESEND_API_KEY: "re_test_key", NOTIFY_EMAIL_TO: "shop@example.com", NOTIFY_EMAIL_FROM: "Watch House <enquiries@example.com>", ...o });
const reset = () => { calls = []; firestoreStatus = 200; tokenStatus = 200; store = new Map(); patches = []; emails = []; emailPlan = []; getStatus = 200; };

const results = [];
const t = async (name, fn) => { reset(); try { await fn(); results.push(["PASS", name]); } catch (e) { results.push(["FAIL", name + " :: " + e.message]); } };

await t("valid enquiry stored; success only after Firestore confirms", async () => {
  const [s, j] = await run(req(good()));
  assert.equal(s, 200); assert.equal(j.ok, true); assert.equal(j.id, "a".repeat(32));
  assert.deepEqual(calls, ["token", "firestore"]);
  const f = store.get("a".repeat(32));
  assert.equal(f.name.stringValue, "Asha Nair"); assert.equal(f.phone.stringValue, "+91 93491 70108");
  assert.equal(f.email.stringValue, "asha@example.com"); assert.equal(f.message.stringValue, "Line 1\nLine 2", "newlines preserved");
  assert.equal(f.enquiryStatus.stringValue, "new");
});
await t("empty message allowed", async () => { const [s] = await run(req(good({ message: "" }))); assert.equal(s, 200); });
await t("empty body fields rejected, nothing written", async () => { const [s] = await run(req(good({ name: "", phone: "", email: "" }))); assert.equal(s, 400); assert.equal(calls.length, 0); });
await t("invalid email rejected", async () => { const [s] = await run(req(good({ email: "nope" }))); assert.equal(s, 400); assert.equal(calls.length, 0); });
await t("invalid phone (dashes only) rejected", async () => { const [s] = await run(req(good({ phone: "-------" }))); assert.equal(s, 400); });
await t("invalid phone (too many digits) rejected", async () => { const [s] = await run(req(good({ phone: "1234567890123456" }))); assert.equal(s, 400); });
await t("non-string fields rejected (no coercion)", async () => { const [s] = await run(req(good({ name: ["a", "b"] }))); assert.equal(s, 400); });
await t("over-long message rejected, not truncated", async () => { const [s] = await run(req(good({ message: "x".repeat(1001) }))); assert.equal(s, 400); assert.equal(calls.length, 0); });
await t("honeypot filled -> rejected", async () => { const [s] = await run(req(good({ website: "http://spam" }))); assert.equal(s, 400); assert.equal(calls.length, 0); });
await t("too fast / missing elapsed -> rejected", async () => { assert.equal((await run(req(good({ elapsed: 500 }))))[0], 400); const b = good(); delete b.elapsed; assert.equal((await run(req(b)))[0], 400); });
await t("malformed JSON -> 400", async () => { const [s] = await run(req(null, { raw: "{not json" })); assert.equal(s, 400); });
await t("JSON array / null body -> 400", async () => { assert.equal((await run(req([1])))[0], 400); assert.equal((await run(req(null, { raw: "null" })))[0], 400); });
await t("wrong content-type -> 415", async () => { const [s] = await run(req(good(), { headers: { "Content-Type": "text/plain" } })); assert.equal(s, 415); });
await t("oversize body -> 413", async () => { const [s] = await run(req(null, { raw: JSON.stringify(good({ message: "x".repeat(20000) })) })); assert.equal(s, 413); });
await t("cross-origin host -> 403", async () => { const [s] = await run(req(good(), { headers: { Origin: "https://evil.test" } })); assert.equal(s, 403); assert.equal(calls.length, 0); });
await t("same host, different scheme -> 403 (full origin compare)", async () => { assert.equal((await run(req(good(), { headers: { Origin: "http://site.test" } })))[0], 403); });
await t("same host, different port -> 403", async () => { assert.equal((await run(req(good(), { headers: { Origin: "https://site.test:8443" } })))[0], 403); });
await t("Origin: null / garbage -> 403", async () => { assert.equal((await run(req(good(), { headers: { Origin: "null" } })))[0], 403); assert.equal((await run(req(good(), { headers: { Origin: "::::" } })))[0], 403); });
await t("missing Origin and no Sec-Fetch-Site -> 403", async () => { const r = new Request("https://site.test/api/enquiry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(good()) }); assert.equal((await run(r))[0], 403); assert.equal(calls.length, 0); });
await t("missing Origin but Sec-Fetch-Site: same-origin -> accepted", async () => { const r = new Request("https://site.test/api/enquiry", { method: "POST", headers: { "Content-Type": "application/json", "Sec-Fetch-Site": "same-origin" }, body: JSON.stringify(good()) }); assert.equal((await run(r))[0], 200); });
await t("missing Origin and Sec-Fetch-Site: cross-site -> 403", async () => { const r = new Request("https://site.test/api/enquiry", { method: "POST", headers: { "Content-Type": "application/json", "Sec-Fetch-Site": "cross-site" }, body: JSON.stringify(good()) }); assert.equal((await run(r))[0], 403); });
await t("chunked body over the cap (no Content-Length) -> 413 without reading it all", async () => {
  const stream = new ReadableStream({ start(c) { for (let i = 0; i < 5; i++) c.enqueue(new TextEncoder().encode("x".repeat(4000))); c.close(); } });
  const r = new Request("https://site.test/api/enquiry", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://site.test" }, body: stream, duplex: "half" });
  assert.equal((await run(r))[0], 413); assert.equal(calls.length, 0);
});
await t("missing config -> 503 generic, no var names leaked", async () => { const [s, j] = await run(req(good()), env({ FIREBASE_PRIVATE_KEY: "" })); assert.equal(s, 503); assert.ok(!/FIREBASE|key/i.test(j.error)); });
await t("Firestore 403 -> 502, internal detail NOT leaked", async () => { firestoreStatus = 403; const [s, j] = await run(req(good())); assert.equal(s, 502); assert.equal(j.ok, false); assert.ok(!JSON.stringify(j).includes("SECRET")); });
await t("token endpoint failure -> 500 generic", async () => { tokenStatus = 400; const [s, j] = await run(req(good())); assert.equal(s, 500); assert.ok(!JSON.stringify(j).includes("invalid_grant")); assert.ok(!calls.includes("firestore")); });
await t("duplicate id (retry) -> success, exactly one document", async () => { await run(req(good())); const [s, j] = await run(req(good())); assert.equal(s, 200); assert.equal(j.ok, true); assert.equal(store.size, 1); });
await t("key wrapped in quotes with literal \\n still works", async () => { const k = '"' + pem.replace(/\n/g, "\\n") + '"'; const [s] = await run(req(good()), env({ FIREBASE_PRIVATE_KEY: k })); assert.equal(s, 200); });
await t("rate limit: 6th request in window -> 429", async () => {
  const kv = new Map(); const RATE = { get: async k => kv.get(k), put: async (k, v) => kv.set(k, v) };
  let last; for (let i = 0; i < 6; i++) last = (await run(req(good({ id: "b".repeat(31) + i })), env({ RATE })))[0];
  assert.equal(last, 429);
});
await t("KV outage fails open (enquiry still stored)", async () => { const RATE = { get: async () => { throw new Error("kv down"); }, put: async () => {} }; assert.equal((await run(req(good()), env({ RATE })))[0], 200); });
await t("GET -> 405 with Allow: POST", async () => { const r = onRequest(); assert.equal(r.status, 405); assert.equal(r.headers.get("Allow"), "POST"); });
await t("invalid client id ignored, server generates one", async () => { const [s, j] = await run(req(good({ id: "../../x" }))); assert.equal(s, 200); assert.match(j.id, /^[a-f0-9]{32}$/); });


// ---- email notification ----
await t("email not configured: enquiry saved, no email call, no PATCH, deliveryStatus stays not_configured", async () => { const [s, j] = await run(req(good())); assert.equal(s, 200); assert.ok(!calls.includes("email")); assert.equal(patches.length, 0); assert.equal(store.get("a".repeat(32)).deliveryStatus.stringValue, "not_configured"); });
await t("email sent after Firestore write; correct provider request; status recorded", async () => {
  const [s, j] = await run(req(good()), mail()); assert.equal(s, 200); assert.equal(j.ok, true);
  assert.deepEqual(calls, ["token", "firestore", "email"], "email strictly after the write");
  const e = emails[0]; assert.equal(e.headers.Authorization, "Bearer re_test_key"); assert.equal(e.headers["Idempotency-Key"], "enquiry-" + "a".repeat(32)); assert.ok(e.headers["User-Agent"]);
  assert.deepEqual(e.body.to, ["shop@example.com"]); assert.equal(e.body.reply_to, "asha@example.com"); assert.equal(e.body.from, "Watch House <enquiries@example.com>");
  assert.match(e.body.text, /Name: Asha Nair/); assert.match(e.body.text, /Line 1\nLine 2/); assert.ok(!("html" in e.body), "text only: no HTML injection surface");
  assert.equal(patches.length, 1); assert.match(patches[0].url, /enquiries\/a{32}\?updateMask.fieldPaths=deliveryStatus&updateMask.fieldPaths=notifiedAt/); assert.equal(patches[0].body.fields.deliveryStatus.stringValue, "sent");
});
await t("provider 403 -> customer still gets success; enquiry kept; status 'failed' recorded; secrets not logged", async () => { emailPlan = [403]; const [s, j] = await run(req(good()), mail()); assert.equal(s, 200); assert.equal(j.ok, true); assert.equal(store.size, 1); assert.equal(emails.length, 1, "no retry on 4xx"); assert.equal(patches[0].body.fields.deliveryStatus.stringValue, "failed"); assert.ok(!JSON.stringify(j).includes("re_test_key") && !JSON.stringify(j).includes("provider")); });
await t("provider 500 then 200 -> one retry succeeds, 'sent' recorded", async () => { emailPlan = [500, 200]; const [s] = await run(req(good()), mail()); assert.equal(s, 200); assert.equal(emails.length, 2); assert.equal(emails[0].headers["Idempotency-Key"], emails[1].headers["Idempotency-Key"]); assert.equal(patches[0].body.fields.deliveryStatus.stringValue, "sent"); });
await t("provider network error twice -> 'failed', customer still success", async () => { emailPlan = ["throw", "throw"]; const [s] = await run(req(good()), mail()); assert.equal(s, 200); assert.equal(patches[0].body.fields.deliveryStatus.stringValue, "failed"); });
await t("Firestore failure -> NO email sent (never notify about an unsaved enquiry)", async () => { firestoreStatus = 403; const [s] = await run(req(good()), mail()); assert.equal(s, 502); assert.ok(!calls.includes("email")); });
await t("retry of same enquiry re-attempts email with the SAME idempotency key (provider dedupes); one document", async () => { emailPlan = [500, 500]; await run(req(good()), mail()); emailPlan = [200]; const [s, j] = await run(req(good()), mail()); assert.equal(s, 200); assert.equal(store.size, 1); const keys = new Set(emails.map(e => e.headers["Idempotency-Key"])); assert.equal(keys.size, 1); assert.equal(patches.at(-1).body.fields.deliveryStatus.stringValue, "sent"); });
await t("invalid NOTIFY_EMAIL_TO -> 'failed', no provider call, enquiry kept", async () => { const [s] = await run(req(good()), mail({ NOTIFY_EMAIL_TO: "not-an-email" })); assert.equal(s, 200); assert.equal(emails.length, 0); assert.equal(patches[0].body.fields.deliveryStatus.stringValue, "failed"); });
await t("multiple recipients accepted (comma list)", async () => { await run(req(good()), mail({ NOTIFY_EMAIL_TO: "a@example.com, b@example.com" })); assert.deepEqual(emails[0].body.to, ["a@example.com", "b@example.com"]); });
await t("hostile name/message cannot alter email structure (text-only, JSON-encoded)", async () => { await run(req(good({ name: "Eve\r\nBcc: x@evil.test", message: "<script>alert(1)</script>" })), mail()); assert.ok(!/\r|\n/.test(emails[0].body.subject)); assert.ok(!("bcc" in emails[0].body)); });
await t("response never reports email status to the customer", async () => { const [, j] = await run(req(good()), mail()); assert.deepEqual(Object.keys(j).sort(), ["id", "ok"]); });


// ---- duplicate id handling (409 path) ----
const first = good(), other = good({ name: "Mallory Evil", phone: "+91 90000 00000", email: "mal@example.com", message: "different text" });
await t("DUP same payload: success, stored doc read, no email when not configured", async () => { await run(req(first)); const [s, j] = await run(req(first)); assert.equal(s, 200); assert.equal(j.ok, true); assert.ok(calls.includes("get")); assert.equal(store.size, 1); assert.equal(emails.length, 0); });
await t("DUP different payload: 409, nothing overwritten, new data never emailed (email not configured)", async () => { await run(req(first)); const [s, j] = await run(req(other)); assert.equal(s, 409); assert.equal(j.ok, false); assert.equal(store.size, 1); assert.equal(store.get(first.id).name.stringValue, "Asha Nair"); assert.equal(emails.length, 0); });
await t("DUP different payload, stored status 'sent': 409 and NO email at all", async () => { await run(req(first), mail()); const before = emails.length; const [s] = await run(req(other), mail()); assert.equal(s, 409); assert.equal(emails.length, before); assert.equal(patches.length, 1, "no extra status write"); });
await t("DUP different payload, earlier email FAILED: retry uses STORED fields only, never the new ones", async () => {
  emailPlan = [500, 500]; await run(req(first), mail()); assert.equal(store.get(first.id).deliveryStatus.stringValue, "failed");
  emailPlan = [200]; const [s, j] = await run(req(other), mail()); assert.equal(s, 409); assert.equal(j.ok, false);
  const e = emails.at(-1); assert.match(e.body.subject, /Asha Nair/); assert.ok(!/Mallory|mal@example|90000|different text/.test(JSON.stringify(e.body)), "new submission data must not reach the email");
  assert.equal(e.body.reply_to, "asha@example.com"); assert.equal(e.headers["Idempotency-Key"], "enquiry-" + first.id); assert.equal(store.get(first.id).deliveryStatus.stringValue, "sent");
});
await t("DUP same payload, earlier email failed: retry succeeds from stored fields, 200", async () => { emailPlan = [403]; await run(req(first), mail()); emailPlan = [200]; const [s] = await run(req(first), mail()); assert.equal(s, 200); assert.equal(emails.length, 2); assert.equal(store.get(first.id).deliveryStatus.stringValue, "sent"); });
await t("DUP same payload, stored status 'sent': 200, no email, no extra PATCH", async () => { await run(req(first), mail()); const [s] = await run(req(first), mail()); assert.equal(s, 200); assert.equal(emails.length, 1); assert.equal(patches.length, 1); });
await t("DUP differing only in message -> 409", async () => { await run(req(first)); assert.equal((await run(req({ ...first, message: "changed" })))[0], 409); });
await t("DUP differing only in phone/email -> 409", async () => { await run(req(first)); assert.equal((await run(req({ ...first, phone: "99999 99999" })))[0], 409); assert.equal((await run(req({ ...first, email: "x@example.com" })))[0], 409); });
await t("DUP lookup fails (Firestore GET 500): 502, no success claimed, NO email", async () => { await run(req(first), mail()); const n = emails.length; getStatus = 500; const [s, j] = await run(req(first), mail()); assert.equal(s, 502); assert.equal(j.ok, false); assert.equal(emails.length, n); });
await t("DUP stored document unreadable/malformed: 502, no email", async () => { await run(req(first)); store.get(first.id).name = {}; const [s] = await run(req(first), mail()); assert.equal(s, 502); assert.equal(emails.length, 0); });
await t("DUP response never includes stored data (no data leak to the second submitter)", async () => { await run(req(first)); const [, j] = await run(req(other)); assert.ok(!JSON.stringify(j).includes("asha") && !JSON.stringify(j).includes("Asha")); });

for (const [r, n] of results) console.log(r, n);
const failed = results.filter(r => r[0] === "FAIL").length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
