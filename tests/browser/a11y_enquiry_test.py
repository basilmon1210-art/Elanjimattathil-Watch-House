# Enquiry-form accessibility + CSP violation test. Usage: python3 tests/browser/a11y_enquiry_test.py <port serving public/>
import sys, re
from playwright.sync_api import sync_playwright
port=sys.argv[1]; res=[]
def rec(n,ok,d=''): res.append(ok); print('PASS' if ok else 'FAIL',n,'' if ok else f'-> {d}',flush=True)
def lum(c):
    r,g,b=[x/255 for x in c]; f=lambda v:v/12.92 if v<=.03928 else ((v+.055)/1.055)**2.4; return .2126*f(r)+.7152*f(g)+.0722*f(b)
cr=lambda a,b:(max(lum(a),lum(b))+.05)/(min(lum(a),lum(b))+.05)
rgb=lambda s:[float(x) for x in re.findall(r'[\d.]+',s)[:3]]
with sync_playwright() as p:
    b=p.chromium.launch()
    for w in (320,390,768,820,1024,1280):
        ctx=b.new_context(viewport={'width':w,'height':900},has_touch=w<1024,is_mobile=w<=430); pg=ctx.new_page(); pg.route(re.compile(r'.*(google|gstatic).*'),lambda r:r.abort())
        pg.goto(f'http://localhost:{port}/index.html'); pg.wait_for_timeout(500); pg.locator('#enquiry').scroll_into_view_if_needed()
        d=pg.evaluate("""[...document.querySelectorAll('#f input:not(.hp),#f textarea')].map(e=>{const c=getComputedStyle(e),r=e.getBoundingClientRect();return {n:e.name,fs:parseFloat(c.fontSize),h:r.height,w:r.width,lab:e.getAttribute('aria-label'),desc:e.getAttribute('aria-describedby'),req:e.required,vis:!!e.closest('label')?.childNodes[0].textContent.trim()}})""")
        rec(f'{w}px: inputs >=16px (no iOS focus zoom), >=44px tall, wide enough',all(x['fs']>=16 and x['h']>=44 and x['w']>=150 for x in d),str(d))
        rec(f'{w}px: every field has a visible label, an accessible name equal to it, and an error container',all(x['vis'] and x['lab'] and x['desc'] for x in d) and [x['lab'] for x in d]==['Name','Phone Number','Email','Message (optional)'])
        rec(f'{w}px: Name/Phone/Email are required (programmatic)',[x['req'] for x in d]==[True,True,True,False])
        btn=pg.evaluate("['#send','#call','#wa'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.width,r.height]})")
        rec(f'{w}px: buttons >=44x44',all(a>=44 and h>=44 for a,h in btn),str(btn))
        # focus indicator: visible change on focus
        pg.locator('#f [name=name]').focus(); pg.wait_for_timeout(350)
        f=pg.evaluate("(()=>{const c=getComputedStyle(document.querySelector('#f [name=name]'));return [c.borderBottomColor,c.boxShadow,c.outlineStyle,c.borderColor]})()")
        pg.locator('#f [name=phone]').focus(); pg.wait_for_timeout(350)
        u=pg.evaluate("(()=>{const c=getComputedStyle(document.querySelector('#f [name=name]'));return [c.borderBottomColor,c.boxShadow]})()")
        rec(f'{w}px: focus indicator visibly differs from the unfocused state',f[0]!=u[0] or f[1]!=u[1],f'{f} vs {u}')
        # validation announcement path: submit empty -> focus to first invalid field, described by its error text, aria-invalid
        pg.wait_for_timeout(2300); pg.locator('#send').click(); pg.wait_for_timeout(200)
        v=pg.evaluate("(()=>{const a=document.activeElement;return {name:a.name,inv:a.getAttribute('aria-invalid'),desc:document.getElementById(a.getAttribute('aria-describedby')).textContent}})()")
        rec(f'{w}px: invalid submit moves focus to first invalid field; its description holds the error',v['name']=='name' and v['inv']=='true' and 'name' in v['desc'].lower(),str(v))
        rec(f'{w}px: status region is a polite live region',pg.evaluate("(()=>{const m=document.querySelector('#msg');return m.getAttribute('role')==='status'&&m.getAttribute('aria-live')==='polite'})()"))
        if w in (390,1280):
            snap=pg.locator('#f').aria_snapshot()
            rec(f'{w}px: screen-reader tree exposes named textboxes and the submit button',all(x in snap for x in ('textbox "Name"','textbox "Phone Number"','textbox "Email"','textbox "Message (optional)"','button "Send enquiry"')),snap[:300])
        if w<=900:
            # contrast of the mobile text colours against the WORST case backdrop: a pure-white pixel under the lightest overlay stop (.68 black)
            bg=[255*(1-.68)]*3
            pairs={'label':rgb('rgba(255,255,255,.88)'),'error':[255,180,171],'ok':[126,226,168],'focus gold':[230,200,135],'white':[255,255,255]}
            blended={k:[(v*.88+bg[0]*.12) if k=='label' else v for v in c] for k,c in pairs.items()}
            rec(f'{w}px: text colours >=4.5:1 against worst-case backdrop',all(cr(c,bg)>=4.5 for c in blended.values()),str({k:round(cr(c,bg),2) for k,c in blended.items()}))
        ctx.close()
    # ---------- CSP: inject the policy from public/_headers and look for violations ----------
    hdr=open('public/_headers').read(); csp=re.search(r'Content-Security-Policy: (.*)',hdr).group(1).strip()
    for page,w in (('index.html',1280),('index.html',390),('collections.html',1280)):
        ctx=b.new_context(viewport={'width':w,'height':900}); pg=ctx.new_page(); v=[]
        pg.add_init_script("window.__v=[];document.addEventListener('securitypolicyviolation',e=>window.__v.push(e.violatedDirective+' '+e.blockedURI))")
        def h(route):
            if re.search(r'(google|gstatic)',route.request.url) and 'localhost' not in route.request.url: return route.abort()
            r=route.fetch(); hd=dict(r.headers); hd['content-security-policy']=csp; route.fulfill(response=r,headers=hd)
        pg.route('**/*',h); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(f'http://localhost:{port}/{page}'); pg.wait_for_timeout(800)
        for y in range(0,3000,400): pg.evaluate(f'scrollTo(0,{y})'); pg.wait_for_timeout(60)
        v=pg.evaluate('window.__v'); ld=pg.evaluate("!!document.querySelector('script[type=\"application/ld+json\"]')")
        rec(f'CSP: {page} @{w}px loads with no violations, no JS errors, JSON-LD still injected, page rendered',not v and not errs and ld and pg.evaluate("document.querySelector('header .brand')!==null"),f'{v} {errs}')
        ctx.close()
    b.close()
f=res.count(False); print(f'\n{len(res)-f}/{len(res)} passed'); sys.exit(1 if f else 0)
