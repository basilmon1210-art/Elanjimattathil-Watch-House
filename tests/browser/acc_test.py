# Accordion tests. Usage: python3 acc_test.py <port>. Real transitions (motion NOT reduced).
import sys, re
from playwright.sync_api import sync_playwright
port=sys.argv[1]; G=set(sys.argv[2:]) or {'desktop','phones','tablets','a11y','hybrid','kbd'}; res=[]
def rec(cfg,name,ok,d=''):
    res.append((cfg,name,ok,d)); print(('PASS' if ok else 'FAIL'),f'{cfg:20s}',name,('' if ok else f'  -> {d}'),flush=True)
st=lambda pg:pg.evaluate("[...document.querySelectorAll('.occ')].map(c=>({o:c.classList.contains('open'),a:c.querySelector('.occ-t').getAttribute('aria-expanded'),w:Math.round(c.getBoundingClientRect().width)}))")
op=lambda s:[i for i,c in enumerate(s) if c['o']]
consistent=lambda s:all(c['o']==(c['a']=='true') for c in s)
equal=lambda s:len({c['w'] for c in s})==1
def mk(b,w,h,touch,mob):
    ctx=b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=mob); pg=ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route(re.compile(r'.*(google|gstatic).*'),lambda r:r.abort()); pg.goto(f'http://localhost:{port}/index.html'); pg.wait_for_timeout(500)
    pg.locator('#occ').scroll_into_view_if_needed(); pg.mouse.move(2,2); pg.wait_for_timeout(900)
    # count class mutations per card (detects double-trigger)
    pg.evaluate("window.__m=[0,0,0,0];[...document.querySelectorAll('.occ')].forEach((c,i)=>new MutationObserver(r=>r.forEach(x=>{if(x.attributeName==='class')window.__m[i]++})).observe(c,{attributes:true}))")
    return ctx,pg,errs
muts=lambda pg:pg.evaluate("window.__m.slice()")
reset=lambda pg:pg.evaluate("window.__m=[0,0,0,0]")
W=800
with sync_playwright() as p:
    b=p.chromium.launch()
    # ---------- DESKTOP: mouse only ----------
    for w,h in (((1024,768),(1280,800),(1440,900)) if 'desktop' in G else ()):
        cfg=f'desktop{w}-mouse'; ctx,pg,errs=mk(b,w,h,False,False); C=lambda i:pg.locator('.occ').nth(i)
        s=st(pg); rec(cfg,'INITIAL (hover-capable desktop): card 1 open',op(s)==[0])
        C(1).hover(); pg.wait_for_timeout(W); s=st(pg); rec(cfg,'DESKTOP HOVER OPENS (card 2)',op(s)==[1] and s[1]['w']>s[0]['w']+20 and consistent(s),str(op(s)))
        reset(pg); before=[c['w'] for c in s]
        C(1).click(); pg.wait_for_timeout(W); s=st(pg); rec(cfg,'DESKTOP CLICK DOES NOTHING (open card stays open, widths same, 0 class changes)',op(s)==[1] and [c['w'] for c in s]==before and muts(pg)==[0,0,0,0],f'{op(s)} {muts(pg)}')
        for i in (1,1,1): C(1).click()
        pg.wait_for_timeout(W); s=st(pg); rec(cfg,'repeated clicks still do nothing',op(s)==[1] and muts(pg)==[0,0,0,0],muts(pg))
        C(2).hover(); pg.wait_for_timeout(W); s=st(pg); rec(cfg,'hover another card switches',op(s)==[2],str(op(s)))
        C(2).click(); pg.wait_for_timeout(W); s=st(pg); rec(cfg,'click on newly hovered card: no change',op(s)==[2])
        pg.mouse.move(5,5); pg.wait_for_timeout(W); s=st(pg); rec(cfg,'DESKTOP MOUSE LEAVE COLLAPSES ALL',op(s)==[] and equal(s) and consistent(s),str(op(s)))
        # keyboard does not break hover model
        C(1).hover(); pg.wait_for_timeout(W); pg.mouse.move(5,5); pg.wait_for_timeout(W)
        C(3).locator('.occ-t').focus(); pg.keyboard.press('Enter'); pg.wait_for_timeout(W); s=st(pg); k1=op(s)==[3]
        pg.keyboard.press(' '); pg.wait_for_timeout(W); s=st(pg); k2=op(s)==[]
        C(0).hover(); pg.wait_for_timeout(W); s=st(pg); k3=op(s)==[0]
        pg.mouse.move(5,5); pg.wait_for_timeout(W); s=st(pg); k4=op(s)==[]
        rec(cfg,'KEYBOARD: Enter opens, Space closes; hover + leave still work afterwards',k1 and k2 and k3 and k4,f'{k1}{k2}{k3}{k4}')
        rec(cfg,'no horizontal overflow / JS errors',pg.evaluate('document.documentElement.scrollWidth<=document.documentElement.clientWidth') and not errs,str(errs)); ctx.close()
    # ---------- TOUCH: phones + tablets ----------
    for cfg,w,h,mob in [c for c in (('phone320',320,700,True),('phone390',390,844,True),('phone430',430,900,True),('tablet768',768,1024,False),('tablet820',820,1180,False),('tablet1024-touch',1024,768,False)) if ('phones' if c[0].startswith('phone') else 'tablets') in G]:
        ctx,pg,errs=mk(b,w,h,True,mob); T=lambda i:pg.locator('.occ').nth(i).tap()
        s=st(pg); rec(cfg,'INITIAL (touch device): ALL cards collapsed, tap-to-expand',op(s)==[] and equal(s) and consistent(s),str(op(s)))
        reset(pg); T(2); pg.wait_for_timeout(W); s=st(pg); rec(cfg,'TAP EXPANDS (card 3)',op(s)==[2] and s[2]['w']>max(c['w'] for i,c in enumerate(s) if i!=2)+20 and consistent(s),str(op(s)))
        rec(cfg,'single tap = exactly one class change (no double trigger)',muts(pg)==[0,0,1,0],muts(pg))
        reset(pg); T(1); pg.wait_for_timeout(W); s=st(pg); rec(cfg,'TAP SWITCHES (card 2 opens, card 3 closes)',op(s)==[1],str(op(s)))
        T(1); pg.wait_for_timeout(W); s=st(pg); rec(cfg,'TAP OPEN CARD COLLAPSES',op(s)==[] and equal(s),str(op(s)))
        T(1); pg.wait_for_timeout(W); s=st(pg); rec(cfg,'tap collapsed card re-expands',op(s)==[1])
        for i in (0,1,2,3,0,3,2,1,3): T(i)
        pg.wait_for_timeout(1000); s=st(pg); rec(cfg,'rapid 9 taps: only card 4 open, state consistent',op(s)==[3] and consistent(s),str(op(s)))
        for _ in range(10): T(0)
        pg.wait_for_timeout(W); s=st(pg); rec(cfg,'same card tapped 10x: consistent, <=1 open',len(op(s))<=1 and consistent(s),str(op(s)))
        rec(cfg,'no hash change / no overflow / no JS errors',pg.evaluate('location.hash')=='' and pg.evaluate('document.documentElement.scrollWidth<=document.documentElement.clientWidth') and not errs,str(errs))
        pg.evaluate("document.querySelectorAll('.occ').forEach(c=>{c.classList.remove('open');c.querySelector('.occ-t').setAttribute('aria-expanded','false')})")
        pg.locator('.occ').nth(1).locator('.occ-t').focus(); pg.keyboard.press('Enter'); pg.wait_for_timeout(300); k1=op(st(pg))==[1]; pg.keyboard.press(' '); pg.wait_for_timeout(300); k2=op(st(pg))==[]
        rec(cfg,'KEYBOARD Enter/Space toggle',k1 and k2); ctx.close()
    # ---------- ACCESSIBILITY / EXPLORE LINK ----------
    for cfg,w,h,touch,mob in ((('a11y-desktop1280',1280,800,False,False),('a11y-phone390',390,844,True,True)) if 'a11y' in G else ()):
        ctx,pg,errs=mk(b,w,h,touch,mob); B=lambda i:pg.locator('.occ').nth(i).locator('.occ-t'); A=lambda i:pg.locator('.occ').nth(i).locator('a')
        pg.mouse.move(5,5); pg.wait_for_timeout(W)
        info=pg.evaluate("[...document.querySelectorAll('.occ')].map(c=>{const a=c.querySelector('a'),b=c.querySelector('.occ-t');return {tab:a.tabIndex,hid:a.getAttribute('aria-hidden'),pe:getComputedStyle(a).pointerEvents,bt:b.tagName,nested:!!c.querySelector('button a,a button,a a,button button'),name:b.getAttribute('aria-labelledby')}})")
        first=0 if not touch else None
        rec(cfg,'EXPLORE: only an OPEN card exposes the link (tabindex 0, aria-hidden false, clickable); closed cards: tabindex -1 / hidden / not clickable',all((x['tab']==0 and x['hid']=='false' and x['pe']=='auto') if i==first else (x['tab']==-1 and x['hid']=='true' and x['pe']=='none') for i,x in enumerate(info)),str(info))
        if touch:   # touch devices start collapsed: open card 1 with the keyboard toggle so the link tests below apply
            B(0).focus(); pg.keyboard.press('Enter'); pg.wait_for_timeout(W)
        rec(cfg,'no nested interactive elements; toggle is a native <button>',all(x['bt']=='BUTTON' and not x['nested'] for x in info))
        snap=pg.locator('#occ').aria_snapshot()
        rec(cfg,'SCREEN READER tree: each card = heading + named expandable button; exactly one Explore link (open card only)',('heading "Everyday Wear"' in snap) and ('button "Everyday Wear" [expanded]' in snap) and ('button "Business & Formal"' in snap) and snap.count('link "Explore')==1 and 'link "Explore Everyday Wear"' in snap,snap[:500])
        pg.evaluate("document.querySelectorAll('.occ')[0].querySelector('.occ-t').focus()"); pg.keyboard.press('Tab'); pg.wait_for_timeout(100)
        rec(cfg,'KEYBOARD: Tab from open card button reaches its Explore link',pg.evaluate("document.activeElement.tagName")=='A' and pg.evaluate("document.activeElement.getAttribute('aria-label')")=='Explore Everyday Wear',pg.evaluate("document.activeElement.outerHTML.slice(0,80)"))
        rec(cfg,'FOCUS VISIBLE on Explore link (2px outline)',pg.evaluate("getComputedStyle(document.activeElement).outlineStyle+' '+getComputedStyle(document.activeElement).outlineWidth")=='solid 2px')
        pg.keyboard.press('Enter'); pg.wait_for_timeout(500); rec(cfg,'KEYBOARD: Enter on Explore navigates to #contact (and does not toggle the card)',pg.evaluate('location.hash')=='#contact' and op(st(pg))==[0],pg.evaluate('location.hash'))
        pg.evaluate("history.replaceState(null,'','/index.html');scrollTo(0,0)"); pg.locator('#occ').scroll_into_view_if_needed()
        pg.evaluate("document.querySelectorAll('.occ')[1].querySelector('.occ-t').focus()"); pg.keyboard.press('Tab'); pg.wait_for_timeout(100)
        rec(cfg,'closed card: Tab skips hidden Explore link and moves to the next card button',pg.evaluate("document.activeElement.classList.contains('occ-t')")and pg.evaluate("[...document.querySelectorAll('.occ-t')].indexOf(document.activeElement)")==2)
        pg.evaluate("document.querySelectorAll('.occ')[3].querySelector('.occ-t').focus()"); pg.keyboard.press('Shift+Tab'); pg.keyboard.press('Tab'); pg.wait_for_timeout(100)
        rec(cfg,'FOCUS VISIBLE on card toggle (outline drawn on the card via :has)',pg.evaluate("(()=>{const c=document.activeElement.closest('.occ'),s=getComputedStyle(c);return s.outlineStyle+' '+s.outlineWidth})()")=='solid 2px')
        # pointer path to Explore
        pg.evaluate("history.replaceState(null,'','/index.html');scrollTo(0,0)"); pg.locator('#occ').scroll_into_view_if_needed()
        if touch: A(0).tap()
        else: pg.locator('.occ').nth(0).hover(); A(0).click()
        pg.wait_for_timeout(500); rec(cfg,'POINTER: Explore link click/tap navigates to #contact'+('' if touch else ' (card then collapses only because the page scrolled and the mouse left the section)'),pg.evaluate('location.hash')=='#contact' and (op(st(pg))==[0] if touch else True),f"{pg.evaluate('location.hash')} {op(st(pg))}")
        ctx.close()
    # ---------- KEYBOARD vs STALE POINTER STATE ----------
    if 'kbd' in G:
        for cfg,w,h,touch,mob in (('kbd-desktop1280-mouse',1280,800,False,False),('kbd-hybrid1280-touch+mouse',1280,800,True,False),('kbd-phone390-touch',390,844,True,True)):
            ctx,pg,errs=mk(b,w,h,touch,mob); BT=lambda i:pg.locator('.occ').nth(i).locator('.occ-t')
            pg.evaluate("document.querySelectorAll('.occ').forEach(c=>c.classList.remove('open'))"); pg.mouse.move(5,5); pg.wait_for_timeout(W)
            fire=lambda i,typ,pt:pg.evaluate("([i,t,p])=>document.querySelectorAll('.occ')[i].dispatchEvent(new PointerEvent(t,{pointerType:p,bubbles:true,cancelable:true}))",[i,typ,pt])
            # 1) mouse pointerdown, then pointercancel (e.g. browser takes over for scroll/drag), then keyboard
            fire(1,'pointerdown','mouse'); fire(1,'pointercancel','mouse'); BT(1).focus(); pg.keyboard.press('Enter'); pg.wait_for_timeout(300); a=op(st(pg))==[1]; pg.keyboard.press(' '); pg.wait_for_timeout(300); b2=op(st(pg))==[]
            rec(cfg,'KEYBOARD after mouse pointerdown + pointercancel: Enter opens, Space closes',a and b2,f'{a}{b2}')
            # 2) stale mouse pointerdown with NO click/cancel (pointer released elsewhere), then keyboard
            fire(2,'pointerdown','mouse'); BT(2).focus(); pg.keyboard.press('Enter'); pg.wait_for_timeout(300); a=op(st(pg))==[2]; pg.keyboard.press('Enter'); pg.wait_for_timeout(300); b2=op(st(pg))==[]
            rec(cfg,'KEYBOARD after a stale mouse pointerdown (no click): Enter opens and closes',a and b2,f'{a}{b2}')
            # 3) browsers whose click event has no pointerType (old Safari): plain MouseEvent after stale mouse pointerdown
            clk=lambda i,sel:pg.evaluate("([i,sel])=>{const c=document.querySelectorAll('.occ')[i];(sel?c.querySelector(sel):c).dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))}",[i,sel])
            fire(0,'pointerdown','mouse'); clk(0,'.occ-t'); pg.wait_for_timeout(300); a=op(st(pg))==[0]
            rec(cfg,'legacy click (no pointerType) on the toggle button after a stale mouse pointerdown still toggles (keyboard/AT)',a,str(op(st(pg))))
            clk(0,'.occ-t'); pg.wait_for_timeout(300)
            fire(3,'pointerdown','mouse'); clk(3,None); pg.wait_for_timeout(300); a=op(st(pg))==[]
            rec(cfg,'legacy click on the card BODY after a mouse pointerdown is ignored (mouse click = no-op)',a,str(op(st(pg))))
            fire(3,'pointerdown','touch'); clk(3,None); pg.wait_for_timeout(300); a=op(st(pg))==[3]
            rec(cfg,'legacy click on the card body after a touch pointerdown toggles',a,str(op(st(pg))))
            clk(3,None); pg.wait_for_timeout(300)
            # 4) real input mixing, then keyboard must still work
            if not touch:
                pg.locator('.occ').nth(1).hover(); pg.locator('.occ').nth(1).click(); pg.mouse.move(5,5); pg.wait_for_timeout(W)
            else:
                pg.locator('.occ').nth(1).tap(); pg.locator('.occ').nth(2).tap(); pg.wait_for_timeout(W)
                if w>=1000: pg.locator('.occ').nth(0).hover(); pg.locator('.occ').nth(0).click(); pg.mouse.move(5,5); pg.wait_for_timeout(W)
            pg.evaluate("document.querySelectorAll('.occ').forEach(c=>c.classList.remove('open'))")
            BT(3).focus(); pg.keyboard.press('Enter'); pg.wait_for_timeout(300); a=op(st(pg))==[3]; pg.keyboard.press(' '); pg.wait_for_timeout(300); b2=op(st(pg))==[]
            rec(cfg,'KEYBOARD Enter and Space still work after real mouse/touch interactions',a and b2,f'{a}{b2}')
            # 5) Enter/Space repeated 6x must alternate
            seq=[]
            for k in range(6): pg.keyboard.press('Enter' if k%2==0 else ' '); pg.wait_for_timeout(250); seq.append(op(st(pg)))
            rec(cfg,'six alternating Enter/Space presses alternate open/closed',seq==[[3],[],[3],[],[3],[]],str(seq))
            rec(cfg,'no JS errors',not errs,str(errs)); ctx.close()
    # ---------- HYBRID: touchscreen laptop (mouse + touch in one page) ----------
    if 'hybrid' not in G: b.close(); print(f'\n{len(res)-sum(1 for r in res if not r[2])}/{len(res)} passed'); sys.exit(0)
    cfg='HYBRID-1280'; ctx,pg,errs=mk(b,1280,800,True,False); C=lambda i:pg.locator('.occ').nth(i)
    C(1).hover(); pg.wait_for_timeout(W); rec(cfg,'mouse hover opens',op(st(pg))==[1])
    reset(pg); C(1).click(); pg.wait_for_timeout(W); rec(cfg,'mouse click does nothing',op(st(pg))==[1] and muts(pg)==[0,0,0,0],muts(pg))
    pg.mouse.move(5,5); pg.wait_for_timeout(W); rec(cfg,'mouse leave collapses',op(st(pg))==[])
    reset(pg); C(2).tap(); pg.wait_for_timeout(W); rec(cfg,'touch tap expands (no hover needed)',op(st(pg))==[2] and muts(pg)==[0,0,1,0],f'{op(st(pg))} {muts(pg)}')
    C(0).tap(); pg.wait_for_timeout(W); rec(cfg,'touch tap switches',op(st(pg))==[0])
    C(0).tap(); pg.wait_for_timeout(W); rec(cfg,'touch tap collapses',op(st(pg))==[])
    C(3).tap(); pg.wait_for_timeout(W); C(1).hover(); pg.wait_for_timeout(W); rec(cfg,'mouse hover after touch-open switches to hovered card',op(st(pg))==[1])
    C(1).click(); pg.wait_for_timeout(W); rec(cfg,'mouse click still a no-op after touch use',op(st(pg))==[1])
    C(2).tap(); pg.wait_for_timeout(W); rec(cfg,'touch tap while mouse parked on another card still switches',op(st(pg))==[2])
    pg.mouse.move(5,5); pg.wait_for_timeout(W); rec(cfg,'mouse leave collapses a touch-opened card only if mouse had been inside',op(st(pg))==[] ,'(mouse was on card 2 after tap pointer sync) '+str(op(st(pg))))
    # pen (synthetic PointerEvents; Playwright cannot drive a real pen)
    pg.evaluate("""(()=>{const c=document.querySelectorAll('.occ')[3];const ev=(t,o)=>c.dispatchEvent(new PointerEvent(t,Object.assign({pointerType:'pen',bubbles:true},o)));ev('pointerenter',{bubbles:false});ev('pointerdown');ev('pointerup');c.dispatchEvent(new PointerEvent('click',{pointerType:'pen',bubbles:true}))})()""")
    pg.wait_for_timeout(W); s=st(pg); rec(cfg,'PEN (synthetic): enter ignored, tap toggles open',op(s)==[3],str(op(s)))
    pg.evaluate("document.querySelectorAll('.occ')[3].dispatchEvent(new PointerEvent('click',{pointerType:'pen',bubbles:true}))"); pg.wait_for_timeout(W); rec(cfg,'PEN (synthetic): tap on open card collapses',op(st(pg))==[])
    pg.evaluate("document.querySelectorAll('.occ')[1].dispatchEvent(new PointerEvent('click',{pointerType:'',bubbles:true}))"); pg.wait_for_timeout(W); rec(cfg,'assistive/keyboard-style click (pointerType "") toggles',op(st(pg))==[1])
    rec(cfg,'no JS errors',not errs,str(errs)); ctx.close(); b.close()
f=sum(1 for r in res if not r[2])
print(f'\n{len(res)-f}/{len(res)} passed')
