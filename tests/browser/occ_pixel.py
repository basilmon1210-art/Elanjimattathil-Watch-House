import re, io
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops
def shot(b,port,w,mode):
    touch=w<1024
    ctx=b.new_context(viewport={'width':w,'height':900},has_touch=touch,is_mobile=w<=430,reduced_motion='reduce'); pg=ctx.new_page()
    pg.route(re.compile(r'.*(google|gstatic).*'),lambda r:r.abort()); pg.goto(f'http://localhost:{port}/index.html'); pg.wait_for_timeout(500)
    h=pg.evaluate('document.documentElement.scrollHeight')
    for y in range(0,h,500): pg.evaluate(f'scrollTo(0,{y})'); pg.wait_for_timeout(40)
    pg.locator('#occ').scroll_into_view_if_needed(); pg.wait_for_timeout(300)
    if mode.startswith('force'):
        k=int(mode[-1]); pg.evaluate(f"document.querySelectorAll('.occ').forEach((c,i)=>c.classList.toggle('open',i=={k}))")
    elif mode=='none': pg.evaluate("document.querySelectorAll('.occ').forEach(c=>c.classList.remove('open'))")
    elif mode=='hover2': pg.locator('.occ').nth(2).hover()
    pg.wait_for_timeout(500)
    png=pg.locator('#occasions').first.screenshot(animations='disabled'); ctx.close()
    return Image.open(io.BytesIO(png)).convert('RGB')
with sync_playwright() as p:
    b=p.chromium.launch(); bad=0; n=0
    import sys
    for w in [int(x) for x in sys.argv[1:]]:
        modes=('initial','none','force0','force1','force2','force3') if w<=430 else (('initial','none') if w<1024 else ('initial','none','force0','force1','force2','force3','hover2'))
        for mode in modes:   # touch tablets: forced-open states are skipped (the original never widened the open card on touch = the fixed bug)
            # NEW touch devices start collapsed on purpose: compare new 'initial' with the original's all-collapsed state
            a=shot(b,8101,w,'none' if (mode=='initial' and w<1024) else mode); c=shot(b,8102,w,mode); n+=1
            same=a.size==c.size and ImageChops.difference(a,c).convert('L').point(lambda v:255 if v>8 else 0).getbbox() is None
            # tablets in touch mode: original never expands (the bug) -> only compare when the original renders open state, i.e. forced/none or hover widths
            if not same:
                bad+=1; print('DIFF',w,mode,a.size,c.size,ImageChops.difference(a,c).getbbox() if a.size==c.size else '')
    print(f'{n} comparisons, {bad} differ'); b.close()
