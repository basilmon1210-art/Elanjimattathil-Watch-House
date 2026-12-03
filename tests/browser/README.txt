Playwright (python) suites. Serve public/ first:  python3 -m http.server 8102 --directory public
  python3 tests/browser/contact_test.py 8102 [src links phone header layout net]   Contact ("For Enquiry") section: links, wa.me message, number everywhere, header scroll, 11 widths, a11y, no form / no /api requests
  python3 tests/browser/acc_test.py 8102 [kbd desktop phones tablets a11y hybrid]  "Watch for every occasion" accordion
  python3 tests/browser/jsonld_test.py 8102                                        rendered structured data; footer/Location text unchanged
  python3 tests/browser/dom_style_compare.py <baseline_port> <new_port> [widths]   baseline build vs new build: every element's tag/classes/text/size/ALL computed CSS per section (INCLUDE_OCC=1 adds the occasions section)
  python3 tests/browser/occ_pixel.py <widths>                                       occasions pixel comparison (edit the two ports inside)
Note: contact_test.py 'src' compares firebase.json/firestore.rules/wrangler.toml with the original upload at /home/claude/orig (adjust the path if you run it elsewhere).
