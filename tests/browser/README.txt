Playwright (python) suites used for the audit. Serve public/ first:  python3 -m http.server 8102 --directory public
  python3 tests/browser/acc_test.py 8102 [desktop|phones|tablets|a11y|hybrid ...]   accordion (initial state, mouse/touch/hybrid/pen-simulated, keyboard incl. stale-pointer regressions [group kbd], Explore link, screen-reader tree)
  python3 tests/browser/form_test.py 8102        enquiry form (API mocked at the network layer)
  python3 tests/browser/resp_test.py 8102        11 widths: overflow, layout, buttons, links, accordion, contact nav
  python3 tests/browser/states_test.py           button hover/focus/active (expects port 8102)
  python3 tests/browser/a11y_enquiry_test.py 8102   enquiry accessibility + CSP violation check using the policy from public/_headers
  python3 tests/browser/jsonld_test.py 8102      rendered structured data + footer/Location text unchanged
  python3 tests/browser/button_contrast_test.py 8102   Contact/Call/WhatsApp colours + contrast in every state; other buttons unchanged
  python3 tests/browser/dom_style_compare.py 8101 8102 [widths]   ORIGINAL (8101) vs NEW (8102): every element's tag/classes/text/size/ALL computed styles for protected sections
  python3 tests/browser/ui_scope_compare.py <orig_shots> <new_shots> [rects.json]   pixel version (sub-pixel raster noise can flag the footer; prefer dom_style_compare.py)
  python3 tests/browser/e2e_test.py              from the repo root: real browser + REAL function (tests/integration/server.mjs) + mocked Google/Firestore/Resend
  python3 tests/browser/occ_pixel.py <widths>    occasions pixel comparison; edit the two ports (orig site on 8101, new on 8102)
  python3 tests/browser/shots.py <root> <outdir> <port>   per-section screenshots for diffing
Note: Playwright element screenshots of tall sections flip emulated `hover` to `hover:hover` mid-run; take the occasions shot first in a fresh context.
Backend: node tests/enquiry.test.mjs
