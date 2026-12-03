// Usage: node scripts/check-seo.mjs [origin]   (default origin = the pages.dev URL). Exit 1 on any failure.
import fs from "node:fs";
const ORIGIN = (process.argv[2] || "https://elanjimattathil-watch-house.pages.dev").replace(/\/$/, "");
const pub = new URL("../public/", import.meta.url).pathname; let fail = 0;
const ok = (c, m) => { if (!c) fail++; console.log((c ? "PASS  " : "FAIL  ") + m); };
const pages = { "index.html": ORIGIN + "/", "collections.html": ORIGIN + "/collections", "legal.html": null };
const titles = new Set();
for (const [f, canon] of Object.entries(pages)) {
  const h = fs.readFileSync(pub + f, "utf8"), meta = (re) => (h.match(re) || [])[1];
  const title = meta(/<title>([^<]*)<\/title>/), desc = meta(/<meta name="description" content="([^"]*)"/);
  ok(!!title && title.length <= 70, `${f}: title present, <=70 chars (${title && title.length})`);
  ok(!titles.has(title), `${f}: title is unique`); titles.add(title);
  ok(!h.includes("YOUR-DOMAIN"), `${f}: no YOUR-DOMAIN placeholder`);
  ok((h.match(/<title>/g) || []).length === 1 && (h.match(/rel="canonical"/g) || []).length <= 1 && (h.match(/name="description"/g) || []).length <= 1, `${f}: no duplicate title/canonical/description tags`);
  if (canon) {
    ok(meta(/rel="canonical" href="([^"]*)"/) === canon, `${f}: canonical = ${canon}`);
    ok(meta(/property="og:url" content="([^"]*)"/) === canon, `${f}: og:url = canonical`);
    ok(!!desc && desc.length >= 60 && desc.length <= 170, `${f}: meta description 60-170 chars (${desc && desc.length})`);
    const img = meta(/property="og:image" content="([^"]*)"/);
    ok(!!img && img.startsWith(ORIGIN + "/") && fs.existsSync(pub + img.slice(ORIGIN.length + 1)), `${f}: og:image absolute and the file exists (${img})`);
    ok(meta(/name="twitter:image" content="([^"]*)"/) === img, `${f}: twitter:image = og:image`);
    ok(/property="og:image:alt"/.test(h) && /property="og:image:width"/.test(h), `${f}: og:image alt + dimensions`);
  } else ok(/name="robots" content="noindex/.test(h), `${f}: placeholder legal page is noindex`);
}
const sm = fs.readFileSync(pub + "sitemap.xml", "utf8"), locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
ok(locs.length > 0 && locs.every(l => l.startsWith(ORIGIN + "/")), `sitemap URLs all on ${ORIGIN}: ${locs.join(", ")}`);
ok(!locs.some(l => /legal/.test(l)), "sitemap excludes noindex legal page");
const rb = fs.readFileSync(pub + "robots.txt", "utf8");
ok(rb.includes(`Sitemap: ${ORIGIN}/sitemap.xml`) && /Allow: \//.test(rb) && !/Disallow: \/\s*$/m.test(rb), "robots.txt allows crawling and points to the sitemap");
const cfg = fs.readFileSync(pub + "site.config.js", "utf8");
ok(/hours:\s*['"]{2}/.test(cfg) || !/hours:\s*['"][^'"]+['"]/.test(cfg), "opening hours not invented (empty)");
console.log(fail ? `\n${fail} FAILED` : "\nall SEO checks passed"); process.exit(fail ? 1 : 0);
