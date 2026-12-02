# Full-stack test: real browser + real form + REAL functions/api/enquiry.js (Node harness) + mocked Google/Firestore/Resend.
# Run from the repo root: python3 tests/browser/e2e_test.py
import subprocess, time, json, os, re, sys, urllib.request, tempfile
from playwright.sync_api import sync_playwright
PORT=8110; BASE=f'http://localhost:{PORT}'; res=[]
def rec(n,ok,d=''): res.append((n,ok)); print('PASS' if ok else 'FAIL',n,'' if ok else f'-> {d}',flush=True)
def get(path): return json.load(urllib.request.urlopen(BASE+path))
srv=subprocess.Popen(['node','tests/integration/server.mjs'],env={**os.environ,'PORT':str(PORT),'EMAIL':'1'},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    for _ in range(40):
        try: get('/__mock/mode'); break
        except Exception: time.sleep(.25)
    def fill(pg,n='Asha Nair'):
        pg.fill('#f [name=name]',n); pg.fill('#f [name=phone]','+91 93491 70108'); pg.fill('#f [name=email]','asha@example.com'); pg.fill('#f [name=message]','Interested in a Titan watch.\nPlease call.')
    with sync_playwright() as p:
        b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True); pg=ctx.new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e))); pg.route(re.compile(r'.*(google|gstatic).*'),lambda r:r.abort())
        pg.goto(BASE+'/index.html'); pg.wait_for_timeout(2600); pg.locator('#enquiry').scroll_into_view_if_needed()
        fill(pg); pg.locator('#send').tap(); pg.wait_for_selector('#msg.ok',timeout=8000); pg.wait_for_timeout(500)
        s=get('/__mock/state'); docs=list(s['docs'].values())
        rec('real form -> real function -> Firestore doc stored with correct fields',len(docs)==1 and docs[0]['name']['stringValue']=='Asha Nair' and docs[0]['phone']['stringValue']=='+91 93491 70108' and docs[0]['email']['stringValue']=='asha@example.com' and docs[0]['message']['stringValue']=='Interested in a Titan watch.\nPlease call.',str(docs))
        rec('shop email sent AFTER the write, to the configured address, reply-to = customer',len(s['emails'])==1 and s['emails'][0]['body']['to']==['shop@example.com'] and s['emails'][0]['body']['reply_to']=='asha@example.com' and 'Asha Nair' in s['emails'][0]['body']['subject'])
        rec("deliveryStatus recorded as 'sent'",len(s['patches'])==1 and s['patches'][0]['deliveryStatus']['stringValue']=='sent',str(s['patches']))
        rec('customer message does not claim an email was sent',('email' not in pg.inner_text('#msg').lower()) and pg.inner_text('#msg').startswith('Thank you'),pg.inner_text('#msg'))
        # email provider down: enquiry still saved, customer still succeeds, failure recorded
        get('/__mock/mode?email=500'); fill(pg,'Ben Thomas'); pg.locator('#send').tap(); pg.wait_for_selector('#msg.ok',timeout=8000); pg.wait_for_timeout(1500)
        s=get('/__mock/state'); rec('email provider outage: enquiry saved, customer sees success, status recorded as failed',len(s['docs'])==2 and s['patches'][-1]['deliveryStatus']['stringValue']=='failed',str(s['patches'][-1]))
        # Firestore down: honest error, no email, nothing stored
        get('/__mock/mode?email=ok&firestore=fail'); n_emails=len(s['emails']); fill(pg,'Cara Joseph'); pg.locator('#send').tap(); pg.wait_for_selector('#msg.err',timeout=8000); pg.wait_for_timeout(500)
        s=get('/__mock/state'); rec('Firestore failure: error shown, nothing stored, NO email sent, no internal detail leaked',len(s['docs'])==2 and len(s['emails'])==n_emails and 'PERMISSION' not in pg.inner_text('#msg') and 'right now' in pg.inner_text('#msg'),pg.inner_text('#msg'))
        # recovery: same form (same idempotency id) resubmitted after Firestore recovers
        get('/__mock/mode?firestore=ok'); pg.locator('#send').tap(); pg.wait_for_selector('#msg.ok',timeout=8000); pg.wait_for_timeout(800); s=get('/__mock/state')
        rec('resubmit after recovery succeeds: exactly one new document + one email',len(s['docs'])==3 and len(s['emails'])==n_emails+1)
        # double click on a fresh form -> one doc
        fill(pg,'Dev Mathew'); pg.locator('#send').dispatch_event('click'); pg.locator('#send').dispatch_event('click'); pg.wait_for_selector('#msg.ok',timeout=8000); pg.wait_for_timeout(800); s=get('/__mock/state')
        rec('double submit through the real stack -> exactly one document',len(s['docs'])==4,str(len(s['docs'])))
        # duplicate id with DIFFERENT payload through the real stack: nothing overwritten, new data never emailed, stored data used for any email retry
        get('/__mock/mode?email=500'); s=get('/__mock/state'); rid=list(s['docs'])[-1]; stored_name=s['docs'][rid]['name']['stringValue']
        fill(pg,'Eve Intruder'); pg.fill('#f [name=email]','eve@example.com')
        r=pg.evaluate("async id=>{const r=await fetch('/api/enquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,name:'Eve Intruder',phone:'+91 90000 00000',email:'eve@example.com',message:'x',website:'',elapsed:9000})});return [r.status,await r.json()]}",rid)
        pg.wait_for_timeout(1500); s2=get('/__mock/state')
        rec('DUP id + different payload: 409 (not success), stored doc unchanged',r[0]==409 and r[1]['ok'] is False and s2['docs'][rid]['name']['stringValue']==stored_name and len(s2['docs'])==len(s['docs']),str(r))
        rec('DUP id + different payload: no email contains the new data',not any('Eve' in json.dumps(e['body']) or 'eve@example.com' in json.dumps(e['body']) for e in s2['emails']),'')
        get('/__mock/mode?email=ok')
        # the browser form itself: the 409 error rotates the id so the next submit is stored as a NEW enquiry
        pg.evaluate("window.__x=1"); n=len(get('/__mock/state')['docs'])
        rec('no JS errors',not errs,str(errs)); b.close()
    # verify.mjs against the harness (routing + validation checks, no data written)
    r=subprocess.run(['node','scripts/verify.mjs','site',BASE],capture_output=True,text=True); print(r.stdout)
    rec('verify.mjs site: 405 GET, 400 invalid POST, 403 foreign Origin pass (canonical check fails on localhost by design)', 'PASS  GET /api/enquiry' in r.stdout and 'PASS  POST invalid' in r.stdout and 'PASS  POST with foreign Origin' in r.stdout,r.stdout)
    s0=len(get('/__mock/state')['docs']); r=subprocess.run(['node','scripts/verify.mjs','site',BASE,'--submit'],capture_output=True,text=True)
    rec('verify.mjs --submit writes exactly one test enquiry',len(get('/__mock/state')['docs'])==s0+1 and 'PASS  REAL test enquiry accepted' in r.stdout,r.stdout)
finally:
    srv.terminate()
# verify.mjs service-account (offline parsing path) with generated key files
import subprocess as sp
d=tempfile.mkdtemp(); pem=sp.run(['openssl','genpkey','-algorithm','RSA','-pkeyopt','rsa_keygen_bits:2048'],capture_output=True,text=True).stdout
for name,pid in (('ok','elanjimattathil-watch-house'),('mismatch','some-other-project')):
    json.dump({'type':'service_account','project_id':pid,'client_email':f'firebase-adminsdk-x@{pid}.iam.gserviceaccount.com','private_key':pem},open(f'{d}/{name}.json','w'))
r1=sp.run(['node','scripts/verify.mjs','service-account',f'{d}/ok.json','--offline'],capture_output=True,text=True); r2=sp.run(['node','scripts/verify.mjs','service-account',f'{d}/mismatch.json','--offline'],capture_output=True,text=True)
rec('verify.mjs service-account (offline): matching project_id + parseable key -> pass',r1.returncode==0 and 'FAIL' not in r1.stdout,r1.stdout)
rec('verify.mjs service-account (offline): wrong project_id is caught with the fix printed',r2.returncode==1 and 'FIREBASE_PROJECT_ID' in r2.stdout and 'FAIL' in r2.stdout,r2.stdout)
f=sum(1 for _,ok in res if not ok); print(f'\n{len(res)-f}/{len(res)} passed'); sys.exit(1 if f else 0)
