# Compares per-section screenshots (tests/browser/shots.py output) of the ORIGINAL site vs the new one and asserts the UI-scope rules.
# Usage: python3 tests/browser/ui_scope_compare.py <orig_dir> <new_dir> [btn_rects.json]
import sys, json
from PIL import Image, ImageChops
o,n=sys.argv[1],sys.argv[2]; W=[320,360,375,390,414,430,768,820,1024,1280,1440]
PROTECTED=['hero','brands','categories','services','featured','heritage','visit','about','footer']
bad=0
def diff(w,s):
    a=Image.open(f'{o}/{w}_{s}.png').convert('RGB'); b=Image.open(f'{n}/{w}_{s}.png').convert('RGB')
    if a.size!=b.size: return 'SIZE',None
    d=ImageChops.difference(a,b).convert('L').point(lambda v:255 if v>8 else 0); return ('same' if not d.getbbox() else 'DIFF'),d.getbbox()
print('PROTECTED sections must be pixel-identical:')
for s in PROTECTED:
    r=[diff(w,s)[0] for w in W]; ok=all(x=='same' for x in r); bad+=not ok; print(('PASS' if ok else 'FAIL'),f'{s:11s}',r if not ok else 'identical at all 11 widths')
# header: only the Contact button area may differ
rects=json.load(open(sys.argv[3])) if len(sys.argv)>3 else {}
ok=True
for w in W:
    st,bb=diff(w,'header')
    if st=='SIZE': ok=False; print('FAIL header size',w); continue
    if bb is not None:
        r=rects.get(str(w))
        if not r or not (bb[0]>=r[0]-1 and bb[1]>=r[1]-1 and bb[2]<=r[2]+1 and bb[3]<=r[3]+1): ok=False; print('FAIL header diff outside Contact button',w,bb,r)
bad+=not ok; print(('PASS' if ok else 'FAIL'),'header     differs only inside the Contact Us button rectangle')
# occasions: widths where the harness keeps touch emulation (<=430) now start collapsed (intended); everything else identical
r={w:diff(w,'occasions')[0] for w in W}
print('INFO occasions (initial state differs only on touch widths <=430, where cards now start collapsed):',r)
ok=all(r[w]=='same' for w in (768,820,1024,1280,1440))
bad+=not ok; print(('PASS' if ok else 'FAIL'),'occasions  identical at 768+ (harness hover mode); phone initial-state difference verified separately by occ_pixel.py')
print('INFO enquiry (authorised redesign):',{w:diff(w,'enquiry')[0] for w in W})
print('\nUI SCOPE:','OK' if not bad else f'{bad} FAILURE(S)'); sys.exit(1 if bad else 0)
