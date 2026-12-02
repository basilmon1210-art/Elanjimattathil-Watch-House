import re
from playwright.sync_api import sync_playwright
rows=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx=b.new_context(viewport={'width':1280,'height':900},reduced_motion='reduce'); pg=ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.route(re.compile(r'.*(google|gstatic).*'),lambda r:r.abort())
    pg.goto('http://localhost:8102/index.html'); pg.wait_for_timeout(500)
    g=lambda s,pr:pg.evaluate(f"getComputedStyle(document.querySelector('{s}')).{pr}")
    for sel,name in (('header .r .btn','Header Contact Us'),('#call','Call us'),('#wa','WhatsApp')):
        pg.locator(sel).scroll_into_view_if_needed(); pg.mouse.move(2,2); pg.wait_for_timeout(100)
        rest=(g(sel,'backgroundColor'),g(sel,'color'))
        pg.locator(sel).hover(); pg.wait_for_timeout(100); hov=(g(sel,'backgroundColor'),g(sel,'color'))
        pg.mouse.down(); pg.wait_for_timeout(50); act=(g(sel,'backgroundColor'),g(sel,'color')); pg.mouse.up(); pg.mouse.move(2,2)
        pg.evaluate(f"document.querySelector('{sel}').focus()"); 
        pg.keyboard.press('Shift+Tab'); pg.keyboard.press('Tab')   # make focus-visible heuristics apply
        foc=pg.evaluate(f"(()=>{{const e=document.querySelector('{sel}');const c=getComputedStyle(e);return document.activeElement===e?c.outlineStyle+' '+c.outlineWidth+' '+c.outlineColor:'NOT FOCUSED'}})()")
        rows.append((name,rest,hov,act,foc))
    # enquiry input focus-visible state on mobile layout
    ctx2=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True); p2=ctx2.new_page(); p2.route(re.compile(r'.*(google|gstatic).*'),lambda r:r.abort())
    p2.goto('http://localhost:8102/index.html'); p2.wait_for_timeout(400); p2.locator('#f [name=email]').focus(); p2.keyboard.type('a@b.co'); p2.wait_for_timeout(500)
    st=p2.evaluate("(()=>{const e=document.querySelector('#f [name=email]'),c=getComputedStyle(e);return {bb:c.borderBottomColor,bw:c.borderBottomWidth,sh:c.boxShadow,color:c.color,lab:getComputedStyle(e.parentElement).color,val:e.value}})()")
    print('mobile input focused+typed:',st)
    # other pages sharing the header
    for url in ('collections.html','legal.html'):
        for w in (390,1280):
            c3=b.new_context(viewport={'width':w,'height':800}); p3=c3.new_page(); e3=[]; p3.on('pageerror',lambda e:e3.append(str(e))); p3.route(re.compile(r'.*(google|gstatic).*'),lambda r:r.abort())
            p3.goto('http://localhost:8102/'+url); p3.wait_for_timeout(500)
            hb=p3.evaluate("(()=>{const e=document.querySelector('header .r .btn');if(!e)return 'no header on this page (pre-existing)';const c=getComputedStyle(e);return [c.backgroundColor,c.color,e.getAttribute('href'),document.documentElement.scrollWidth-document.documentElement.clientWidth]})()")
            print(url,w,'header btn',hb,'errs',e3); c3.close()
    dup=pg.evaluate("(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return ids.filter((x,i)=>ids.indexOf(x)!==i)})()")
    print('duplicate ids on index:',dup,'| js errors:',errs)
    ctx.close(); ctx2.close(); b.close()
print(f"{'button':18s} {'rest bg/color':36s} {'hover':36s} {'active':36s} focus-visible outline")
for n,r,h,a,f in rows: print(f"{n:18s} {str(r):36s} {str(h):36s} {str(a):36s} {f}")
