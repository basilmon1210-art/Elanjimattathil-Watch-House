# Heading font licence status (Browne de Calvin)

**Status: NOT CONFIRMED for commercial use. Not replaced. Owner decision required.**

## What was checked
| Evidence | Finding |
|---|---|
| Font file metadata (`BrowneDeCalvin-Regular.otf`, read with fontTools) | Copyright/licence fields: "Jolicia Type - All rights reserved." Version 1.000, designer Laire Banyu Sandi Pawenang, foundry Jolicia Type. **No licence grant or licence URL is embedded.** |
| Free-font listings (FontSpace; Cufonfonts; BeFonts) | License: **"Freeware, Non-Commercial" / "Free for personal use"**; the foundry's text says personal, non-profit use only, with misuse subject to a corporate-licence fee. |
| Commercial listings (Fontspring; MyFonts; foundry page referenced by the free listings: https://joliciatype.com/browne-de-calvin/) | A commercial licence is sold separately. At the time of checking: Fontspring "8 fonts from $45.00" (licence summary lists Desktop, **Web Font**, Application, Digital Ad, Ebook); MyFonts "single styles from $25.00, full family $44.99". Prices and terms can change; read the licence before buying. |
| Repository | No licence document, receipt or purchase record for this font. |
Conclusion: the bundled files are the free non-commercial release. A shop website is commercial use, so the site should not go live with these files unless the owner holds a commercial web-font licence. I cannot see whether one exists.

## Options (nothing has been changed)
1. **Buy the commercial web-font licence** (Regular style is the only one the site uses; check the licence covers web fonts and your expected page views) from the foundry, MyFonts or Fontspring. Keep the design exactly as is; if the purchase ships different font files, replace `public/assets/fonts/BrowneDeCalvin-Regular.woff2/.otf` (same file names keep `styles.css` untouched).
2. **Replace with an open-licence font** (SIL OFL, commercial use allowed). The site already falls back to **Cormorant Garamond** in `--head` (it is loaded from Google Fonts in `index.html`); removing the `@font-face` would switch headings to it automatically. Other open serif display options on Google Fonts: Playfair Display, Bodoni Moda. **I have not visually compared any of them**, and any swap changes heading appearance, so it needs your approval.
3. Keep as is for a private/non-public review only.

## Not verified
Whether the shop already owns a licence; the current price/terms on the vendor pages; the licence text itself (not read in full).
