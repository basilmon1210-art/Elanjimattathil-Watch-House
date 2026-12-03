# Structural UI-preservation check, immune to sub-pixel raster noise: for every element in each protected section compares tag, classes, text,
# rendered width/height and ALL computed CSS properties, original site vs new site.
# Usage: python3 tests/browser/dom_style_compare.py <orig_port> <new_port>
import sys, re, json
from playwright.sync_api import sync_playwright
po,pn=sys.argv[1],sys.argv[2]
W=[int(x) for x in sys.argv[3:]] or [320,390,430,768,820,1024,1280,1440]
import os
SEC={'hero':'#hero','brands':'#brands','categories':'#categories','services':'#services','featured':'#featured','heritage':'#heritage','visit':'#visit','about':'#about','footer':'footer','header':'header'}
if os.environ.get('INCLUDE_OCC'): SEC['occasions']='#occasions'
JS="""(sel)=>{const root=document.querySelector(sel);const out=[];[root,...root.querySelectorAll('*')].forEach((e,i)=>{if(e.closest('.mq'))return;const c=getComputedStyle(e),r=e.getBoundingClientRect();const L=[];for(const p of c)L.push(p+':'+c.getPropertyValue(p));L.sort();const s=L.join(';');out.push([e.tagName+'.'+(e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className)+'#'+e.id,(e.childNodes.length&&[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' '))||'',r.width.toFixed(2)+'x'+r.height.toFixed(2),s])});return out}"""
def grab(b,port,w):
    ctx=b.new_context(viewport={'width':w,'height':900},reduced_motion='reduce',has_touch=w<=430,is_mobile=w<=430); pg=ctx.new_page()
    pg.route(re.compile(r'.*(google|gstatic).*'),lambda r:r.abort()); pg.goto(f'http://localhost:{port}/index.html'); pg.wait_for_timeout(500)
    h=pg.evaluate('document.documentElement.scrollHeight')
    for y in range(0,h,500): pg.evaluate(f'scrollTo(0,{y})'); pg.wait_for_timeout(30)
    pg.evaluate("document.querySelectorAll('.rv').forEach(e=>e.classList.add('in'))"); pg.evaluate('scrollTo(0,0)'); pg.wait_for_timeout(500)   # same reveal state for both builds
    d={k:pg.evaluate(JS,v) for k,v in SEC.items()}; ctx.close(); return d
bad=0; rows={}
with sync_playwright() as p:
    b=p.chromium.launch()
    for w in W:
        A=grab(b,po,w); B=grab(b,pn,w)
        for k in SEC:
            a,c=A[k],B[k]
            if len(a)!=len(c): rows.setdefault(k,[]).append((w,f'element count {len(a)}!={len(c)}')); continue
            diffs=[i for i,(x,y) in enumerate(zip(a,c)) if x!=y]
            def props(x,y): X=dict(t.split(':',1) for t in x[3].split(';') if ':' in t); Y=dict(t.split(':',1) for t in y[3].split(';') if ':' in t); return [q for q in X if X[q]!=Y.get(q)][:6]+([] if x[0]==y[0] and x[1]==y[1] and x[2]==y[2] else ['KEY/TEXT/SIZE:'+x[0][:30]+'|'+x[2]+'->'+y[2]])
            if diffs: rows.setdefault(k,[]).append((w,diffs,[(a[i][0],a[i][1][:30],props(a[i],c[i])) for i in diffs[:3]]))
    b.close()
for k in SEC:
    if k=='header':
        bad_h=[r for r in rows.get(k,[]) if not isinstance(r[1],list) or any(not re.match(r'^(A\.btn|SPAN\.(dsk|mob))',x[0]) for x in r[2][:4]) or len(r[1])>3]
        print(('PASS' if not bad_h else 'FAIL'),'header     only the Contact Us button element differs (widths with a diff:',[r[0] for r in rows.get(k,[])],')'); bad+=bool(bad_h)
        if bad_h: print('   ',bad_h)
    else:
        ok=k not in rows; bad+=not ok; print(('PASS' if ok else 'FAIL'),f'{k:11s}','identical (tag/classes/text/size/ALL computed styles) at',W if ok else rows[k])
print('\nSTRUCTURAL UI SCOPE:','OK' if not bad else f'{bad} FAILURE(S)'); sys.exit(1 if bad else 0)
