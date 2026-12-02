import sys, json, re, time
from playwright.sync_api import sync_playwright
port=sys.argv[1]; res=[]
def rec(vp,n,ok,d=''): res.append((vp,n,'PASS' if ok else 'FAIL',d))
def fill(pg,name='Asha Nair',phone='+91 93491 70108',email='asha@example.com',msg='Hello\nthere'):
    pg.fill('#f [name=name]',name); pg.fill('#f [name=phone]',phone); pg.fill('#f [name=email]',email); pg.fill('#f [name=message]',msg)
with sync_playwright() as p:
    b=p.chromium.launch()
    for vp,size,touch,mob in [('phone390',{'width':390,'height':844},True,True),('tablet820',{'width':820,'height':1180},True,False),('desktop1280',{'width':1280,'height':800},False,False)]:
        ctx=b.new_context(viewport=size,has_touch=touch,is_mobile=mob); pg=ctx.new_page()
        pg.route('**/*google*/**',lambda r:r.abort()); pg.route(re.compile(r'.*(google|gstatic).*'),lambda r:r.abort())
        reqs=[]; mode={'m':'ok','delay':0}
        def api(route):
            rq=route.request; body=rq.post_data_json; reqs.append(body)
            if mode['delay']: pg.wait_for_timeout(int(mode['delay']*1000))
            m=mode['m']
            if m=='ok': route.fulfill(status=200,content_type='application/json',body=json.dumps({'ok':True,'id':body['id']}))
            elif m=='502': route.fulfill(status=502,content_type='application/json',body=json.dumps({'ok':False,'error':'We could not save your enquiry right now.'}))
            elif m=='400': route.fulfill(status=400,content_type='application/json',body=json.dumps({'ok':False,'error':'Please check your details.'}))
            elif m=='500html': route.fulfill(status=500,content_type='text/html',body='<h1>boom</h1>')
            elif m=='404html': route.fulfill(status=404,content_type='text/html',body='<h1>Not found</h1>')
            elif m=='200html': route.fulfill(status=200,content_type='text/html',body='<html>static fallthrough</html>')
            elif m=='200notok': route.fulfill(status=200,content_type='application/json',body=json.dumps({'ok':False,'error':'nope'}))
            elif m=='500ok': route.fulfill(status=500,content_type='application/json',body=json.dumps({'ok':True}))
            elif m=='abort': route.abort('failed')
            elif m=='409': route.fulfill(status=409,content_type='application/json',body=json.dumps({'ok':False,'error':'An enquiry with this reference was already received, so these changes were not saved.'}))
        pg.route('**/api/enquiry',api)
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(f'http://localhost:{port}/index.html'); pg.wait_for_timeout(2600)  # > 2.5s like a human
        pg.locator('#enquiry').scroll_into_view_if_needed()
        tap=(lambda sel:pg.locator(sel).tap()) if touch else (lambda sel:pg.locator(sel).click())
        # 1 empty
        tap('#send'); pg.wait_for_timeout(150)
        ems=pg.evaluate("[...document.querySelectorAll('#f em')].map(e=>e.textContent)")
        rec(vp,'empty submit: 3 field errors shown, 0 requests, focus on Name',len(reqs)==0 and all(ems[:3]) and pg.evaluate("document.activeElement.name")=='name',str(ems))
        rec(vp,'aria-invalid set on bad fields',pg.evaluate("[...document.querySelectorAll('#f input[aria-invalid=true]')].length")==3)
        # 2 invalid email / phone
        fill(pg,email='nope'); tap('#send'); pg.wait_for_timeout(150)
        rec(vp,'invalid email rejected client-side',len(reqs)==0 and 'valid email' in pg.inner_text('#f em >> nth=2'))
        fill(pg,phone='abc'); tap('#send'); pg.wait_for_timeout(150)
        rec(vp,'invalid phone rejected client-side',len(reqs)==0 and 'valid phone' in pg.inner_text('#f em >> nth=1'))
        fill(pg,phone='1234567890123456'); tap('#send'); pg.wait_for_timeout(150)
        rec(vp,'phone with >15 digits rejected client-side',len(reqs)==0)
        pg.fill('#f [name=name]','A'); tap('#send'); pg.wait_for_timeout(100)
        rec(vp,'1-char name rejected',len(reqs)==0)
        pg.fill('#f [name=name]','Asha'); pg.wait_for_timeout(50)
        rec(vp,'typing clears that field error',pg.inner_text('#f em >> nth=0')=='' )
        # 3 success + payload
        fill(pg); mode['m']='ok'; tap('#send'); pg.wait_for_selector('#msg.ok',timeout=3000)
        r=reqs[-1]
        rec(vp,'valid submit -> 1 request with expected payload',len(reqs)==1 and set(r)=={'id','name','phone','email','message','website','elapsed'} and re.fullmatch(r'[0-9a-f]{32}',r['id']) and r['name']=='Asha Nair' and r['message']=='Hello\nthere' and r['website']=='' and r['elapsed']>=2000,json.dumps(r))
        rec(vp,'success message shown + form reset + button restored',pg.inner_text('#msg').startswith('Thank you') and pg.input_value('#f [name=name]')=='' and pg.inner_text('#send')=='Send enquiry' and not pg.is_disabled('#send'))
        first_id=r['id']
        # 4 duplicate prevention (slow backend, double click + Enter)
        reqs.clear(); fill(pg); mode['delay']=1.2
        pg.locator('#send').dispatch_event('click'); 
        pg.locator('#f [name=name]').press('Enter'); pg.locator('#send').dispatch_event('click')
        pg.wait_for_timeout(300); dis=pg.is_disabled('#send'); lab=pg.inner_text('#send')
        pg.wait_for_selector('#msg.ok',timeout=5000); mode['delay']=0
        rec(vp,'duplicate prevention: 3 rapid submits -> exactly 1 request; loading state shown',len(reqs)==1 and dis and lab=='Sending…',f'reqs={len(reqs)} disabled={dis} label={lab}')
        rec(vp,'new idempotency id after success',reqs[0]['id']!=first_id)
        # 5 failure modes -> error msg, button recovers, form keeps values, never success
        for m,expect in [('502','could not send your enquiry right now'),('400','check your details'),('500html','could not send'),('404html','could not send'),('200html','could not send'),('200notok','nope'),('500ok','could not send'),('abort','could not reach')]:
            reqs.clear(); fill(pg); mode['m']=m; tap('#send'); pg.wait_for_selector('#msg.err',timeout=4000)
            txt=pg.inner_text('#msg')
            ok=(expect in txt.lower()) and 'Call us or WhatsApp' in txt and not pg.is_disabled('#send') and pg.inner_text('#send')=='Send enquiry' and pg.input_value('#f [name=name]')=='Asha Nair' and 'Thank you' not in txt
            rec(vp,f'backend/network failure "{m}": error shown, no fake success, values kept, resubmittable',ok,txt)
        # 6 retry after failure reuses same id (idempotency) then succeeds
        reqs.clear(); mode['m']='502'; tap('#send'); pg.wait_for_selector('#msg.err'); id1=reqs[-1]['id']
        mode['m']='ok'; tap('#send'); pg.wait_for_selector('#msg.ok'); id2=reqs[-1]['id']
        rec(vp,'retry after failure resends SAME id, then succeeds',id1==id2 and len(reqs)==2)
        # 6b server says this id already exists with different details (409): honest error, and the NEXT submit must use a NEW id
        reqs.clear(); fill(pg); mode['m']='409'; tap('#send'); pg.wait_for_selector('#msg.err',timeout=4000); id409=reqs[-1]['id']; t409=pg.inner_text('#msg')
        rec(vp,'409 duplicate-with-different-details: error shown (not success), values kept',('already received' in t409) and 'Thank you' not in t409 and pg.input_value('#f [name=name]')=='Asha Nair',t409)
        mode['m']='ok'; tap('#send'); pg.wait_for_selector('#msg.ok',timeout=4000)
        rec(vp,'after a 409 the next submit uses a NEW id (so it is stored as a new enquiry)',reqs[-1]['id']!=id409 and re.fullmatch(r'[0-9a-f]{32}',reqs[-1]['id']) is not None)
        # 7 honeypot field not visible, overflow, errors
        rec(vp,'honeypot invisible to users',pg.evaluate("(()=>{const r=document.querySelector('.hp').getBoundingClientRect();return r.right<=0||r.left<0})()"))
        rec(vp,'no horizontal overflow after validation messages',pg.evaluate('document.documentElement.scrollWidth<=document.documentElement.clientWidth'))
        rec(vp,'no JS errors',not errs,str(errs)); ctx.close()
    b.close()
f=0
for vp,n,r,d in res:
    print(f'{r}  {vp:12s} {n}'+(f'   -> {d}' if r=='FAIL' else '')); f+=r=='FAIL'
print(f'\n{len(res)-f}/{len(res)} passed')
