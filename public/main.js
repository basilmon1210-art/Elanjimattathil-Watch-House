/* hero: images load on demand (current + next), first slide gets priority */
put('slides',H.map((s,k)=>`<div class="sl" style="--pos:${s.pos}" role="group" aria-roledescription="slide" aria-label="${k+1} of ${H.length}"><span class="ph" data-l="Hero image ${k+1}"><img data-src="${s.img}" alt="${s.alt}" decoding="async" onerror="this.remove()"></span><div class="cap"><h2>${s.title}</h2><p>${s.text}</p><a class="btn" href="${s.href}">Explore Collection</a></div></div>`).join(''));
const hero=$('#hero'),S=$$('.sl'),dots=$('#dots');let i=0,x0=null;
hero.style.setProperty('--ms',SITE.slideMs+'ms');
dots.innerHTML=S.map((_,k)=>`<button aria-label="Go to slide ${k+1}"><i></i></button>`).join('');const D=$$('button',dots);
const ldr=(k,p)=>{const m=$('img',S[k%S.length]);if(m&&m.dataset.src&&!m.src){if(p)m.fetchPriority='high';m.src=m.dataset.src}};
/* No timers: the active bar's CSS animation is the clock. When it ends, advance. Hover/focus pause it in CSS. */
const go=n=>{i=(n+S.length)%S.length;S.forEach((s,k)=>{s.classList.toggle('on',k==i);s.inert=k!=i});
 D.forEach((d,k)=>{d.classList.toggle('done',k<i);d.classList.toggle('act',k==i);k==i?d.setAttribute('aria-current','true'):d.removeAttribute('aria-current')});
 const f=$('i',D[i]);f.style.animation='none';void f.offsetWidth;f.style.animation='';ldr(i,i==0);ldr(i+1)};
dots.addEventListener('animationend',e=>{if(e.target===$('i',D[i]))go(i+1)});
$('.p').onclick=()=>go(i-1);$('.n').onclick=()=>go(i+1);D.forEach((d,k)=>d.onclick=()=>go(k));
hero.onkeydown=e=>{if(e.key==='ArrowLeft')go(i-1);if(e.key==='ArrowRight')go(i+1)};
hero.onpointerdown=e=>x0=e.clientX;hero.onpointerup=e=>{if(x0!=null&&Math.abs(e.clientX-x0)>50)go(i+(e.clientX<x0?1:-1));x0=null};
go(0);
/* resync after tab switch / back-forward cache so progress and slide can never drift */
document.addEventListener('visibilitychange',()=>{if(!document.hidden)go(i)});addEventListener('pageshow',e=>{if(e.persisted)go(i)});
/* warm remaining slides after load so crossfades never wait on the network */
addEventListener('load',()=>S.forEach((_,k)=>setTimeout(()=>ldr(k),500*k)));

/* sections */
/* brand marquee: one row; each row is its list repeated, then duplicated for a seamless -50% loop */
put('brand-grid',[SITE.brands].map((r,n)=>{if(!r.length)return'';const half=Array(Math.ceil(24/r.length)).fill(r).flat().map(b=>`<span class="bi"><img src="${b.img}" alt="${b.name}" onerror="this.remove()"><b>${b.name}</b></span>`).join('');return`<div class="mq${n?' rev':''}"><div class="mt">${half}<span class="g" aria-hidden="true">${half}</span></div></div>`}).join(''));
put('cat-grid',SITE.categories.map(c=>`<a class="cat" id="c-${c.id}" href="${c.href}">${pic(c.img,c.title)}<h3>${c.title}</h3><p>${c.desc}</p></a>`).join(''));
put('feat',SITE.featured.map(f=>`<article>${pic(f.img,f.brand+' watch','pr')}<div>${pic(f.logo,f.brand,'lg')}<a class="btn" href="${f.href}">Explore Collection</a></div></article>`).join(''));
$$('.ar2').forEach(b=>b.onclick=()=>$('#feat').scrollBy({left:b.dataset.d*320,behavior:RM?'auto':'smooth'}));
put('occ',SITE.occasions.map(o=>`<a class="occ" href="${o.href}"><img class="occ-img" src="${o.img}" alt="${o.title}" loading="lazy" decoding="async"><h3>${o.title}</h3><div><p>${o.desc}</p><span>Explore</span></div></a>`).join(''));
/* touch: first tap expands, second tap follows the link */
$$('.occ').forEach(c=>c.addEventListener('click',e=>{if(!matchMedia('(hover:none),(max-width:760px)').matches||c.classList.contains('open'))return;e.preventDefault();$$('.occ.open').forEach(o=>o.classList.remove('open'));c.classList.add('open')}));
put('svc',SITE.services.map((s,k)=>`<div class="sv" id="s-${k+1}"><span class="num">${String(k+1).padStart(2,'0')}</span><h3>${s.title}</h3><p>${s.desc}</p></div>`).join(''));
put('hl',SITE.highlights.map(h=>`<li><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 9.5l4 4 8-9"/></svg>${h}</li>`).join(''));
put('store-img',pic(SITE.store,'Elanjimattathil Watch House store, Piravom'));put('enq-img',pic(SITE.enquiry,'Enquire at Elanjimattathil Watch House'));
$('#map').src=`https://www.google.com/maps?q=${dest}&output=embed`;$('#dir').href=`https://www.google.com/maps/dir/?api=1&destination=${dest}`;

/* contact buttons */
const off=(el,h)=>h?el.href=h:(el.setAttribute('aria-disabled','true'),el.removeAttribute('href'),el.title='Add contact details in site.config.js');
off($('#call'),B.phone&&'tel:'+B.phone.replace(/[^\d+]/g,''));
off($('#wa'),B.whatsapp&&`https://wa.me/${B.whatsapp.replace(/\D/g,'')}?text=${encodeURIComponent(B.waMessage)}`);

/* enquiry form */
const f=$('#f'),msg=$('#msg'),btn=$('#send'),t0=Date.now();
const rules={name:v=>v.trim().length>=2||'Enter your full name.',phone:v=>/^[+()\d\s-]{7,18}$/.test(v)&&v.replace(/\D/g,'').length>=7||'Enter a valid phone number.',email:v=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)||'Enter a valid email address.'};
f.onsubmit=async e=>{e.preventDefault();msg.className='';msg.textContent='';let ok=true;
 for(const k in rules){const el=f.elements[k],r=rules[k](el.value);el.setAttribute('aria-invalid',r!==true);el.nextElementSibling.textContent=r===true?'':r;if(r!==true&&ok){el.focus();ok=false}}
 if(!ok)return;btn.disabled=true;btn.textContent='Sending…';
 try{const r=await fetch('/api/enquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:f.elements.name.value,phone:f.phone.value,email:f.email.value,message:f.elements.message.value,website:f.website.value,t:t0})});
  const j=await r.json().catch(()=>({}));if(!r.ok||!j.ok)throw new Error(j.error);
  f.reset();msg.className='ok';msg.textContent='Thank you. Your enquiry has been sent and we will contact you soon.'}
 catch(x){msg.className='err';msg.textContent=(x.message||'We could not send your enquiry.')+' Please try again or use Call us or WhatsApp.'}
 btn.disabled=false;btn.textContent='Send enquiry'};

/* occasion cards: one expanded card, full image, rest collapsed in black */
const occasionCards=$$('.occ');
if(occasionCards.length)occasionCards[0].classList.add('open');
occasionCards.forEach(card=>card.addEventListener('click',e=>{
 e.preventDefault();
 const wasOpen=card.classList.contains('open');
 occasionCards.forEach(other=>other.classList.remove('open'));
 if(!wasOpen)card.classList.add('open');
}));
if(matchMedia('(hover:hover) and (min-width:761px)').matches){
 const cards=$$('.occ');
 if(cards.length)cards[0].classList.add('open');
 cards.forEach(card=>{
  card.addEventListener('mouseenter',()=>{cards.forEach(c=>c.classList.remove('open'));card.classList.add('open')});
 });
 $('.occs').addEventListener('mouseleave',()=>{cards.forEach(c=>c.classList.remove('open'))});
}
