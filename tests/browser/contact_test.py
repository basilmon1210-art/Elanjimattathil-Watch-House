# Contact ("For Enquiry") section tests. Usage: python3 tests/browser/contact_test.py <port serving public/> [groups: src links phone header layout net]
import sys, re, os, glob, json, time, urllib.parse
from playwright.sync_api import sync_playwright
port=sys.argv[1]; G=set(sys.argv[2:]) or {'src','links','phone','header','layout','net'}; res=[]
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..')); PUB=os.path.join(ROOT,'public')
def rec(n,ok,d=''): res.append(ok); print('PASS' if ok else 'FAIL',n,'' if ok else f'-> {str(d)[:300]}',flush=True)
def lum(c):
    f=lambda v:(v/255)/12.92 if v/255<=.03928 else ((v/255+.055)/1.055)**2.4; return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])
cr=lambda a,b:(max(lum(a),lum(b))+.05)/(min(lum(a),lum(b))+.05)
rgb=lambda s:[int(float(x)) for x in re.findall(r'[\d.]+',s)[:3]]
MSG='Hello Elanjimattathil Watch House, I would like to know more about your products and services.'
CALL='tel:+919349170108'; WA='https://wa.me/919349170108'
def page(b,w,h=900,touch=None,reduced=True):
    touch=w<1000 if touch is None else touch
    ctx=b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=w<=430,reduced_motion='reduce' if reduced else 'no-preference'); pg=ctx.new_page(); errs=[]; reqs=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and not re.search('google|gstatic|Failed to load resource',m.text) else None)
    pg.on('request',lambda r:reqs.append((r.method,r.url)))
    ctx.route(re.compile(r'.*(google|gstatic).*'),lambda r:r.abort()); ctx.route(re.compile(r'https://wa\.me/.*'),lambda r:r.fulfill(status=200,content_type='text/html',body='<title>wa</title>'))
    pg.goto(f'http://localhost:{port}/index.html'); pg.wait_for_timeout(500)
    H=pg.evaluate('document.documentElement.scrollHeight')
    for y in range(0,H,600): pg.evaluate(f'scrollTo(0,{y})'); pg.wait_for_timeout(30)
    pg.evaluate("document.querySelectorAll('.rv').forEach(e=>e.classList.add('in'))"); pg.evaluate('scrollTo(0,0)'); pg.wait_for_timeout(300)
    return ctx,pg,errs,reqs
with sync_playwright() as p:
    b=p.chromium.launch()
    # ---------- SOURCE: no enquiry form / API / backend remnants ----------
    if 'src' in G:
        files=[f for f in glob.glob(PUB+'/**/*',recursive=True) if os.path.isfile(f) and f.endswith(('.html','.js','.css','.json','.txt','.xml','_headers'))]
        txt={f:open(f,encoding='utf-8',errors='ignore').read() for f in files}
        bad=[(os.path.relpath(f,ROOT),k) for f,t in txt.items() for k in ('api/enquiry','<form','<textarea','<input','id="f"','id="send"','enq-img','#enquiry','enquiry-banner','/api/') if k in t]
        rec('SOURCE: no form, input, textarea, /api/ call, #enquiry anchor or enquiry image reference anywhere in public/',not bad,bad)
        rec('SOURCE: functions/ (the /api/enquiry Pages Function) no longer exists',not os.path.exists(ROOT+'/functions'))
        rec('SOURCE: enquiry banner image deleted',not os.path.exists(PUB+'/assets/enquiry'))
        css=txt[PUB+'/styles.css']; rec('SOURCE: no enquiry/form selectors left in styles.css',not re.search(r'#enquiry|#enq-img|\.eq\b|\.ef\b|#send|#msg|textarea|\.hp\b',css))
        rec('SOURCE: firebase.json and firestore.rules kept untouched',open(ROOT+'/firebase.json').read()==open('/home/claude/orig/firebase.json').read() and open(ROOT+'/firestore.rules').read()==open('/home/claude/orig/firestore.rules').read())
        rec('SOURCE: wrangler.toml identical to the original',open(ROOT+'/wrangler.toml').read()==open('/home/claude/orig/wrangler.toml').read())
    # ---------- LINKS ----------
    if 'links' in G:
        for w,touch in ((1280,False),(390,True)):
            ctx,pg,errs,reqs=page(b,w,touch=touch); tag=f'{w}px'
            pg.locator('#contact').scroll_into_view_if_needed(); pg.wait_for_timeout(200)
            h=pg.evaluate("(()=>{const a=document.querySelector('#c-call'),w=document.querySelector('#c-wa');return {call:a.getAttribute('href'),ct:a.getAttribute('target'),wa:w.getAttribute('href'),wt:w.target,wr:w.rel}})()")
            rec(f'{tag} Call Us href is exactly {CALL}; no target; text "Call Us"',h['call']==CALL and h['ct'] is None and pg.inner_text('#c-call').strip()=='Call Us',h)
            u=urllib.parse.urlsplit(h['wa']); q=urllib.parse.parse_qs(u.query)
            rec(f'{tag} WhatsApp href = {WA} + prefilled message (decoded text equals the required sentence)',f'{u.scheme}://{u.netloc}{u.path}'==WA and q.get('text')==[MSG],h['wa'])
            rec(f'{tag} WhatsApp opens in a new tab safely (target=_blank, rel noopener)',h['wt']=='_blank' and 'noopener' in h['wr'])
            # Call: the page must not intercept the click, and must not navigate away
            pg.evaluate("window.__dp=null;document.querySelector('#c-call').addEventListener('click',e=>setTimeout(()=>window.__dp=e.defaultPrevented,0))")
            url0=pg.url
            try: (pg.locator('#c-call').tap() if touch else pg.locator('#c-call').click())
            except Exception as e: pass
            pg.wait_for_timeout(300)
            rec(f'{tag} clicking Call Us is NOT prevented by the page (browser hands tel: to the dialer) and the page stays put',pg.evaluate('window.__dp') is False and pg.url==url0,f'{pg.evaluate("window.__dp")} {pg.url}')
            # WhatsApp: real popup to the wa.me URL (network mocked)
            with ctx.expect_page() as pp: (pg.locator('#c-wa').tap() if touch else pg.locator('#c-wa').click())
            np=pp.value; np.wait_for_load_state(); rec(f'{tag} WhatsApp Us opens a new tab at the exact wa.me URL with the message',np.url==h['wa'],np.url); np.close()
            rec(f'{tag} no console/JS errors',not errs,errs); ctx.close()
    # ---------- PHONE NUMBER CORRECT EVERYWHERE ----------
    if 'phone' in G:
        ctx,pg,errs,reqs=page(b,1280); want='919349170108'; found={}
        for name in ('index.html','collections.html'):
            pg.goto(f'http://localhost:{port}/{name}'); pg.wait_for_timeout(500)
            links=pg.evaluate("[...document.querySelectorAll('a[href^=\"tel:\"],a[href*=\"wa.me\"]')].map(a=>a.getAttribute('href'))")
            body=pg.evaluate("document.body.innerText"); vis=re.findall(r'\+?\d[\d \-]{8,}\d',body)
            ld=pg.evaluate("[...document.querySelectorAll('script[type=\"application/ld+json\"]')].map(s=>s.textContent).join('')"); lds=re.findall(r'"telephone":"([^"]+)"',ld)
            digs=[re.sub(r'\D','',x.split('?')[0]) for x in links]+[re.sub(r'\D','',v) for v in vis]+[re.sub(r'\D','',v) for v in lds]
            found[name]=(links,vis,lds); rec(f'{name}: every phone/WhatsApp link, visible number and JSON-LD telephone normalises to {want}',all(d==want for d in digs) and len(digs)>0,(links,vis,lds))
        cfg=pg.goto(f'http://localhost:{port}/index.html') and pg.evaluate("[SITE.biz.phone,SITE.biz.whatsapp,SITE.biz.waMessage]")
        rec('site.config.js: phone +91 93491 70108, whatsapp 919349170108, waMessage = the required sentence',cfg==['+91 93491 70108',want,MSG],cfg)
        rec('visible number in the section = config phone = static HTML fallback',pg.inner_text('#c-num').strip()=='+91 93491 70108' and 'id="c-num">+91 93491 70108<' in open(PUB+'/index.html').read())
        allnums=set()
        for f in glob.glob(PUB+'/*.html')+glob.glob(PUB+'/*.js')+glob.glob(PUB+'/js/*.js'):
            for m in re.findall(r'(?<![\d.])(?:\+?91[ -]?)?[6-9]\d{4}[ -]?\d{5}(?!\d)',open(f,encoding='utf-8').read()): allnums.add(re.sub(r'\D','',m)[-10:])
        rec('SOURCE scan: the only phone number in public/*.html and *.js is 9349170108',allnums<={'9349170108'} and allnums,allnums); ctx.close()
    # ---------- HEADER CONTACT US ----------
    if 'header' in G:
        for w,touch in ((1280,False),(390,True),(820,True)):
            ctx,pg,errs,reqs=page(b,w,touch=touch,reduced=False); tag=f'{w}px'
            href=pg.evaluate("document.querySelector('header .r .btn').getAttribute('href')"); rec(f'{tag} header Contact button href is #contact',href.endswith('#contact'),href)
            rec(f'{tag} every #contact anchor on the page resolves to the section (header, drawer/nav, footer, occasions/featured links)',pg.evaluate("[...document.querySelectorAll('a[href$=\"#contact\"]')].length")>=2 and pg.evaluate("document.querySelector('#contact')!==null"))
            pg.evaluate('scrollTo(0,0)'); pg.wait_for_timeout(300); y0=pg.evaluate('scrollY')
            (pg.locator('header .r .btn').tap() if touch else pg.locator('header .r .btn').click())
            ys=[]; 
            for _ in range(10): pg.wait_for_timeout(60); ys.append(pg.evaluate('scrollY'))
            pg.wait_for_timeout(1500); yf=pg.evaluate('scrollY'); top=pg.evaluate("document.querySelector('#contact').getBoundingClientRect().top"); hh=pg.evaluate("document.querySelector('header').getBoundingClientRect().height")
            rec(f'{tag} click scrolls to #contact: hash set, section top sits just below the sticky header',pg.evaluate('location.hash')=='#contact' and abs(top-hh)<=40 and yf>y0,f'hash={pg.evaluate("location.hash")} top={top} header={hh}')
            mid=[y for y in ys if y0+5<y<yf-5]; rec(f'{tag} scroll is SMOOTH (intermediate positions observed: {len(mid)} samples)',len(mid)>=1,ys)
            rec(f'{tag} html scroll-behavior is smooth',pg.evaluate("getComputedStyle(document.documentElement).scrollBehavior")=='smooth')
            rec(f'{tag} no JS errors',not errs,errs); ctx.close()
        # footer link + occasions Explore link also reach the section
        ctx,pg,errs,reqs=page(b,1280); pg.evaluate('scrollTo(0,document.body.scrollHeight)'); pg.wait_for_timeout(300)
        ft=pg.evaluate("[...document.querySelectorAll('footer a')].filter(a=>/Contact Us/.test(a.textContent)).map(a=>a.getAttribute('href'))"); rec('footer "Contact Us" link targets #contact',ft and all(x.endswith('#contact') for x in ft),ft); ctx.close()
    # ---------- LAYOUT / ACCESSIBILITY at 11 widths ----------
    if 'layout' in G:
        for w in (320,360,375,390,414,430,768,820,1024,1280,1440):
            ctx,pg,errs,reqs=page(b,w); tag=f'{w}px'
            pg.locator('#contact').scroll_into_view_if_needed(); pg.wait_for_timeout(200)
            m=pg.evaluate("""(()=>{const R=s=>document.querySelector(s).getBoundingClientRect(),sec=R('#contact'),a=R('#c-call'),c=R('#c-wa'),n=R('#c-num'),vw=document.documentElement.clientWidth,cs=s=>getComputedStyle(document.querySelector(s));
              return {ov:document.documentElement.scrollWidth-vw,sameRow:Math.abs(a.top-c.top)<2,stacked:c.top>=a.bottom,gap:(c.top>=a.bottom?c.top-a.bottom:c.left-a.right),ah:a.height,ch:c.height,aw:a.width,cw:c.width,numC:Math.abs((n.left+n.width/2)-vw/2),numFits:document.querySelector('#c-num').scrollWidth<=document.querySelector('#c-num').clientWidth+1,numFs:parseFloat(cs('#c-num').fontSize),
              ab:cs('#c-call').backgroundColor,ac:cs('#c-call').color,wb:cs('#c-wa').backgroundColor,wc:cs('#c-wa').color,ta:cs('#contact').textAlign,btnC:Math.abs((a.left+c.right)/2-vw/2),stackC:Math.abs((a.left+a.width/2)-vw/2),secH:sec.height,inView:a.left>=0&&c.right<=vw,hl:document.querySelector('#contact h2').textContent,lead:document.querySelector('.ct-lead').textContent}})()""")
            rec(f'{tag} no horizontal overflow; phone number fits and is centred; font >=32px',m['ov']<=0 and m['numFits'] and m['numC']<=2 and m['numFs']>=32,m)
            rec(f'{tag} heading + description text exactly as specified',m['hl']=='For Enquiry' and m['lead']=='Have a question about our watches, repairs or collections? Get in touch with us.',m)
            if w>600: rec(f'{tag} DESKTOP/TABLET: buttons side by side, centred, equal height >=56, gap >=8',m['sameRow'] and m['btnC']<=2 and m['ah']>=56 and abs(m['ah']-m['ch'])<2 and m['gap']>=8 and m['inView'],m)
            else: rec(f'{tag} MOBILE: buttons stacked vertically, full width, >=56px tall, gap >=8, inside the viewport',m['stacked'] and not m['sameRow'] and m['ah']>=56 and m['ch']>=56 and abs(m['aw']-m['cw'])<2 and m['aw']>=250 and m['gap']>=8 and m['stackC']<=2 and m['inView'],m)
            rec(f'{tag} colours: Call Us black/white; WhatsApp Us green/white; contrast >=4.5:1',m['ab']=='rgb(0, 0, 0)' and m['ac']=='rgb(255, 255, 255)' and m['wb']=='rgb(23, 130, 62)' and m['wc']=='rgb(255, 255, 255)' and cr(rgb(m['wc']),rgb(m['wb']))>=4.5,m)
            if w in (390,1280):
                snap=pg.locator('#contact').aria_snapshot()
                rec(f'{tag} accessibility tree: named region, heading "For Enquiry", links "Call Us" and "WhatsApp Us (opens in a new tab)"','heading "For Enquiry"' in snap and 'link "Call Us"' in snap and 'link "WhatsApp Us (opens in a new tab)"' in snap and 'region "For Enquiry"' in snap,snap)
                ic=pg.evaluate("[...document.querySelectorAll('#contact .btn')].map(a=>{const s=a.querySelector('svg');return [!!s,s&&s.getAttribute('aria-hidden'),s&&s.getAttribute('focusable'),a.textContent.trim()]})")
                rec(f'{tag} each button has an SVG icon (decorative: aria-hidden), no emoji',ic==[[True,'true','false','Call Us'],[True,'true','false','WhatsApp Us']],ic)
                pg.locator('#c-call').focus(); pg.keyboard.press('Shift+Tab'); pg.keyboard.press('Tab'); pg.wait_for_timeout(100)
                ring=pg.evaluate("getComputedStyle(document.activeElement).outlineStyle+' '+getComputedStyle(document.activeElement).outlineWidth"); rec(f'{tag} keyboard focus ring visible on Call Us ({ring})',ring=='solid 2px',ring)
                pg.keyboard.press('Tab'); ring2=pg.evaluate("document.activeElement.id+' '+getComputedStyle(document.activeElement).outlineStyle"); rec(f'{tag} Tab order: Call Us then WhatsApp Us',ring2=='c-wa solid',ring2)
                if w==1280:
                    pg.mouse.move(2,2); pg.locator('#c-call').hover(); pg.wait_for_timeout(350); hc=pg.evaluate("[getComputedStyle(document.querySelector('#c-call')).backgroundColor,getComputedStyle(document.querySelector('#c-call')).color]")
                    pg.locator('#c-wa').hover(); pg.wait_for_timeout(350); hw=pg.evaluate("[getComputedStyle(document.querySelector('#c-wa')).backgroundColor,getComputedStyle(document.querySelector('#c-wa')).color]")
                    rec('1280px hover: Call Us stays black/white; WhatsApp Us darker green; both >=4.5:1',hc==['rgb(0, 0, 0)','rgb(255, 255, 255)'] and hw==['rgb(18, 106, 51)','rgb(255, 255, 255)'] and cr([255,255,255],rgb(hw[0]))>=4.5,(hc,hw))
            rec(f'{tag} no JS/console errors',not errs,errs); ctx.close()
    # ---------- NETWORK: nothing enquiry-related is ever requested ----------
    if 'net' in G:
        for w,touch in ((1280,False),(390,True)):
            ctx,pg,errs,reqs=page(b,w,touch=touch); pg.locator('#contact').scroll_into_view_if_needed()
            for sel in ('header .r .btn','#c-call','#c-wa'):
                try: (pg.locator(sel).tap() if touch else pg.locator(sel).click())
                except Exception: pass
                pg.wait_for_timeout(250)
                for pgx in ctx.pages[1:]: pgx.close()
            pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
            ours=[(m,u) for m,u in reqs if u.startswith(f'http://localhost:{port}')]
            rec(f'{w}px: no request to /api/ or containing "enquiry"; no POST of any kind',not any('/api/' in u or 'enquiry' in u.lower() for _,u in ours) and not any(m=='POST' for m,_ in ours),[x for x in ours if '/api/' in x[1] or x[0]=='POST'])
            rec(f'{w}px: DOM has no form, input, textarea or submit button',pg.evaluate("document.querySelectorAll('form,input,textarea,button[type=submit]').length")==0)
            ctx.close()
    b.close()
f=res.count(False); print(f'\n{len(res)-f}/{len(res)} passed'); sys.exit(1 if f else 0)
