// Usage: node scripts/check-assets.mjs   -> lists referenced-but-missing assets and unused existing assets (exit 1 if any missing)
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm";
const pub = new URL("../public/", import.meta.url).pathname;
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const files = walk(pub).map(f => path.relative(pub, f));
const sources = ["index.html", "collections.html", "legal.html", "styles.css", "common.js", "main.js", "collections.js", "site.config.js", "data/products.json"].filter(f => fs.existsSync(pub + f));
fs.readdirSync(pub + "js", { withFileTypes: true }).forEach(e => e.isFile() && sources.push("js/" + e.name));
const ref = new Map(); const add = (p, from) => { p = decodeURIComponent(p.replace(/^\.?\//, "").split(/[?#]/)[0]); if (p.startsWith("assets/") && !ref.has(p)) ref.set(p, from); };
for (const s of sources) for (const m of fs.readFileSync(pub + s, "utf8").matchAll(/["'(]\/?(assets\/[^"')\s]+?\.(?:webp|png|jpe?g|svg|woff2?|otf|ico|avif))["')]/gi)) add(m[1], s);
const sandbox = { window: {} }; vm.runInNewContext(fs.readFileSync(pub + "site.config.js", "utf8"), sandbox);   // also catches paths built by helper functions
(function scan(o, key) { if (typeof o === "string") { if (/\.(webp|png|jpe?g|svg)$/i.test(o)) add(o, "site.config.js:" + key); } else if (o && typeof o === "object") for (const k in o) scan(o[k], key + "." + k); })(sandbox.window.SITE || sandbox.SITE || {}, "SITE");
const missing = [...ref].filter(([p]) => !files.includes(p)), unused = files.filter(f => f.startsWith("assets/") && !ref.has(f));
console.log(`referenced assets: ${ref.size}  existing asset files: ${files.filter(f => f.startsWith("assets/")).length}`);
console.log("\nMISSING (referenced, file absent):"); missing.forEach(([p, f]) => console.log("  " + p + "   <- " + f));
console.log("\nUNUSED (file exists, not referenced):"); unused.forEach(f => console.log("  " + f + "  (" + fs.statSync(pub + f).size + " B)"));
process.exit(missing.length ? 1 : 0);
