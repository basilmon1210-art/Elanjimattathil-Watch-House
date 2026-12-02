# Elanjimattathil Watch House website
Cloudflare Pages (static site in `public/`) + Pages Function `functions/api/enquiry.js` + Firebase Firestore (storage) + optional Resend (email to the shop). No build step.

## 1. Firebase
1. Create a Firebase project. Enable **Firestore** (Native mode, database `(default)`), and make sure the Cloud Firestore API is enabled.
2. Deploy rules: `npx firebase-tools deploy --only firestore:rules`. Rules deny all public access; the function writes with a service account (IAM, not rules).
3. Project settings > Service accounts > **Generate new private key**. Keep the JSON out of git (`.gitignore` covers `.dev.vars`, not arbitrary files: store it outside the repo). The account needs **Cloud Datastore User** (`roles/datastore.user`). Best practice: create a dedicated service account for this site.
4. **Verify it** (on your machine): `node scripts/verify.mjs service-account ./service-account.json --write`. It checks `project_id` against `wrangler.toml`, the key, the OAuth token, the Firestore API, the database and write permission, and prints the fix for any failure.

## 2. Cloudflare Pages
1. Workers & Pages > Create > Pages > Connect to Git (or deploy with wrangler). Framework preset **None**, build command **empty**, output directory **public**.
2. `FIREBASE_PROJECT_ID` is a plain var in `wrangler.toml` and MUST equal the service account's `project_id`. Do not define it a second time in the dashboard.
3. Secrets (never in files): `npx wrangler pages secret put FIREBASE_CLIENT_EMAIL --project-name elanjimattathil-watch-house`, same for `FIREBASE_PRIVATE_KEY` (paste the whole key).
4. Deploy **from the repo root**: `npx wrangler pages deploy public --project-name elanjimattathil-watch-house`. Uploading only the `public` folder in the dashboard does NOT deploy `functions/`.
5. **Verify the deployment:** `node scripts/verify.mjs site https://elanjimattathil-watch-house.pages.dev` (405 on GET proves the function is routed; 400 on an invalid POST proves the secrets exist; nothing is written). `--submit` sends one real test enquiry. Logs: `npx wrangler pages deployment tail --project-name elanjimattathil-watch-house`.

## 3. Rate limiting (recommended)
- **KV (soft limit, 5 valid enquiries / 10 min / IP):** `npx wrangler kv namespace create RATE`, then uncomment the `[[kv_namespaces]]` block in `wrangler.toml` with the printed id (when `wrangler.toml` exists, declare bindings there, not in the dashboard) and redeploy. Without the binding no limiting happens. KV is eventually consistent, so treat it as a soft limit; if KV errors the function lets the enquiry through rather than lose a customer.
- **WAF (the real control):** Cloudflare dashboard > Security > WAF > Rate limiting rules > Create rule: *If* URI Path equals `/api/enquiry` *and* Request Method equals `POST` *then* Block when more than 5 requests per 10 minutes from the same IP (free plans allow a shorter period and fewer rules; use what your plan offers). Optional later: Cloudflare Turnstile.

## 4. Email notification to the shop (optional, off until configured)
After an enquiry is **saved in Firestore**, the function emails the shop through Resend. Firestore remains the source of truth: if email fails the enquiry is kept, the customer still sees success, and the stored document's `deliveryStatus` becomes `failed` (`sent` on success, `not_configured` when email is not set up). Retries of the same enquiry reuse an idempotency key, so the shop is not emailed twice. Customers are never told an email was sent.
Required values (not supplied by the project, you must provide them):
1. A Resend account and an **API key** (sending-only, restricted to your domain).
2. A **verified sending domain** in Resend (DNS records). `onboarding@resend.dev` only delivers to the Resend account owner, so it is for testing only. A `*.pages.dev` address cannot be verified: you need a domain you control.
3. `NOTIFY_EMAIL_FROM`, e.g. `Elanjimattathil Watch House <enquiries@your-domain>` (must be on the verified domain).
4. `NOTIFY_EMAIL_TO`, the shop inbox (up to 5, comma-separated).
Set them as secrets: `npx wrangler pages secret put RESEND_API_KEY|NOTIFY_EMAIL_TO|NOTIFY_EMAIL_FROM --project-name elanjimattathil-watch-house`. All three are needed; otherwise email stays off. Check `deliveryStatus` in Firestore; also set up Resend webhooks if you need proof of delivery (`sent` means Resend accepted it, not that it was delivered).

## Enquiry flow
Browser validates > `POST /api/enquiry` (JSON: id, name, phone, email, message, website, elapsed) > function checks: full Origin match (or `Sec-Fetch-Site: same-origin`), content type, 10 KB streamed size cap, honeypot, minimum fill time, field rules, optional KV rate limit > OAuth token > Firestore `enquiries/<id>` (`enquiryStatus: new`, `deliveryStatus`). The customer sees success only when Firestore confirms. **Duplicate ids:** if the id already exists (a retry), the function reads the STORED document and uses only its fields; identical details = success, different details = HTTP 409 (nothing overwritten, the new data is never emailed; the browser then starts a new id). An email retry happens only if the stored `deliveryStatus` is not `sent`. `id` is a client-generated idempotency key (a retry never creates a duplicate). Failures are logged server-side only.
Security trade-off: requests without an `Origin` header are rejected unless the browser attests `Sec-Fetch-Site: same-origin`. A browser fetch always satisfies this; plain `curl` needs `-H "Origin: https://your-site"`.

## Local test
- Backend: `node tests/enquiry.test.mjs` (no network).
- Full stack (real function + real site + mocked Google/Firestore/Resend): `node tests/integration/server.mjs` then open http://localhost:8110, or `python3 tests/browser/e2e_test.py`.
- Browser suites (Playwright for Python): see `tests/browser/README.txt`.
- Assets: `node scripts/check-assets.mjs` (missing and unused images). SEO: `node scripts/check-seo.mjs`.
- Real function locally: `cp .dev.vars.example .dev.vars`, fill it, `npx wrangler pages dev public`.

## Site content and assets
Edit `public/site.config.js` (phone, WhatsApp, email, hours, URL, `social` = footer links, `sameAs` = structured data only, coordinates, `mapsQuery`). If you add a custom domain, update `url` there and the canonical/og/sitemap/robots URLs. Put images in `public/assets/` using the filenames below. Missing images show labelled placeholders (console logs 404s until uploaded).
- `branding/logo-placeholder.svg`, `favicon-placeholder.svg`
- `hero/hero-01.webp` to `hero-07.webp`
- `brands/brand-01.svg` ...; `categories/{men,women,couple,kids,analog,digital,wall,table,acc}.webp` (square)
- `featured-brands/brand-0N-logo.svg`, `brand-0N-watch.webp`; `occasions/{everyday,business,wedding,party,sports,gift}.webp`
`store/store-photo.webp` (4:3); `enquiry/enquiry-banner.webp` (16:7)
Fill `public/legal.html` (served at `/legal`).

## Still needed
See `MISSING_ASSETS.md` (hero 05-07, featured-brand logos), opening hours, email address, legal text, Resend setup, custom domain (optional).

## Collections page and product data
Route `collections.html` (Cloudflare Pages also serves it as `/collections`). All internal links are relative, so the site works from any static server run inside `public/`. Filters use `?c=<category id>` and the History API, so back/forward work. Category ids come from `categories` in `public/site.config.js` (men, women, couple, kids, analog, digital, wall, table, acc).

Products live in `public/data/products.json` (currently empty, so the page shows an empty state). Record shape:
`{"id":"w1","brand":"","name":"","description":"","categories":["men","analog"],"imageUrl":"/assets/products/w1.webp","price":0,"featured":false,"available":true}`
`id`, `name`, `categories` are required; the rest are optional (`price` omitted = no price shown).

Layers: `js/productService.js` (data + validation) > `js/collections.js` (page) > `js/productCard.js`, `js/categoryFilter.js` (reusable UI). Google Drive or any backend later: replace only `fetchRaw()` in `productService.js` (or point `productSource` in the config at a JSON endpoint that returns the same shape). No page code changes. Data is cached 5 minutes (`_headers`).

## Heading font: LICENCE NOT CLEARED (owner action needed before launch)
Headings (h1-h3 and the large "SINCE 1996") use **Browne de Calvin** (`public/assets/fonts/BrowneDeCalvin-Regular.*`, `@font-face` in `styles.css`, variable `--head`). The bundled file is the foundry's **free, non-commercial/personal-use** release: its own metadata says only "Jolicia Type - All rights reserved" and the public listings state "Freeware, Non-Commercial". A shop website is commercial use, so a commercial **web-font licence** is required. **Nothing in this repository proves one has been bought, and the font has not been replaced.** Details, purchase options and licensed alternatives: `FONT_LICENSE.md`. Options: (a) buy the licence and keep the font (no code change; replace the files with the purchased web-font files if different), or (b) approve a replacement (the CSS stack already falls back to Cormorant Garamond, an open-licence font), which changes how headings look.

## Privacy policy and terms: UNFINISHED
`public/legal.html` contains only placeholders ("Policy text to be supplied by Elanjimattathil Watch House.") for both the Privacy Policy and the Terms. The footer links to them and the enquiry form collects name, phone number and email, so **a real privacy notice must be supplied by the shop (ideally reviewed by a lawyer) before the site is promoted**. Until then the page is `noindex,follow` and excluded from `sitemap.xml`; do not remove `noindex` until genuine text is in place (then also add it to the sitemap and set a proper `<meta name="description">`). This project does not generate legal text.
