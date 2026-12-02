# AUDIT_REPORT — Elanjimattathil Watch House (final defect-correction round)

**Evidence boundary.** Everything below was verified **locally** (headless Chromium via Playwright, Node 22, mocked Google/Firestore/Resend). **No live deployment, no real Firebase/Resend credentials and no physical devices were available.** On the day of this audit `https://elanjimattathil-watch-house.pages.dev/` still served the original build (canonical `https://YOUR-DOMAIN/`, old field labels), so nothing here is production-verified. Statements are tagged **[local]**, **[simulated]**, **[not verified]** or **[code-inspected]**.

## 0. Final defect corrections (this round) — evidence
| # | Defect | Correction | Evidence |
|---|---|---|---|
| 1 | **Duplicate id (Firestore 409) could email data that was never stored.** On 409 the function returned success and emailed the *newly submitted* fields, which differed from the stored document. | On 409 the function now **reads the stored document** (`getStored`) and uses only its fields. Same details → 200. Different details → **HTTP 409, nothing overwritten, new data never emailed** (the browser then rotates to a new id so the corrected enquiry saves as a new one). Email retry happens only if stored `deliveryStatus != "sent"` (idempotent; provider `Idempotency-Key` unchanged). Lookup failure or malformed stored doc → 502, no email, no success claim. | `tests/enquiry.test.mjs` **53/53** (11 new DUP tests: same/different payload × not-configured/sent/failed, message-only, phone/email-only, lookup 500, malformed doc, no data leak). **Mutation check:** emailing new data on 409 makes 6 tests fail **[local]**. Real-stack: `e2e_test.py` 15/15 incl. DUP id + different payload through the real function **[local, mocked services]**. Browser: `form_test.py` 75/75 incl. 409 → error shown + new id next submit. |
| 2 | **Initial state:** `setOpen(cards[0], true)` opened card 1 on every device. | Touch devices (`matchMedia('(hover:hover)')` false) now start **all collapsed** (tap to expand); hover-capable desktops keep card 1 open. No CSS change. | `acc_test.py`: initial = `[]` on phones (320/390/430) and tablets (768/820/1024 touch), `[0]` on desktop. Pixel: new initial == original all-collapsed state, 29/29 occasion comparisons identical (phones 18, tablets 768/820 + desktop 1280, 11) **[local]**. A touchscreen laptop whose primary pointer is a mouse reports `hover:hover` and therefore starts with card 1 open (hybrid is emulated with `hover:none` in Playwright, so that exact case was not run). |
| 3 | **Stale pointer state could suppress keyboard activation** (`last` fallback; e.g. mouse pointerdown then pointercancel). | A click whose target is the hidden toggle button is **always** treated as keyboard/assistive (a mouse cannot reach it); `last` is cleared on `pointercancel` and after every click; the fallback is used only for clicks on the card body. | `acc_test.py` group `kbd` (3 configs: desktop mouse, hybrid, phone touch): pointerdown+pointercancel then Enter/Space; stale mouse pointerdown without click then Enter; legacy click without `pointerType` (older Safari) on button toggles and on body after mouse is ignored, after touch toggles; Enter/Space after real mouse and touch use; 6 alternating presses. **Mutation check:** removing the target exemption fails 6 tests **[local]**. Pen is still simulated. |
| 4 | **Hover contrast:** shared `.btn.fill:hover` made Contact Us / Call us brass with white text (3.98:1). | `header .r .btn.fill:hover, #enquiry #call:hover` stay **black + white** on hover (contrast 21:1); WhatsApp hover stays darker green `#126a33` (rest `#17823e` 4.88:1, hover 6.7:1). Scoped to those buttons only; Send enquiry / Get directions keep the original shared brass hover. | `button_contrast_test.py` 16/16 at 1280 and 390px: rest/hover/active colours, contrast ≥4.5 in every state, other buttons unchanged **[local]**. |
| 5 | **Unintended footer and Location changes.** | Footer restored to the original output: `footerContact:false` in config (set `true` to show phone/WhatsApp in the footer) and `region:'Kerala'` again; the Location address line restored to "Kerala"; the Keralam spelling is kept for structured data only (`regionSeo`). Header Contact button change and the authorised enquiry redesign kept. | `dom_style_compare.py` (original vs new, 8 widths): hero, brands, categories, services, featured, heritage, **visit, about, footer** are identical in tag, classes, text, size and **every computed CSS property**; header differs only in the Contact Us button element **[local]**. `jsonld_test.py` 10/10 incl. footer text unchanged. |
| 6 | **Privacy/licensing.** | `legal.html` stays `noindex,follow` and out of the sitemap; README + this report state the policy is **unfinished placeholder text** and a launch blocker (the form collects name/phone/email). Font: the bundled Browne de Calvin is the **free non-commercial** release; commercial web-font licences are sold separately; **no licence evidence exists in the repo**; the font was **not** replaced. Details in `FONT_LICENSE.md`. | `check-seo.mjs` 29/29 (legal noindex, excluded from sitemap); font metadata read with fontTools; licence pages found via web search (not read in full) **[not verified: whether the shop owns a licence]**. |
| 7 | Final testing. | Regression tests added for every item above; full reruns in §11. | §11 |
Note on method: pixel diffs of the footer are unreliable because content above it (collapsed phone cards, taller enquiry) shifts it by a sub-pixel, so a structural computed-style comparison (`dom_style_compare.py`) was added and is the evidence used for "unchanged".

## 1. Executive summary
- **Code is deployment-ready; the system is not yet production-verified.** The remaining blockers are owner actions only: deploy, set 2 Firebase secrets + confirm `FIREBASE_PROJECT_ID`, (optionally) create the `RATE` KV namespace, WAF rule, and Resend account/domain. Exact steps in §13; `scripts/verify.mjs` checks each one.
- Done in the previous round: desktop/touch accordion kept to the specified behaviour; the non-interactive "Explore" label is now a real, accessible link; email notification added (off until configured, never blocks or loses an enquiry); full-origin check, streamed size cap; SEO placeholders fixed; security headers + tested CSP; enquiry inputs 16px at every width; asset audit; verification tooling. **Final correction round:** duplicate-id email bug, touch initial state, stale-pointer keyboard risk, hover contrast, footer/Location restore, privacy/licence documentation (§0). Totals now: 143 accordion + 53 backend + 75 form + 51 a11y/CSP + 16 button + 15 end-to-end + SEO/JSON-LD checks.
- **Not changed visually:** every section other than the Enquiry (and the Contact Us button) is pixel-identical to the original at 11 widths, except config-driven footer text and the one-word address change (§12).

## 2. Files modified (versus the original ZIP; full diff in `CHANGES.patch`)
| File | Purpose / change |
|---|---|
| `functions/api/enquiry.js` | Validation hardening, idempotent Firestore write, full-origin check, streamed 10 KB cap, **email notification** (Resend) after the write, delivery status recording, **409 duplicate handling from the stored document**, no internal detail in responses |
| `public/main.js` | Accordion (pointer-type aware, hidden native toggle button + real Explore link, touch devices start collapsed, keyboard clicks independent of pointer state), hardened form submit, new id after a 409 |
| `public/styles.css` | Enquiry-scoped block (mobile redesign, buttons, 16px inputs); 4 `.occ` bug-fix edits + 4 new `.occ` rules; hover rules for the 2 authorised buttons (§12) |
| `public/index.html` | Enquiry labels/aria, `fill` on Call us, title, canonical/og/twitter metadata (address text restored to the original) |
| `public/collections.html`, `public/legal.html` | Title, canonical/og/twitter (collections); distinct title + `noindex` (legal, placeholder text) |
| `public/robots.txt`, `public/sitemap.xml` | Real origin instead of `YOUR-DOMAIN` |
| `public/common.js` | Header Contact Us uses existing `.btn.fill`; JSON-LD gets `image`, `sameAs` and `regionSeo`; footer phone/WhatsApp gated by `footerContact` (default off = original footer) |
| `public/site.config.js` | phone, WhatsApp (buttons + structured data), `footerContact:false`, `url`, `sameAs` (Facebook, structured data only), `regionSeo:'Keralam'` (structured data only; `region` stays `Kerala`), `mapsQuery` |
| `public/_headers` | Added `X-Frame-Options`, `Permissions-Policy`, `Content-Security-Policy` |
| `wrangler.toml` | Comments + commented KV/Resend template (no values invented) |
| `README.md` | Rewritten: Firebase, Pages, rate limiting, email, duplicate handling, verification, tests; font-licence and unfinished-privacy-policy notices |
New: `FONT_LICENSE.md`, `MISSING_ASSETS.md`, `scripts/{verify,check-assets,check-seo}.mjs`, `tests/**`, `.gitignore`, `.dev.vars.example`, `CHANGES.patch`, this report and `CHATGPT_VALIDATION.md`.
Unmodified: `firestore.rules`, `firebase.json` (byte-identical), all images/fonts, `js/*`, `data/products.json`.

## 3. Root causes (all rounds)
- **Accordion (original):** two competing click handlers (open then immediately close on touch); `.occ.open{flex}` gated behind `@media(hover:hover)` (touch tablets never widened); duplicate `:hover` CSS state; card was an `<a>` that always `preventDefault`ed. **Round 3 defect (mine):** a global `click` toggle also fired for mouse. Fixed by splitting on `pointerType`.
- **Enquiry form:** live cause **not determinable from the repo** (original returned Firestore status to the browser → Firestore/auth side). Candidates: wrong `FIREBASE_PROJECT_ID`, Firestore API/DB missing, service-account IAM, mis-pasted key, secrets/vars precedence, `functions/` not deployed. Code defects fixed: leaked debug detail, clock-skew bot trap, newline loss, weak phone check, coercion/truncation, swallowed JSON errors, no idempotency, no timeouts, key-parsing fragility.
- **Mobile enquiry:** `.eq{grid-template-columns:1fr}` stacked the image on top (now a scoped full-bleed background). **Buttons:** Call/WhatsApp were `aria-disabled` because phone/WhatsApp were empty in config.

## 4. Live enquiry system (task item 2) — status per check
| Check | Status | Evidence / what is needed |
|---|---|---|
| `FIREBASE_PROJECT_ID` = service-account `project_id` | **[not verified]** | No service account available. `wrangler.toml` says `elanjimattathil-watch-house` (unverified). `node scripts/verify.mjs service-account <key.json>` compares them and prints the fix. Offline mode tested with generated keys: match → pass, mismatch → FAIL + instruction **[local]**. |
| `FIREBASE_CLIENT_EMAIL` correct | **[not verified]** | Script checks the `…@<project>.iam.gserviceaccount.com` shape and uses it for the token exchange. |
| `FIREBASE_PRIVATE_KEY` parsed correctly | **[local]** for formats | Function accepts real newlines, literal `\n`, surrounding quotes (tests: real RSA signing verified against the public key). The deployed secret itself **[not verified]**. |
| Firestore API enabled / database exists / write permission | **[not verified]** | `verify.mjs service-account <key> --write` tests API, database, read and write (creates and deletes one doc in `_healthcheck`). Required: Cloud Firestore API on, database `(default)` in Native mode, role *Cloud Datastore User*. |
| Pages Functions deployed; `/api/enquiry` routing | **[not verified live]** | `wrangler@3 pages functions build functions` → "Compiled Worker successfully" **[local]**; live site is still the original build; the sandbox could not request `/api/enquiry`. `verify.mjs site <url>` checks GET→405 JSON (routed), invalid POST→400 (secrets present, nothing written), foreign Origin→403; exercised against the local harness **[local]**. |
| Full stack form → function → Firestore → email | **[local, mocked]** | `tests/browser/e2e_test.py`: real browser + real function code + in-memory Firestore/Resend: 15/15. |
No credentials were invented or requested.

## 5. Email notification (task item 3)
Design (`functions/api/enquiry.js`): Firestore write first (source of truth) → then `waitUntil(notify)`; the customer response never depends on email.
| Requirement | Implementation | Test |
|---|---|---|
| Provider | Resend REST API (`POST /emails`), no dependency; verified in Resend docs: `Idempotency-Key` header (24 h, ≤256 chars), mandatory `User-Agent`, `onboarding@resend.dev` only delivers to the account owner, domain verification required | — |
| Keys never exposed | `RESEND_API_KEY` is a Worker secret, never in `public/` | secret scan clean **[local]** |
| Email only after a successful write | `notifyShop` runs only when Firestore returned 2xx/409 | "Firestore failure → NO email" ✔ (unit + e2e) |
| Provider failure ≠ Firestore failure | Separate try/catch; 1 retry on 429/5xx/timeout (same idempotency key); 4xx not retried | provider 403/500/network ✔ |
| Enquiry never lost | Stored first; customer still sees success; `deliveryStatus` PATCHed to `failed` so the shop can find it | e2e "provider outage" ✔ |
| Safe logging | Status code + first 200 chars of the provider error; no PII, no key | code-inspected |
| No duplicate emails on retry | Idempotency-Key = `enquiry-<id>`; same client id on retry | ✔ (same key across retries) |
| No false claim to customers | Response is only `{ok,id}`; message says "Your enquiry has been sent" (the enquiry), never "email" | ✔ |
| Injection | Text-only body (no HTML), JSON-encoded; `reply_to` is regex-validated; control chars stripped | ✔ hostile name test |
**Off by default.** Needs 3 values the project does not have: `RESEND_API_KEY` (sending-only key), `NOTIFY_EMAIL_FROM` (an address on a **verified sending domain**; a `*.pages.dev` hostname cannot be verified, so a domain you control is required; `onboarding@resend.dev` works only to the Resend account owner, for testing), `NOTIFY_EMAIL_TO` (shop inbox, ≤5 comma-separated). Until all three are set, enquiries are stored with `deliveryStatus: "not_configured"` and **nobody is emailed**. `sent` means Resend accepted the message, not that it was delivered (use Resend webhooks for that). **Real email delivery was not tested** **[not verified]**.

## 6. Rate limiting and security review (task item 4)
| Area | Finding / decision | Trade-off |
|---|---|---|
| KV `RATE` | Code supports it (5 valid enquiries / 10 min / IP, after validation). `wrangler.toml` now carries the commented binding + creation command; **binding not active until you create the namespace** **[not verified]** | KV is eventually consistent → soft limit; fails **open** on KV error so a KV outage never blocks a customer |
| WAF rule | Recommended (README §3): `POST /api/enquiry`, block >5/10 min/IP | Shared mobile-carrier IPs could occasionally be limited; limit is generous for a shop |
| Origin | **Full origin** compare (scheme+host+port); `Origin: null`/garbage rejected | — |
| Missing Origin | Now **rejected** unless `Sec-Fetch-Site: same-origin` | Browsers always send one of these on a fetch POST; tools like curl need `-H "Origin: …"`. A privacy setting that strips both would block that user (very rare). Email makes spam costlier, so strict was chosen |
| Request size | Streamed read, hard 10 KB cap (works without Content-Length); message ≤1000 chars | A legitimate message cannot approach 10 KB |
| Validation | name 2–100; phone 7–15 digits, `[+()\d\s-]` only; email regex ≤120 (not RFC-complete, deliberately simple); message ≤1000, newlines kept, over-length rejected not truncated; non-strings rejected | Unusual valid emails (quoted locals) are rejected |
| Idempotency | Client 32-hex id → Firestore doc id (`409` = already stored = success) and email Idempotency-Key | id is not secret; creation never overwrites |
| Bot protection | Honeypot + minimum fill time (client-measured `elapsed`) + origin + rate limit. Turnstile **not implemented** (needs a site key + visible/invisible widget) | Determined scripts can still pass; WAF is the real control |
| Firestore access | Rules unchanged (byte-identical): client create/delete denied, admin-only read/update. Function writes via service-account IAM. Recommend a dedicated service account with *Cloud Datastore User* only | That role can read/write the whole database; acceptable for a single-purpose project |
| Error logging | Server-side only; client gets generic strings; no secrets/PII logged | — |
| Exposed credentials | Scan of repo: none (tests generate keys in memory; `.dev.vars.example` is placeholders). `.gitignore` covers `.dev.vars` | The service-account JSON must be kept out of git by you |
| Headers | `nosniff`, `Referrer-Policy`, `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy`, CSP: `script-src 'self'` + hash for the single inline `onerror="this.remove()"`, fonts/Maps allowed, `frame-ancestors 'self'` | **[local]** CSP tested by injecting the policy in Playwright: 0 violations on index (1280/390) and collections. Cloudflare serving `_headers` **[not verified live]**. A missed external origin would fail silently in some browser |
| XSS | Form messages use `textContent`; templates render trusted owner-controlled config/products JSON | Not a full code audit of `js/*` |

## 7. SEO and metadata (task item 5) **[local]**
- Real origin `https://elanjimattathil-watch-house.pages.dev` in canonical + og:url (index, collections), sitemap (2 URLs), robots `Sitemap:` line. **If a custom domain is connected, update `site.config.js` `url`, the two canonical/og tags, sitemap and robots.**
- Titles made unique (index "Elanjimattathil Watch House, Piravom | The Complete Watch House", collections, legal); descriptions 149/105 chars; added `og:site_name`, `og:locale`, `og:image` (+width/height/alt), `twitter:image`. The image is the existing genuine storefront photo `assets/store/store-photo.webp` (680×510; small for large-card previews).
- `legal.html` is placeholder text → `noindex,follow`, excluded from sitemap.
- JSON-LD (runtime-generated, one block): LocalBusiness/Store, telephone `+91 93491 70108`, address Private Bus Stand / Piravom / Keralam (structured data only, matching the verified Google spelling) / 686664 / IN, url, image, `sameAs` = the supplied Facebook page only. **No** opening hours, email, geo, ratings (not supplied). Facebook is deliberately **not** added to the footer.
- Checks: `node scripts/check-seo.mjs` 29/29; `tests/browser/jsonld_test.py` 9/9.
- Remaining: JSON-LD is injected by JavaScript (Googlebot renders it; some other crawlers do not); visible text and meta description say "Kerala" while structured data uses "Keralam" (the spelling you supplied); no visible text was changed.

## 8. Image and brand asset audit (task item 6)
Full report: `MISSING_ASSETS.md`. Summary: 7 referenced files are missing (`hero-05..07.webp`, `featured-brands/brand-01..04-logo.svg`); 8 unused brand PNGs exist (Sonata, Oreva, Timex, boAt, Titan, Ajanta, Casio, Fastrack) and could fill the featured-brand slots **but the brand each slot is for is unknown, so none were assigned**; no unused file can fill the hero slots. `logo-placeholder.svg` is **not** a placeholder: it renders the shop's emblem (name, EWH monogram, "The Complete Watch House"); authenticity/licence of the artwork cannot be confirmed. Nothing was fabricated.

## 9. Occasion accordion (task item 7)
Behaviour (unchanged from the final spec): **mouse** hover opens, leaving the section collapses, click does nothing; **touch/pen** tap toggles (tap another switches, tap open collapses); **keyboard/AT** Enter/Space on a native button. Implementation: one `open` state; `click` toggles only if `click.pointerType !== 'mouse'` (fallback: last `pointerdown` type); `pointerenter/leave` act only for mouse.
**Explore label → real link, no nested interactive elements.** Each card now contains a visually-hidden native `<button class="occ-t">` (carries `aria-expanded`, `aria-controls`, name from the heading, description from the paragraph) and, as its **sibling**, `<a href="#enquiry" aria-label="Explore <title>"><span>Explore</span></a>`. The link is focusable/clickable **only while its card is open** (`tabindex`, `aria-hidden`, `pointer-events`). Headings are real `h3`s again (previously hidden inside `role=button`). Focus ring: drawn on the card via `:has(.occ-t:focus-visible)` (2px brass, as before); the link uses the global ring.
Appearance preserved **[local]**: pixel comparison original vs new of `#occasions`, 29/29 identical this round (phones 320/390/430 × initial/all-collapsed/each card forced open; 768, 820 initial + collapsed; 1280 × initial/collapsed/each card open/hover). Forced-open states on touch tablets are not compared because the original never widens the open card on touch (the fixed bug). Footprint: JS template/handlers, 4 new `.occ` rules (§12).
Tests (`tests/browser/acc_test.py`, real transitions, MutationObserver double-trigger check): **143/143** = keyboard/stale-pointer 24, desktop mouse ×3 widths 27, phones ×3 30, tablets ×3 touch 30, accessibility 18, hybrid 14 (all groups run this round). Covers: hover opens; mouse click does nothing (0 class mutations); mouse leave collapses; tap expands/switches/collapses; one tap = one class change; rapid taps; keyboard Enter/Space; Tab skips the hidden link when closed and reaches it when open; Enter on the link navigates; ring visible; accessibility-tree snapshot (heading + named expandable button per card, one link). **Hybrid** (touchscreen laptop emulation: mouse + touch in one page) 14/14. **Pen is simulated** with synthetic `PointerEvent`s **[simulated]**; touch is CDP emulation, not real hardware. Initial state: hover-capable desktop = card 1 open; touch devices = all collapsed (§0 item 2).
Limits: `:has()` needs Chrome 105+/Safari 15.4+/Firefox 121+ (older browsers lose only the card-level focus ring); real VoiceOver/TalkBack not tested.

## 10. Enquiry form accessibility (task item 8) **[local]**
`tests/browser/a11y_enquiry_test.py`, 6 widths (320, 390, 768, 820, 1024, 1280): inputs **≥16px at every width** (now also 901–1280px; desktop form is 15px taller as a result), ≥44px tall; buttons ≥44×44; visible label + equal accessible name + error container per field; Name/Phone/Email programmatically required; focus indicator visibly differs from the unfocused state; invalid submit moves focus to the first invalid field whose description contains the error; `#msg` is `role=status aria-live=polite`; accessibility tree exposes named textboxes and the button; text colours on the mobile overlay ≥4.5:1 against the worst-case backdrop (white pixel under the lightest overlay stop): label/white 7.8, error 4.6, success 5.0, focus gold 4.8. **51/51 including CSP.** Known: pre-existing `.btn.fill:hover` brass gives white text 3.98:1 (shared style, not changed); real screen readers and real iOS not tested.

## 11. Test and build results
| Check | Result |
|---|---|
| Backend `node tests/enquiry.test.mjs` | **53/53** (+ mutation checks: weakening origin or idempotency, or emailing new data on a 409, makes tests fail) |
| Accordion (all groups incl. keyboard/stale-pointer) | **143/143** |
| Form browser (`form_test.py`, mocked API) | **75/75** |
| Responsive (`resp_test.py`) | **11/11 widths**, 0 overflow/errors |
| Enquiry a11y + CSP | **51/51** |
| End-to-end (real function + mocked services) | **15/15** |
| Button contrast/states + scope (`button_contrast_test.py`) | **16/16** |
| Structural UI-scope comparison (`dom_style_compare.py`, 8 widths) | protected sections identical; header differs only in the Contact button |
| Button states | pass |
| JSON-LD + footer/Location unchanged | 10/10; SEO static 29/29 |
| Occasion pixel comparison | 29/29 identical |
| `node --check` all JS/MJS, JSON parse, Python AST | OK |
| `wrangler@3 pages functions build functions` | Compiled successfully |
| Secret scan | none outside placeholders/tests |
| `firestore.rules`, `firebase.json` | byte-identical to original |
**Could not be performed:** any live test (deploy, real Firestore write, real email, KV, WAF, `_headers` on Cloudflare); `verify.mjs` network paths against Google (only offline + site-vs-mock tested); physical devices; real screen readers; ESLint/HTML validator (none configured). Harness note: Playwright element screenshots of tall sections flip emulated `hover`, so occasion pixel checks take that shot first in a fresh context.

## 12. UI Change Scope Verification
**UI-related files modified:** `public/styles.css`, `public/index.html`, `public/main.js` (occasion markup), `public/common.js` (header button class), `public/site.config.js` (content), `public/collections.html`/`legal.html` (head only), `public/_headers`.
**CSS added/changed this round:** `header .r .btn.fill:hover, #enquiry #call:hover` (+ one mobile border override `#enquiry #call:hover`); previous round: `.occ a`, `.occ.open a`, `.occ-t` (visually hidden button), `.occ:has(.occ-t:focus-visible)` (focus ring), and `#enquiry .ef input:not(.hp),#enquiry .ef textarea{font-size:1rem}`. **Earlier rounds (unchanged):** `.occ` +`cursor:pointer`, `.occ.open::before`, `.occ.open p,.occ.open span`, `@media(min-width:761px){.occ.open{flex:3.2}}`; removal of enquiry-only rules from the shared 900px block; the `#enquiry …` scoped block. No global/element/token/breakpoint/font/colour change; no new global selector; header Contact and Call us reuse the existing `.btn.fill`.
**Structural comparison vs the original (8 widths; tag, classes, text, size and all computed CSS of every element):** Hero, Brands, Categories, Services, Featured, Heritage, **Visit, About and Footer are identical**; Header differs only in the Contact Us button (and its two text spans). Enquiry: authorised redesign; desktop form is 15 px taller (16px inputs). Occasions appearance preserved (pixel comparison, §9). The earlier footer/Visit differences (phone number, WhatsApp link, "Keralam") were **removed** this round.
**Remaining shared impacts:** header Contact Us is filled on every page using `common.js` (requested). Phone/WhatsApp feed the buttons and JSON-LD only. `mapsQuery` (map embed + Get Directions target) differs from the original (needed so directions lead to the listed shop; the visible Location text is unchanged).

## 13. Deployment requirements (consolidated)
1. **Firebase:** Firestore `(default)` (Native), Cloud Firestore API enabled, rules deployed (`npx firebase-tools deploy --only firestore:rules`), dedicated service account with *Cloud Datastore User*; key JSON kept out of git. Run `node scripts/verify.mjs service-account ./key.json --write`.
2. **Cloudflare Pages:** `FIREBASE_PROJECT_ID` in `wrangler.toml` = key's `project_id` (single definition). Secrets: `npx wrangler pages secret put FIREBASE_CLIENT_EMAIL|FIREBASE_PRIVATE_KEY --project-name elanjimattathil-watch-house`.
3. **Deploy from repo root:** `npx wrangler pages deploy public --project-name elanjimattathil-watch-house` (dashboard upload of only `public/` omits the API).
4. **Verify:** `node scripts/verify.mjs site https://elanjimattathil-watch-house.pages.dev` (then `--submit` once, delete the test doc); `npx wrangler pages deployment tail …` for logs; check response headers include the CSP.
5. **Rate limiting:** `npx wrangler kv namespace create RATE` → uncomment `[[kv_namespaces]]` in `wrangler.toml` with the id → redeploy; add the WAF rule (§6).
6. **Email (optional):** Resend account + sending-only API key + verified domain; secrets `RESEND_API_KEY`, `NOTIFY_EMAIL_FROM`, `NOTIFY_EMAIL_TO`. Test with `--submit`; inspect `deliveryStatus` in Firestore.
7. **After a custom domain:** update `url` in `site.config.js`, canonical/og tags, sitemap, robots.

## 14. Remaining risks / open items
1. Live behaviour of everything in §4–§6 unverified; the original live failure's cause still unknown until `verify.mjs` is run against the real project.
2. Email needs the owner's provider, domain and addresses; until then no one is notified of enquiries (read Firestore).
3. Rate limiting inactive until the KV namespace (and WAF rule) exist.
4. Hero slides 05–07 and 4 featured-brand logos missing; owner input needed (`MISSING_ASSETS.md`).
5. **Font licence not cleared:** the bundled heading font is the free non-commercial release; no commercial licence evidence; not replaced (`FONT_LICENSE.md`). Logo/emblem authenticity and licence also unconfirmed.
6. **Privacy policy and terms are unfinished placeholders** (page noindexed; footer links still lead to it) while the form collects personal data: launch blocker. Opening hours, email, Instagram/YouTube, coordinates not supplied.
7. Maps embed/directions use the query "Elanjimattathil Watch House Piravom"; not confirmed against Google; call/WhatsApp handoff not tested on real phones.
8. CSP could block a future third-party resource; Turnstile not implemented; JSON-LD is JS-generated; og image is small (680×510).
9. Strict missing-Origin policy is a deliberate trade-off (§6).
