/**
 * Product data layer. The Collections page only talks to `productService`.
 * @typedef {{id:string,brand:string,name:string,description:string,categories:string[],imageUrl:string,price:number|null,featured:boolean,available:boolean}} WatchProduct
 */
const SOURCE=(window.SITE&&SITE.productSource)||'data/products.json';
const safeUrl=u=>/^(https?:\/\/|\/|assets\/)/.test(String(u||''))?String(u):'';
/** Validate and normalise one raw record. Returns null for unusable records. */
const normalize=r=>r&&r.id&&r.name&&Array.isArray(r.categories)?{id:String(r.id),brand:String(r.brand||''),name:String(r.name),description:r.description?String(r.description):'',
 categories:r.categories.map(String),imageUrl:safeUrl(r.imageUrl),price:Number.isFinite(r.price)?r.price:null,featured:!!r.featured,available:r.available!==false}:null;
/** DATA SOURCE ADAPTER: the only function to replace for Google Drive/Sheets or any backend.
 *  It must resolve to an array of raw records shaped like WatchProduct (imageUrl may be any https URL). */
const fetchRaw=async()=>{const r=await fetch(SOURCE,{cache:'no-cache'});if(!r.ok)throw new Error('catalogue '+r.status);const j=await r.json();return Array.isArray(j)?j:j.products||[]};
export const productService={/** @returns {Promise<WatchProduct[]>} */async getAll(){return(await fetchRaw()).map(normalize).filter(Boolean)}};
export const filterByCategory=(list,id)=>id?list.filter(p=>p.categories.includes(id)):list;
