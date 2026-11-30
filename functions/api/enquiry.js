// Cloudflare Pages Function: POST /api/enquiry
// Secrets: RESEND_API_KEY, ENQUIRY_TO, ENQUIRY_FROM, FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY
// Optional KV binding RATE enables rate limiting (see README).
const json=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
const bad=(s,error)=>json({ok:false,error},s);
const esc=s=>s.replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const clean=(s,n)=>String(s??'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n);
const b64u=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const enc=s=>b64u(new TextEncoder().encode(s));
const S=v=>({stringValue:String(v)});

async function gToken(env){ // service-account JWT -> OAuth token (Firestore scope only)
 const now=Math.floor(Date.now()/1e3),h=enc(JSON.stringify({alg:'RS256',typ:'JWT'})),
  p=enc(JSON.stringify({iss:env.FIREBASE_CLIENT_EMAIL,scope:'https://www.googleapis.com/auth/datastore',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600}));
 const der=atob(env.FIREBASE_PRIVATE_KEY.replace(/\\n/g,'\n').replace(/-----[^-]+-----|\s/g,''));
 const key=await crypto.subtle.importKey('pkcs8',Uint8Array.from(der,c=>c.charCodeAt(0)),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
 const sig=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,new TextEncoder().encode(`${h}.${p}`));
 const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
  body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:`${h}.${p}.${b64u(sig)}`})});
 if(!r.ok)throw new Error('firebase auth '+r.status);return(await r.json()).access_token;
}
const col=env=>`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/enquiries`;
const auth=t=>({Authorization:`Bearer ${t}`,'Content-Type':'application/json'});

async function limited(env,ip){ // 5 per 10 min per IP; needs KV binding RATE
 if(!env.RATE)return false;
 const k='rl:'+ip,n=+(await env.RATE.get(k))||0;if(n>=5)return true;
 await env.RATE.put(k,String(n+1),{expirationTtl:600});return false;
}

export async function onRequestPost({request,env}){
 for(const k of['RESEND_API_KEY','ENQUIRY_TO','ENQUIRY_FROM','FIREBASE_PROJECT_ID','FIREBASE_CLIENT_EMAIL','FIREBASE_PRIVATE_KEY'])
  if(!env[k])return bad(503,'Enquiry service is not configured.');
 if(await limited(env,request.headers.get('CF-Connecting-IP')||'unknown'))return bad(429,'Too many enquiries. Please try later.');
 const b=await request.json().catch(()=>({}));
 if(b.website||Date.now()-Number(b.t)<2500)return bad(400,'Request rejected.'); // honeypot + minimum time
 const name=clean(b.name,100),phone=clean(b.phone,20),email=clean(b.email,120),message=String(b.message??'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,' ').trim().slice(0,1000);
 if(name.length<2||!/^[+()\d\s-]{7,18}$/.test(phone)||!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))return bad(400,'Please check your details.');

 // 1. save first so the enquiry is never lost
 let tk,id;
 try{
  tk=await gToken(env);
  const r=await fetch(col(env),{method:'POST',headers:auth(tk),body:JSON.stringify({fields:{name:S(name),phone:S(phone),email:S(email),message:S(message),
   createdAt:{timestampValue:new Date().toISOString()},deliveryStatus:S('pending'),enquiryStatus:S('new')}})});
  if(!r.ok)throw new Error('firestore '+r.status);
  id=(await r.json()).name.split('/').pop();
 }catch(e){console.error('save failed',e.message)} // still try email below

 // 2. email
 let sent=false,err='';
 try{
  const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${env.RESEND_API_KEY}`,'Content-Type':'application/json'},
   body:JSON.stringify({from:env.ENQUIRY_FROM,to:env.ENQUIRY_TO.split(',').map(s=>s.trim()),reply_to:email,subject:`Website enquiry from ${name}`,
    text:`Name: ${name}\nPhone: ${phone}\nEmail: ${email}\nMessage: ${message||'-'}`,html:`<p><b>Name:</b> ${esc(name)}<br><b>Phone:</b> ${esc(phone)}<br><b>Email:</b> ${esc(email)}</p><p><b>Message:</b><br>${esc(message||'-').replace(/\n/g,'<br>')}</p>`})});
  sent=r.ok;if(!sent)err=`resend ${r.status}`;
 }catch(e){err=String(e.message).slice(0,200)}

 // 3. record delivery result
 if(id){
  try{
   const f=sent?{deliveryStatus:S('sent'),emailSentAt:{timestampValue:new Date().toISOString()}}:{deliveryStatus:S('failed'),deliveryError:S(err)};
   await fetch(`${col(env)}/${id}?`+Object.keys(f).map(k=>'updateMask.fieldPaths='+k).join('&'),{method:'PATCH',headers:auth(tk),body:JSON.stringify({fields:f})});
  }catch(e){console.error('status update failed',e.message)}
 }
 return sent?json({ok:true}):bad(502,id?'Your enquiry was saved but we could not notify the shop.':'We could not send your enquiry.');
}
export const onRequest=()=>bad(405,'Method not allowed.');
