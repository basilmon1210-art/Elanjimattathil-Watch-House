# Elanjimattathil Watch House website
Cloudflare Pages (static site in `public/`) + Pages Function `functions/api/enquiry.js` + Firebase Firestore + Resend. No build step.

## 1. Firebase
1. Create a Firebase project. Enable **Firestore** (production mode).
2. Deploy rules: `npx firebase-tools deploy --only firestore:rules` (uses `firestore.rules`). Rules block all public access; the function writes with a service account.
3. Project settings > Service accounts > **Generate new private key**. From the JSON take `project_id`, `client_email`, `private_key`.
4. Optional admin dashboard later: enable **Authentication**, set custom claim `admin: true` on admin users.

## 2. Resend
Verify your sending domain. Create an API key. `ENQUIRY_FROM` must use the verified domain, e.g. `Watch House <enquiries@yourdomain.com>`. `ENQUIRY_TO` is the shop inbox (comma-separate for several).

## 3. Cloudflare Pages
1. Workers & Pages > Create > Pages > Connect to Git > pick repo and production branch.
2. Framework preset **None**. Build command **empty**. Build output directory **public**.
3. Settings > Variables and Secrets (Production, add as **Secrets**): `RESEND_API_KEY`, `ENQUIRY_TO`, `ENQUIRY_FROM`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` (paste the key as is, including `\n`).
4. Rate limiting (recommended): create a KV namespace, bind it to the project as `RATE` (Settings > Bindings). Also add a WAF rate-limiting rule on `/api/enquiry`. Without `RATE` the function does not rate limit.
5. Custom domain: Pages project > Custom domains.
6. Replace `YOUR-DOMAIN` in `public/index.html`, `public/robots.txt`, `public/sitemap.xml`.

## Enquiry flow
Validate (honeypot, 2.5 s minimum, field checks) > save to Firestore `enquiries` (name, phone, email, optional message, `deliveryStatus: pending`, `enquiryStatus: new`) > send Resend email > update `deliveryStatus` to `sent` or `failed` (+ `deliveryError`). Customer sees success only when Resend accepts the email. If the email fails, the enquiry stays in Firestore with `deliveryStatus: failed`. Retry is manual: filter by that field in the Firebase console. If Firestore fails but email succeeds, the customer sees success and the shop still gets the email.

## Local test
`cp .dev.vars.example .dev.vars`, fill it, run `npx wrangler pages dev public`.

## Site content and assets
Edit `public/site.config.js` (phone, WhatsApp, email, hours, URL, socials, coordinates, `mapsQuery` = verified Google Maps place). Put images in `public/assets/` using the filenames below. Missing images show labelled placeholders (console logs 404s until uploaded).
- `branding/logo-placeholder.svg`, `favicon-placeholder.svg`
- `hero/hero-01.webp` to `hero-07.webp`
- `brands/brand-01.svg` ...; `categories/{men,women,couple,kids,analog,digital,wall,table,acc}.webp` (square)
- `featured-brands/brand-0N-logo.svg`, `brand-0N-watch.webp`; `occasions/{everyday,business,wedding,party,sports,gift}.webp`
`store/store-photo.webp` (4:3); `enquiry/enquiry-banner.webp` (16:7)
Fill `public/legal.html` (served at `/legal`).

## Still needed
Real brands, contact details, hours, social URLs, verified map location, legal text, all six secrets, domain.

## Collections page and product data
Route `collections.html` (Cloudflare Pages also serves it as `/collections`). All internal links are relative, so the site works from any static server run inside `public/`. Filters use `?c=<category id>` and the History API, so back/forward work. Category ids come from `categories` in `public/site.config.js` (men, women, couple, kids, analog, digital, wall, table, acc).

Products live in `public/data/products.json` (currently empty, so the page shows an empty state). Record shape:
`{"id":"w1","brand":"","name":"","description":"","categories":["men","analog"],"imageUrl":"/assets/products/w1.webp","price":0,"featured":false,"available":true}`
`id`, `name`, `categories` are required; the rest are optional (`price` omitted = no price shown).

Layers: `js/productService.js` (data + validation) > `js/collections.js` (page) > `js/productCard.js`, `js/categoryFilter.js` (reusable UI). Google Drive or any backend later: replace only `fetchRaw()` in `productService.js` (or point `productSource` in the config at a JSON endpoint that returns the same shape). No page code changes. Data is cached 5 minutes (`_headers`).

## Heading font
Headings (h1-h3 and the large "SINCE 1996") use **Browne de Calvin** (`public/assets/fonts/`, loaded via `@font-face` in `styles.css`, variable `--head`). Body text, buttons, forms and navigation are unchanged. **Licence warning:** the supplied font is "Freeware, Non-Commercial / personal use only" (Jolicia Type). A business website is commercial use, so buy the commercial licence from https://joliciatype.com/browne-de-calvin/ before going live, or swap the font files and `--head`.
