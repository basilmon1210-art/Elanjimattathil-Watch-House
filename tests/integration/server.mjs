// Local full-stack harness: serves public/ and runs the REAL functions/api/enquiry.js. Google OAuth, Firestore and Resend are in-memory mocks.
//   PORT=8110 EMAIL=1 node tests/integration/server.mjs     (EMAIL=1 enables the notification env vars)
//   GET /__mock/state  -> stored docs / emails / patches;  GET /__mock/mode?email=ok|fail|500&firestore=ok|fail  -> switch behaviour
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { Readable } from "node:stream";
import { onRequestPost, onRequest } from "../../functions/api/enquiry.js";
const PORT = +process.env.PORT || 8110, PUB = new URL("../../public/", import.meta.url).pathname;
const pem = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey.export({ type: "pkcs8", format: "pem" });
const state = { docs: {}, emails: [], patches: [] }, mode = { email: "ok", firestore: "ok" };
globalThis.fetch = async (url, init = {}) => {
  url = String(url);
  if (url.startsWith("https://oauth2.googleapis.com/token")) return new Response('{"access_token":"tok"}');
  if (url.startsWith("https://api.resend.com/emails")) {
    state.emails.push({ headers: init.headers, body: JSON.parse(init.body) });
    return mode.email === "ok" ? new Response('{"id":"em_1"}') : new Response('{"message":"nope"}', { status: mode.email === "500" ? 500 : 403 });
  }
  if (url.includes("firestore.googleapis.com")) {
    if (init.method === "PATCH") { const f = JSON.parse(init.body).fields, pid = url.match(/enquiries\/([^?]+)/)[1]; state.patches.push(f); if (state.docs[pid]) Object.assign(state.docs[pid], f); return new Response("{}"); }
    if (/\/enquiries\/[^?]+$/.test(url) && (init.method || "GET") === "GET") { const d = state.docs[url.match(/enquiries\/([^?]+)$/)[1]]; return d ? new Response(JSON.stringify({ fields: d })) : new Response("{}", { status: 404 }); }
    if (mode.firestore !== "ok") return new Response('{"error":{"message":"PERMISSION_DENIED"}}', { status: 403 });
    const id = new URL(url).searchParams.get("documentId");
    if (state.docs[id]) return new Response("{}", { status: 409 });
    state.docs[id] = JSON.parse(init.body).fields; return new Response("{}");
  }
  throw new Error("unexpected outbound fetch: " + url);
};
const env = { FIREBASE_PROJECT_ID: "test", FIREBASE_CLIENT_EMAIL: "svc@test.iam.gserviceaccount.com", FIREBASE_PRIVATE_KEY: pem };
if (process.env.EMAIL) Object.assign(env, { RESEND_API_KEY: "re_local_mock", NOTIFY_EMAIL_TO: "shop@example.com", NOTIFY_EMAIL_FROM: "Watch House <enquiries@example.com>" });
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".otf": "font/otf", ".txt": "text/plain", ".xml": "application/xml" };
http.createServer(async (req, res) => {
  const u = new URL(req.url, `http://${req.headers.host}`);
  if (u.pathname === "/__mock/state") { res.setHeader("Content-Type", "application/json"); return res.end(JSON.stringify(state)); }
  if (u.pathname === "/__mock/mode") { for (const [k, v] of u.searchParams) mode[k] = v; return res.end(JSON.stringify(mode)); }
  if (u.pathname === "/api/enquiry") {
    const request = new Request(u, { method: req.method, headers: req.headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : Readable.toWeb(req), duplex: "half" });
    const pending = []; const r = req.method === "POST" ? await onRequestPost({ request, env, waitUntil: p => pending.push(p) }) : onRequest();
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer())); await Promise.all(pending); return;
  }
  let f = path.join(PUB, decodeURIComponent(u.pathname === "/" ? "index.html" : u.pathname));
  if (!f.startsWith(PUB) || !fs.existsSync(f)) { if (fs.existsSync(f + ".html")) f += ".html"; else { res.writeHead(404); return res.end("not found"); } }
  res.writeHead(200, { "Content-Type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
}).listen(PORT, () => console.log("harness on " + PORT));
