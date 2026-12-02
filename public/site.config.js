/* SINGLE SOURCE OF TRUTH: business details, asset paths and section content. */
const A='assets/',n=i=>String(i).padStart(2,'0');
window.SITE={
 biz:{
  name:'Elanjimattathil Watch House',alt:'Elamji Watch House',tag:'The Complete Watch House',since:1996,
  street:'Private Bus Stand',city:'Piravom',district:'Ernakulam',region:'Kerala',regionSeo:'Keralam',pin:'686664',country:'India',
  phone:'+91 93491 70108', // verified: 093491 70108 (used by Call us / WhatsApp buttons and structured data)
  footerContact:false, // true = also show the phone number and a WhatsApp link in the footer (original footer text kept until you decide)
  whatsapp:'919349170108', // digits only, country code first
  email:'',hours:'',// TODO shown in footer and structured data when filled
  url:'https://elanjimattathil-watch-house.pages.dev/', // update if a custom domain is connected
  sameAs:['https://www.facebook.com/people/Elanjimattathil-Watch-House-piravom/100064047487614/'], // JSON-LD only (not shown in the footer)
  lat:'',lng:'',   // TODO verified coordinates (optional, helps local SEO)
  mapsQuery:'Elanjimattathil Watch House Piravom', // Google Business Profile name; Google resolves it to the listed place
  waMessage:'Hello Elanjimattathil Watch House, I would like to enquire about ',
  social:{Instagram:'',Facebook:'',YouTube:''} // TODO full URLs; empty ones are hidden
 },
 slideMs:3000,
 productSource:'data/products.json', // swap for another source later: see js/productService.js
 branding:{logo:A+'branding/logo-placeholder.svg'},
 hero:[
  ['Find your next watch','Browse watches and clocks chosen for everyday wear and special days.','collections.html'],
  ['Men’s watches','Classic and contemporary styles for every wrist.','collections.html?c=men'],
  ['Women’s watches','Elegant timepieces for daily wear and celebrations.','collections.html?c=women'],
  ['Couple watches','Matching pairs for gifts and anniversaries.','collections.html?c=couple'],
  ['Kid’s watch','Easy-to-read, comfortable watches for young wearers.','collections.html?c=kids'],
  ['Wall and table clocks','Clocks to finish a room, from home to office.','collections.html?c=wall'],
  ['Watch accessories','Straps, batteries and everyday add-ons.','collections.html?c=acc']
 ].map(([title,text,href],i)=>({title,text,href,alt:title,pos:'70% 50%',img:A+`hero/hero-${n(i+1)}.webp`})),
 brands:Array.from({length:8},(_,i)=>({name:`Brand ${i+1}`,img:A+`brands/brand-${n(i+1)}.svg`})), // TODO real brands only
 categories:[
  ['men','Men’s Watches','Dress, casual and sports styles.'],['women','Women’s Watches','Slim, elegant and statement pieces.'],
  ['couple','Couple Watches','Matching sets for two.'],['kids','Kid’s Watches','Bright, durable and easy to read.'],
  ['smart','Smart Watches','Modern smartwatches with connected features.'],['wall','Wall Clocks','For living rooms, offices and shops.'],
  ['table','Table Clocks','Desk and bedside clocks.'],['acc','Accessories','Straps, batteries and more.']
 ].map(([id,title,desc])=>({id,title,desc,href:`collections.html?c=${id}`,img:A+`categories/${id}.webp`})),
 featured:[1,2,3,4].map(i=>({brand:`Featured brand ${i}`,logo:A+`featured-brands/brand-${n(i)}-logo.svg`,img:A+`featured-brands/brand-${n(i)}-watch.webp`,href:'#enquiry'})),
 occasions:[
  ['everyday','Everyday Wear','Comfortable, durable watches that suit every day of the week.'],
  ['business','Business & Formal','Understated dress watches for the office and meetings.'],
  ['wedding','Weddings','Refined pieces for the bride, groom and family.'],
  ['sports','Sports & Adventure','Rugged, easy-to-read watches for an active life.']
 ].map(([id,title,desc])=>({title,desc,href:'#enquiry',img:A+`occasions/${id}.webp`})),
 services:[
  ['watch-servicing','Watch Servicing','Careful servicing to keep your watch running accurately.'],
  ['watch-repair','Watch Repair','Repairs for everyday watches and clocks.'],
  ['battery','Battery Replacement','Battery changes for your watch.'],
  ['strap','Strap Replacement & Adjustment','New straps and correct sizing for a comfortable fit.'],
  ['clocks','Clock Sales','Wall and table clocks for homes and offices.'],
  ['accessories','Watch Accessories','Straps, batteries and electronic accessories.']
 ].map(([,title,desc])=>({title,desc})),
 highlights:['Established in 1996','Trusted local watch showroom','Quality watches and clocks','Watch servicing and repairs','Customer-focused service'],
 store:A+'store/store-photo.webp',enquiry:A+'enquiry/enquiry-banner.webp'
};
