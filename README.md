# Elanjimattathil Watch House: landing site (Astro + Tailwind v4)

## Run locally
```
npm install
cp .env.example .env
npm run dev        # http://localhost:4321
npm run build      # output: dist/
```
Works with no Firebase and no Maps key (map area shows a message plus a Get Directions link).

## Assets (no code change needed)
| File | Purpose |
|---|---|
| `public/brand/logo.svg` (or change `site.logo` to `/brand/logo.png`) | Logo. Missing file shows a placeholder. |
| `public/images/hero/*.webp` | One wide banner (about 1920x700) per hero tab, named as in `heroSlides` in `site.ts` (titan, fastrack, repair, smart-watch, alarm-clocks, clocks). |
| `public/images/hero-poster.webp` | Social share image. |
| `public/images/collections/*.webp` | Square images for the "best way to buy" circles. |
| `public/images/showroom.webp` | About section photo. |

The first hero video is parked in `unused/hero.mp4` (not deployed). It has black bars baked into the frame.

## Edit content
Everything is in `src/config/site.ts`: services, brands, testimonials, About text, address, phone, WhatsApp, hours, social, map coordinates. Empty values are hidden and left out of the JSON-LD. Services, brands and testimonials are PLACEHOLDERS.

## Google Maps
1. Set `site.maps.lat/lng` once you have verified the showroom pin.
2. Create a Maps JavaScript API key in Google Cloud. Restrict it to that API and to HTTP referrers: `localhost:4321/*`, `<project>.pages.dev/*`, later your domain. It is public by design, not a secret.
3. Supply it either way: Firebase Remote Config parameter `maps_browser_key` (needs the `PUBLIC_FIREBASE_*` vars), or `PUBLIC_GOOGLE_MAPS_KEY`.

## Deploy to Cloudflare Pages (no domain needed)
Push to GitHub, then Cloudflare dashboard, Workers & Pages, Create, Pages, Connect to Git.
Build command `npm run build`, output directory `dist`, Node 20+.
Environment variables: everything in `.env.example`, with `PUBLIC_SITE_URL=https://<project>.pages.dev`.
Later domain: Pages project, Custom domains, add it, update `PUBLIC_SITE_URL` and the Maps key referrers, redeploy.
