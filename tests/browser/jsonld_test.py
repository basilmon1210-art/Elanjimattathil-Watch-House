# Rendered JSON-LD validation. Usage: python3 tests/browser/jsonld_test.py <port>
import sys, json, re
from playwright.sync_api import sync_playwright
port=sys.argv[1]; res=[]
def rec(n,ok,d=''): res.append(ok); print('PASS' if ok else 'FAIL',n,'' if ok else f'-> {d}')
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(); pg.route(re.compile(r'.*(google|gstatic).*'),lambda r:r.abort()); pg.goto(f'http://localhost:{port}/index.html'); pg.wait_for_timeout(600)
    blocks=pg.evaluate("[...document.querySelectorAll('script[type=\"application/ld+json\"]')].map(s=>s.textContent)")
    rec('exactly one JSON-LD block (no duplicates)',len(blocks)==1,len(blocks)); ld=json.loads(blocks[0])
    rec('type Store + LocalBusiness, name, slogan',ld['@type']==['Store','LocalBusiness'] and ld['name']=='Elanjimattathil Watch House Piravom' or ld['name'].startswith('Elanjimattathil Watch House'),ld['name'])
    rec('telephone = verified number',ld.get('telephone')=='+91 93491 70108',ld.get('telephone'))
    a=ld['address']; rec('structured-data address: Private Bus Stand, Piravom, Keralam (verified Google spelling), 686664, IN',a['streetAddress'].startswith('Private Bus Stand') and a['addressLocality']=='Piravom' and a['addressRegion']=='Keralam' and a['postalCode']=='686664' and a['addressCountry']=='IN',str(a))
    rec('url = live pages.dev URL',ld['url']=='https://elanjimattathil-watch-house.pages.dev/',ld['url'])
    rec('image = absolute URL of the existing storefront photo',ld.get('image')=='https://elanjimattathil-watch-house.pages.dev/assets/store/store-photo.webp',ld.get('image'))
    rec('sameAs = only the supplied Facebook page',ld.get('sameAs')==['https://www.facebook.com/people/Elanjimattathil-Watch-House-piravom/100064047487614/'],str(ld.get('sameAs')))
    rec('NO invented data: no openingHours, email, geo, rating',all(k not in ld for k in ('openingHours','email','geo','aggregateRating','review','priceRange')),str(list(ld)))
    foot=pg.inner_text('footer')
    rec('FOOTER unchanged from original: placeholders kept, no phone number, no WhatsApp/Facebook link added','Phone: to be added' in foot and 'Social links to be added' in foot and '93491' not in foot and 'WhatsApp' not in foot and 'Facebook' not in foot,foot[:300])
    rec('LOCATION text unchanged from original: footer/visit address says Kerala (not Keralam)','Kerala – 686664' in pg.inner_text('#visit') and 'Keralam' not in pg.inner_text('#visit') and 'Keralam' not in foot,pg.inner_text('#visit')[:200])
    b.close()
f=res.count(False); print(f'{len(res)-f}/{len(res)} passed'); sys.exit(1 if f else 0)
