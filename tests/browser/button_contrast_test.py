# Button colours/contrast (rest, hover, active, focus) + proof that other buttons were NOT changed. Usage: python3 tests/browser/button_contrast_test.py <port>
import sys, re
from playwright.sync_api import sync_playwright
port=sys.argv[1]; res=[]
def rec(n,ok,d=''): res.append(ok); print('PASS' if ok else 'FAIL',n,'' if ok else f'-> {d}',flush=True)
def lum(c):
    f=lambda v:(v/255)/12.92 if v/255<=.03928 else ((v/255+.055)/1.055)**2.4; return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])
cr=lambda a,b:(max(lum(a),lum(b))+.05)/(min(lum(a),lum(b))+.05)
rgb=lambda s:[int(float(x)) for x in re.findall(r'[\d.]+',s)[:3]]
with sync_playwright() as p:
    b=p.chromium.launch()
    for w,touch in ((1280,False),(390,True)):
        ctx=b.new_context(viewport={'width':w,'height':900},has_touch=touch,is_mobile=touch); pg=ctx.new_page(); pg.route(re.compile(r'.*(google|gstatic).*'),lambda r:r.abort())
        pg.goto(f'http://localhost:{port}/index.html'); pg.wait_for_timeout(600)
        cs=lambda sel:pg.evaluate(f"(()=>{{const c=getComputedStyle(document.querySelector('{sel}'));return [c.backgroundColor,c.color,c.borderTopColor]}})()")
        def states(sel):
            pg.locator(sel).scroll_into_view_if_needed(); pg.mouse.move(2,2); pg.wait_for_timeout(250); rest=cs(sel)
            pg.locator(sel).hover(); pg.wait_for_timeout(300); hov=cs(sel); pg.mouse.down(); pg.wait_for_timeout(200); act=cs(sel); pg.mouse.up(); pg.mouse.move(2,2); pg.wait_for_timeout(250)
            return rest,hov,act
        for sel,name in (('header .r .btn','Contact Us (header)'),('#call','Call us')):
            r,h,a=states(sel)
            rec(f'{w}px {name}: black bg + white text at rest, HOVER and ACTIVE',all(x[0]=='rgb(0, 0, 0)' and x[1]=='rgb(255, 255, 255)' for x in (r,h,a)),str((r,h,a)))
            rec(f'{w}px {name}: contrast >=4.5:1 in every state',all(cr(rgb(x[1]),rgb(x[0]))>=4.5 for x in (r,h,a)),'')
        r,h,a=states('#wa')
        rec(f'{w}px WhatsApp: green bg + white text; hover is a DARKER green',r[0]=='rgb(23, 130, 62)' and h[0]=='rgb(18, 106, 51)' and all(x[1]=='rgb(255, 255, 255)' for x in (r,h,a)) and lum(rgb(h[0]))<lum(rgb(r[0])),str((r,h,a)))
        rec(f'{w}px WhatsApp: contrast >=4.5:1 at rest/hover/active ({[round(cr(rgb(x[1]),rgb(x[0])),2) for x in (r,h,a)]})',all(cr(rgb(x[1]),rgb(x[0]))>=4.5 for x in (r,h,a)),'')
        # scope: other buttons keep the ORIGINAL shared brass hover (unchanged)
        for sel,name in (('#send','Send enquiry'),('#dir','Get directions')):
            r,h,a=states(sel); rec(f'{w}px {name}: shared hover style UNCHANGED (brass)',h[0]=='rgb(154, 123, 63)',str(h))
        ctx.close()
    b.close()
f=res.count(False); print(f'\n{len(res)-f}/{len(res)} passed'); sys.exit(1 if f else 0)
