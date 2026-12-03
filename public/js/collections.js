import {productService,filterByCategory} from './productService.js';
import {productCard} from './productCard.js';
import {renderFilter,activeCategory} from './categoryFilter.js';
const cats=SITE.categories,grid=$('#pg'),chips=$('#chips'),cnt=$('#cnt');
let all=null,failed=false;
const empty=(h,p,btns)=>`<div class="empty"><h2>${h}</h2><p>${p}</p><div>${btns}</div></div>`;
const render=()=>{
 const c=activeCategory(cats);renderFilter(chips,cats,c);
 if(failed){cnt.textContent='';grid.className='';grid.innerHTML=empty('We could not load the catalogue','Please try again in a moment, or visit the store.','<a class="btn fill" href="index.html#visit">Visit our store</a>');return}
 if(!all){cnt.textContent='Loading…';grid.innerHTML='';return}
 const list=filterByCategory(all,c);
 cnt.textContent=all.length?`${list.length} ${list.length==1?'watch':'watches'}`:'';
 grid.className=list.length?'pg':'';
 grid.innerHTML=list.length?list.map(p=>productCard(p,cats)).join(''):
  all.length?empty('Nothing here yet','No watches are listed in this category at the moment.','<a class="btn fill" data-f href="collections.html">View all watches</a>'):
  empty('Our online catalogue is coming soon','Visit the store to see our range of watches and clocks, or send us an enquiry.','<a class="btn fill" href="index.html#visit">Visit our store</a><a class="btn" href="index.html#contact">Make an enquiry</a>');
};
document.addEventListener('click',e=>{const a=e.target.closest('a[data-f]');if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.button)return;e.preventDefault();history.pushState(null,'',a.href);render();scrollTo({top:0,behavior:RM?'auto':'smooth'})});
addEventListener('popstate',render);
render();
try{all=await productService.getAll()}catch{failed=true}
render();
