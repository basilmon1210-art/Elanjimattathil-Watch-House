# Elanjimattathil Watch House website
Static website on Cloudflare Pages (everything in `public/`). No build step, no backend.

## 1. Deploy (Cloudflare Pages)
The site is fully static: no build step, no backend, no secrets, no environment variables are needed.
1. Workers & Pages > Create > Pages > Connect to Git (or `npx wrangler pages deploy public --project-name elanjimattathil-watch-house`).
2. Framework preset **None**, build command **empty**, output directory **public**.
3. Verify: open the site, press **Contact Us** in the header (it scrolls to the "For Enquiry" section), tap **Call Us** and **WhatsApp Us** on a phone.

## 2. Contact section ("For Enquiry")
The old enquiry form, its image, its JavaScript and its `/api/enquiry` Pages Function were removed. The section (`#contact` in `public/index.html`, styles at the end of `public/styles.css`) shows the phone number and two buttons:
- **Call Us** `tel:+919349170108`
- **WhatsApp Us** `https://wa.me/919349170108?text=Hello%20Elanjimattathil%20Watch%20House%2C%20I%20would%20like%20to%20know%20more%20about%20your%20products%20and%20services.`
The number and links are filled from `phone`, `whatsapp` and `waMessage` in `public/site.config.js` (the HTML holds the same values as a fallback if JavaScript is off). If you change the number, change it in both places and run `node scripts/check-seo.mjs`. Nothing is stored or emailed any more: customers contact the shop directly.
**Leftover infrastructure (optional cleanup):** `firebase.json`, `firestore.rules` and the `FIREBASE_PROJECT_ID` line in `wrangler.toml` were kept on purpose but are no longer used by the website. If you created the Cloudflare secrets `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` (and `RESEND_API_KEY`, `NOTIFY_EMAIL_*`, KV `RATE`) in an earlier setup, you can delete them in the dashboard; and Firestore documents already collected in `enquiries` remain in your Firebase project.

## Local test
- Preview: `python3 -m http.server 8000 --directory public`.
- Assets: `node scripts/check-assets.mjs` (missing and unused images). SEO: `node scripts/check-seo.mjs`.
- Browser suites (Playwright for Python): see `tests/browser/README.txt` (`contact_test.py` covers the Contact section).

## Site content and assets
Edit `public/site.config.js` (phone, WhatsApp, email, hours, URL, `social` = footer links, `sameAs` = structured data only, coordinates, `mapsQuery`). If you add a custom domain, update `url` there and the canonical/og/sitemap/robots URLs. Put images in `public/assets/` using the filenames below. Missing images show labelled placeholders (console logs 404s until uploaded).
- `branding/logo-placeholder.svg`, `favicon-placeholder.svg`
- `hero/hero-01.webp` to `hero-07.webp`
- `brands/brand-01.svg` ...; `categories/{men,women,couple,kids,analog,digital,wall,table,acc}.webp` (square)
- `featured-brands/brand-0N-logo.svg`, `brand-0N-watch.webp`; `occasions/{everyday,business,wedding,party,sports,gift}.webp`
`store/store-photo.webp` (4:3)
Fill `public/legal.html` (served at `/legal`).

## Still needed
See `MISSING_ASSETS.md` (hero 05-07, featured-brand logos), opening hours, email address, legal text, custom domain (optional).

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
