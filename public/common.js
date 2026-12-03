/* Shared by every page: helpers, header/drawer, footer, structured data. */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const {biz:B,hero:H}=SITE,RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc=s=>String(s).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const pic=(s,a,c='')=>`<span class="ph ${c}" data-l="${a}"><img src="${s}" alt="${a}" loading="lazy" decoding="async" onerror="this.remove()"></span>`;
const put=(id,h)=>$('#'+id).innerHTML=h;
const R=document.body.dataset.home?'':'index.html',TOP=R||'#top';
const dest=encodeURIComponent(B.mapsQuery),addr=`${B.street}, ${B.city}, ${B.region} – ${B.pin}, ${B.country}`;

/* header + drawer */
const NAV=[['Home',TOP],['Collections','collections.html'],['Brands',R+'#brands'],['Categories',R+'#categories'],['Our Services',R+'#services'],['About Us',R+'#about'],['Our Store',R+'#visit'],['Contact Us',R+'#contact']];
put('hdr',`<header><div class="w hd">
<nav class="l" aria-label="Primary"><button id="menu" class="mb" aria-expanded="false" aria-controls="drawer"><svg width="22" height="14" viewBox="0 0 22 14" aria-hidden="true"><path d="M0 1h22M0 7h22M0 13h22" stroke="currentColor"/></svg><span class="dsk">Menu</span></button><a class="dsk" href="collections.html">Collections</a></nav>
<a class="brand" href="${TOP}"><img src="${SITE.branding.logo}" width="40" height="40" alt="${B.name} logo"><span><b>${B.name}</b><small>Since ${B.since}</small></span></a>
<div class="r"><a class="btn sm fill" href="${R}#contact"><span class="dsk">Contact Us</span><span class="mob">Contact</span></a></div></div></header>
<div id="drawer" class="dw" inert><div class="ov" data-x></div><nav aria-label="Menu"><button class="cl" data-x aria-label="Close menu">&times;</button>${NAV.map(([a,h])=>`<a data-x href="${h}">${a}</a>`).join('')}</nav></div>`);
const dr=$('#drawer'),mb=$('#menu');
const tog=o=>{dr.classList.toggle('open',o);dr.inert=!o;mb.setAttribute('aria-expanded',o);document.body.classList.toggle('lock',o)};
mb.onclick=()=>tog(!dr.classList.contains('open'));$$('[data-x]').forEach(e=>e.onclick=()=>tog(false));
addEventListener('keydown',e=>e.key==='Escape'&&tog(false));

/* footer */
const L=NAV.slice(0,1).concat(NAV.slice(1,2),[['Brands',R+'#brands'],['Categories',R+'#categories'],['Our Services',R+'#services'],['About Us',R+'#about'],['Store Location',R+'#visit'],['Contact Us',R+'#contact']]);
const soc=Object.entries(B.social).filter(([,u])=>u).concat((B.footerContact&&B.whatsapp)?[['WhatsApp',`https://wa.me/${B.whatsapp.replace(/\D/g,'')}`]]:[]);
put('foot',`<div class="w"><div class="fg"><div><img src="${SITE.branding.logo}" width="40" height="40" alt="" style="filter:invert(1)"><h3 style="margin-top:14px">${B.name}</h3><p>${B.tag}<br>Since ${B.since}</p></div>
<div><h3>Quick links</h3>${L.map(([a,h])=>`<a href="${h}">${a}</a>`).join('')}</div>
<div><h3>Our services</h3>${SITE.services.map((s,k)=>`<a href="${R}#s-${k+1}">${s.title}</a>`).join('')}</div>
<div><h3>Visit or call</h3><p>${addr}</p><p>${(B.footerContact&&B.phone)?`<a href="tel:${B.phone.replace(/[^\d+]/g,'')}">${B.phone}</a>`:'Phone: to be added'}</p><p>${B.email?`<a href="mailto:${B.email}">${B.email}</a>`:'Email: to be added'}</p><p>${B.hours||'Opening hours: to be added'}</p></div>
<div><h3>Follow us</h3>${soc.map(([n,u])=>`<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join('')||'<p>Social links to be added</p>'}</div></div>
<div class="fb"><span>© ${new Date().getFullYear()} ${B.name}. All rights reserved.</span><span><a href="legal.html#privacy">Privacy Policy</a><a href="legal.html#terms">Terms and Conditions</a></span></div></div>`);

/* structured data from the same config (empty fields omitted) */
const ld={'@context':'https://schema.org','@type':['Store','LocalBusiness'],name:B.name,alternateName:B.alt,slogan:B.tag,foundingDate:String(B.since),url:B.url||location.origin,
 description:`${B.name} is a watch and clock showroom in ${B.city}, ${B.region}, offering watch sales, clock sales, servicing, repairs, battery replacement and accessories since ${B.since}.`,
 address:{'@type':'PostalAddress',streetAddress:B.street,addressLocality:B.city,addressRegion:B.regionSeo||B.region,postalCode:B.pin,addressCountry:'IN'},areaServed:B.city,
 makesOffer:SITE.services.map(s=>({'@type':'Offer',itemOffered:{'@type':'Service',name:s.title}}))};
if(B.phone)ld.telephone=B.phone;if(B.email)ld.email=B.email;if(B.hours)ld.openingHours=B.hours;if(B.lat&&B.lng)ld.geo={'@type':'GeoCoordinates',latitude:B.lat,longitude:B.lng};
const sa=[...Object.values(B.social).filter(Boolean),...(B.sameAs||[])];if(sa.length)ld.sameAs=sa;ld.image=new URL(SITE.store,B.url||location.origin).href;
document.head.insertAdjacentHTML('beforeend',`<script type="application/ld+json">${JSON.stringify(ld)}<\/script>`);

/* reveal */
if('IntersectionObserver'in window){const io=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting&&(e.target.classList.add('in'),io.unobserve(e.target))),{threshold:.15});$$('.rv').forEach(e=>io.observe(e))}else $$('.rv').forEach(e=>e.classList.add('in'));
