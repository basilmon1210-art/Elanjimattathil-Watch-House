import sys, re
from playwright.sync_api import sync_playwright
port=sys.argv[1]; W=[320,360,375,390,414,430,768,820,1024,1280,1440]; rows=[]; fails=[]
def chk(w,n,ok,d=''):
    if not ok: fails.append((w,n,d))
    return ok
with sync_playwright() as p:
    b=p.chromium.launch()
    for w in W:
        touch=w<1024; ctx=b.new_context(viewport={'width':w,'height':900},has_touch=touch,is_mobile=w<=430,reduced_motion='reduce')
        pg=ctx.new_page(); errs=[]; bad=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and not re.search('google|gstatic|Failed to load resource',m.text) else None)
        pg.on('response',lambda r:bad.append((r.status,r.url)) if r.status>=400 and 'google' not in r.url and 'gstatic' not in r.url and not re.search(r'featured-brands/brand-0\d-logo\.svg|hero/hero-0[567]\.webp',r.url) else None)
        pg.route(re.compile(r'.*(google|gstatic).*'),lambda r:r.abort())
        pg.goto(f'http://localhost:{port}/index.html'); pg.wait_for_timeout(500)
        h=pg.evaluate('document.documentElement.scrollHeight')
        for y in range(0,h,500): pg.evaluate(f'scrollTo(0,{y})'); pg.wait_for_timeout(50)
        ov=pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')
        # per-section overflow (any element wider than viewport, excluding intentionally scrolling carousels/marquee)
        wide=pg.evaluate("""(()=>{const vw=document.documentElement.clientWidth;const out=[];document.querySelectorAll('main *,footer *,header *').forEach(e=>{if(e.closest('.mq,.fc,.hp,.occ'))return;const r=e.getBoundingClientRect();if(r.width&&(r.right>vw+1||r.left<-1))out.push(e.tagName+'.'+e.className)});return out.slice(0,5)})()""")
        cs=lambda sel,props:pg.evaluate(f"(()=>{{const e=document.querySelector('{sel}'),c=getComputedStyle(e);return {{{','.join(f'{x}:c.{x}' for x in props)}}}}})()")
        hdr=cs('header .r .btn',['backgroundColor','color','minHeight'])
        call=cs('#call',['backgroundColor','color']); wa=cs('#wa',['backgroundColor','color'])
        hrefs=pg.evaluate("({call:document.querySelector('#call').getAttribute('href'),wa:document.querySelector('#wa').getAttribute('href'),dir:document.querySelector('#dir').href,map:document.querySelector('#map').src,hdr:document.querySelector('header .r .btn').getAttribute('href')})")
        okbtn=hdr['backgroundColor']=='rgb(0, 0, 0)' and hdr['color']=='rgb(255, 255, 255)' and call['backgroundColor']=='rgb(0, 0, 0)' and call['color']=='rgb(255, 255, 255)' and wa['backgroundColor']=='rgb(23, 130, 62)' and wa['color']=='rgb(255, 255, 255)'
        okhref=hrefs['call']=='tel:+919349170108' and hrefs['wa'].startswith('https://wa.me/919349170108?text=') and 'destination=Elanjimattathil%20Watch%20House%20Piravom' in hrefs['dir'] and 'Elanjimattathil%20Watch%20House%20Piravom' in hrefs['map']
        sizes=pg.evaluate("['#call','#wa','#send'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]})")
        okbtn&=all(hh>=44 and ww>=44 for ww,hh in sizes)
        # enquiry layout
        g=pg.evaluate("""(()=>{const R=s=>document.querySelector(s).getBoundingClientRect(),sec=R('#enquiry'),img=R('#enq-img'),ef=R('.ef'),i=document.querySelector('#enq-img img');
          const inp=getComputedStyle(document.querySelector('#f [name=name]')),ta=getComputedStyle(document.querySelector('#f textarea'));
          return {pos:getComputedStyle(document.querySelector('#enq-img')).position,imgFits:Math.abs(img.top-sec.top)<=1&&Math.abs(img.bottom-sec.bottom)<=1&&Math.abs(img.left-sec.left)<=1&&Math.abs(img.right-sec.right)<=1,
          efInside:ef.top>=img.top&&ef.bottom<=img.bottom&&ef.left>=img.left&&ef.right<=img.right,sideBySide:img.right<=ef.left+1,loaded:i&&i.naturalWidth>0,fit:i&&getComputedStyle(i).objectFit,
          inpTop:inp.borderTopWidth,inpBot:inp.borderBottomWidth,inpBg:inp.backgroundColor,taTop:ta.borderTopWidth,taBot:ta.borderBottomWidth,fs:parseFloat(inp.fontSize),
          labels:[...document.querySelectorAll('#f label')].map(l=>{const c=l.childNodes[0].textContent.trim(),s=getComputedStyle(l);return c+(s.visibility==='visible'&&parseFloat(s.fontSize)>0?'':'(HIDDEN)')}),secH:Math.round(sec.height),imgTopOfForm:img.bottom<=ef.top+1&&img.top<ef.top-50}})()""")
        if w<=900:
            okenq=g['pos']=='absolute' and g['imgFits'] and g['efInside'] and g['loaded'] and g['fit']=='cover' and g['inpTop']=='0px' and g['inpBot']=='1px' and g['taTop']=='0px' and g['taBot']=='1px' and g['inpBg']=='rgba(0, 0, 0, 0)' and not g['imgTopOfForm']
        else:
            okenq=g['pos']!='absolute' and g['sideBySide'] and g['loaded'] and g['inpTop']=='1px' and g['taTop']=='1px'
        okenq&=(g['fs']>=16 or w>900) and g['labels']==['Name','Phone Number','Email','Message (optional)']
        # accordion quick
        def act(i): pg.locator('.occ').nth(i).tap() if touch else pg.locator('.occ').nth(i).click()
        pg.locator('#occ').scroll_into_view_if_needed(); pg.mouse.move(2,2)
        st=lambda:pg.evaluate("[...document.querySelectorAll('.occ')].map(c=>c.classList.contains('open'))")
        if touch:
            act(2); pg.wait_for_timeout(300); a1=st()==[False,False,True,False]; act(2); pg.wait_for_timeout(300); a2=st()==[False]*4; act(1); pg.wait_for_timeout(300); a3=st()==[False,True,False,False]
        else:   # mouse: hover opens, click is a no-op, hover another switches
            pg.locator('.occ').nth(2).hover(); pg.wait_for_timeout(300); a1=st()==[False,False,True,False]; act(2); pg.wait_for_timeout(300); a2=st()==[False,False,True,False]; pg.locator('.occ').nth(1).hover(); pg.wait_for_timeout(300); a3=st()==[False,True,False,False]
        okacc=a1 and a2 and a3
        # header Contact Us navigates to #enquiry
        pg.evaluate('scrollTo(0,0)'); pg.locator('header .r .btn').tap() if touch else pg.locator('header .r .btn').click(); pg.wait_for_timeout(700)
        okcontact=pg.evaluate('location.hash')=='#enquiry' and pg.evaluate("document.querySelector('#enquiry').getBoundingClientRect().top<400")
        # broken images
        broken=pg.evaluate("[...document.images].filter(i=>i.complete&&i.naturalWidth===0&&i.src).map(i=>i.src.split('/').slice(-2).join('/'))")
        # anchors
        anch=pg.evaluate("[...document.querySelectorAll('a[href^=\"#\"]')].map(a=>a.getAttribute('href')).filter(h=>h.length>1&&!document.querySelector(h))")
        r=dict(w=w,ov=ov,wide=wide,btn=okbtn,hrefs=okhref,enq=okenq,acc=okacc,contact=okcontact,errs=errs,bad=bad,broken=broken,anch=anch,secH=g['secH'])
        rows.append(r)
        for k,v in [('overflow',ov<=0 and not wide),('buttons',okbtn),('hrefs',okhref),('enquiry',okenq),('accordion',okacc),('contact nav',okcontact),('console',not errs),('http4xx',not bad),('broken imgs',not broken),('anchors',not anch)]:
            chk(w,k,v,str({'overflow':(ov,wide),'buttons':(hdr,call,wa,sizes),'hrefs':hrefs,'enquiry':g,'accordion':(a1,a2,a3),'console':errs,'http4xx':bad,'broken imgs':broken,'anchors':anch}.get(k,'')))
        ctx.close()
    b.close()
print(f"{'w':>5} {'overflow':>8} {'btns':>5} {'links':>5} {'enq':>5} {'accord':>6} {'contact':>7} {'errs':>4} {'4xx':>3} {'broken':>6}")
for r in rows: print(f"{r['w']:>5} {r['ov']:>8} {str(r['btn']):>5} {str(r['hrefs']):>5} {str(r['enq']):>5} {str(r['acc']):>6} {str(r['contact']):>7} {len(r['errs']):>4} {len(r['bad']):>3} {len(r['broken']):>6}")
print('\nFAILS:',fails if fails else 'none')
