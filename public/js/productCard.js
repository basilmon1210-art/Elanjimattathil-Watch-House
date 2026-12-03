/* Reusable product card. Product text is external data, so everything is escaped. Uses globals esc from common.js. */
const inr=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0});
export const productCard=(p,cats)=>{
 const label=[p.brand,p.name].filter(Boolean).join(' ');
 const img=p.imageUrl?`<span class="ph" data-l="${esc(label)}"><img src="${esc(p.imageUrl)}" alt="${esc(label)}" loading="lazy" decoding="async" onerror="this.remove()"></span>`:`<span class="ph" data-l="${esc(label)}"></span>`;
 const tags=p.categories.map(id=>(cats.find(c=>c.id===id)||{title:id}).title);
 return`<article class="pc${p.available?'':' off'}">${img}${p.brand?`<small>${esc(p.brand)}</small>`:''}<h3>${esc(p.name)}</h3>${p.description?`<p>${esc(p.description)}</p>`:''}
<div class="tags">${tags.map(t=>`<span>${esc(t)}</span>`).join('')}</div>${p.price!=null?`<div class="pp">${inr.format(p.price)}</div>`:''}${p.available?'':'<div class="na">Currently unavailable</div>'}</article>`};
