import sys, os, json
from playwright.sync_api import sync_playwright
root, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
W=[320,360,375,390,414,430,768,820,1024,1280,1440]
SEC={'header':'header','hero':'#hero','brands':'#brands','categories':'#categories','services':'#services','featured':'#featured','occasions':'#occasions','heritage':'#heritage','visit':'#visit','about':'#about','enquiry':'#enquiry','footer':'footer'}
port=sys.argv[3]
with sync_playwright() as p:
    b=p.chromium.launch()
    for w in W:
        ctx=b.new_context(viewport={'width':w,'height':900},reduced_motion='reduce',has_touch=w<1024,is_mobile=w<=430)
        pg=ctx.new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.route('**/*',lambda r: r.abort() if ('google' in r.request.url) else r.continue_())
        pg.goto(f'http://localhost:{port}/index.html'); pg.wait_for_timeout(600)
        h=pg.evaluate('document.documentElement.scrollHeight')
        for y in range(0,h,500): pg.evaluate(f'scrollTo(0,{y})'); pg.wait_for_timeout(60)
        pg.evaluate('scrollTo(0,0)'); pg.wait_for_timeout(400)
        for k,s in SEC.items():
            pg.locator(s).first.screenshot(path=f'{out}/{w}_{k}.png',animations='disabled')
        print(w,'overflow',pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth'),'errs',errs)
        ctx.close()
    b.close()
