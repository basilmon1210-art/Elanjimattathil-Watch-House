/* Reusable category filter bar (links, so it works without JS state and supports middle-click). */
export const renderFilter=(el,cats,active)=>el.innerHTML=[{id:'',title:'All Watches'},...cats].map(c=>`<a data-f href="collections.html${c.id?'?c='+c.id:''}"${c.id===active?' aria-current="true"':''}>${c.title}</a>`).join('');
export const activeCategory=(cats)=>{const c=new URLSearchParams(location.search).get('c');return cats.some(x=>x.id===c)?c:''};
