// Build with build-preview.mjs. Private TEST preview only; not a public enrollment API.
const HOST = 'fidelity.loruni.it';
const HTML = /*__HTML__*/ '';
const QR = /*__QR__*/ '';
const SCRIPT_HASH = /*__HASH__*/ '';
const SECURITY = {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(), geolocation=()'};
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{...SECURITY,'Content-Type':'application/json; charset=utf-8'}});
const b64url=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),x=>x.charCodeAt(0));
const decode=s=>JSON.parse(new TextDecoder().decode(b64url(s)));
async function authorized(request,env){
  if(!env.ACCESS_ISSUER||!env.ACCESS_AUD||!env.FOUNDER_EMAIL)return false;
  try{
    const token=request.headers.get('Cf-Access-Jwt-Assertion');if(!token||token.length>12000)return false;
    const parts=token.split('.');if(parts.length!==3)return false;
    const [head,body,sig]=parts;const h=decode(head),claims=decode(body),now=Math.floor(Date.now()/1000);
    if(h.alg!=='RS256'||typeof h.kid!=='string'||claims.iss!==env.ACCESS_ISSUER||!Array.isArray(claims.aud)||!claims.aud.includes(env.ACCESS_AUD)||typeof claims.exp!=='number'||claims.exp<=now||(typeof claims.nbf==='number'&&claims.nbf>now+5)||typeof claims.email!=='string'||claims.email.toLowerCase()!==env.FOUNDER_EMAIL.toLowerCase())return false;
    const res=await fetch(env.ACCESS_ISSUER+'/cdn-cgi/access/certs',{cf:{cacheTtl:300,cacheEverything:true}});if(!res.ok)return false;
    const certs=await res.json();const jwk=certs.keys?.find(k=>k.kid===h.kid&&k.kty==='RSA'&&(k.alg===undefined||k.alg==='RS256'));if(!jwk)return false;
    const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
    return await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,b64url(sig),new TextEncoder().encode(head+'.'+body));
  }catch{return false;}
}
const text=(x,max)=>typeof x==='string'&&x.length>0&&x.length<=max&&!/[\x00-\x1f]/.test(x);
const id=(x,prefix)=>typeof x==='string'&&new RegExp('^'+prefix+'-[A-Za-z0-9-]{1,24}$').test(x);
function validState(s){
  if(!s||typeof s!=='object'||Array.isArray(s))return false;
  const {members,rewards,campaigns,events}=s;
  if(![members,rewards,campaigns,events].every(a=>Array.isArray(a)&&a.length<=300))return false;
  if(!members.every(m=>m&&id(m.id,'LF')&&text(m.name,40)&&Number.isSafeInteger(m.visits)&&m.visits>=0&&m.visits<=10000&&typeof m.optIn==='boolean'&&(m.ref===null||id(m.ref,'LF'))))return false;
  const mids=new Set(members.map(m=>m.id));if(mids.size!==members.length)return false;
  if(!rewards.every(r=>r&&id(r.id,'RW')&&mids.has(r.member)&&text(r.title,70)&&['Disponibile','Riscattato'].includes(r.status)))return false;
  if(!campaigns.every(c=>c&&id(c.id,'CP')&&text(c.title,70)&&typeof c.message==='string'&&c.message.length>0&&c.message.length<=250&&text(c.audience,50)&&['Bozza','Approvata in demo'].includes(c.status)))return false;
  if(!events.every(e=>e&&id(e.id,'EV')&&text(e.name,80)&&typeof e.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&typeof e.early==='boolean'))return false;
  return [rewards,campaigns,events].every(a=>new Set(a.map(x=>x.id)).size===a.length);
}
function sanitizeState(s){return {members:s.members.map(({id,name,visits,optIn,ref})=>({id,name,visits,optIn,ref})),rewards:s.rewards.map(({id,member,title,status})=>({id,member,title,status})),campaigns:s.campaigns.map(({id,title,message,audience,status})=>({id,title,message,audience,status})),events:s.events.map(({id,name,date,early})=>({id,name,date,early})),current:null};}
async function bodyLimit(req,max){const length=Number(req.headers.get('content-length'));if(Number.isFinite(length)&&length>max)throw Error('too large');if(!req.body)throw Error('empty');const reader=req.body.getReader(),decoder=new TextDecoder();let total=0,value='';for(;;){const {done,value:bytes}=await reader.read();if(done)break;total+=bytes.byteLength;if(total>max){await reader.cancel();throw Error('too large')}value+=decoder.decode(bytes,{stream:true})}return JSON.parse(value+decoder.decode())}
export default {async fetch(request,env){
  const url=new URL(request.url);if(url.hostname!==HOST||url.protocol!=='https:')return json({error:'Not found'},404);
  if(!await authorized(request,env))return json({error:'Accesso Founder richiesto'},401);
  try{
    if(request.method==='GET'&&(url.pathname==='/'||url.pathname==='/index.html'))return new Response(HTML,{headers:{...SECURITY,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; script-src 'self' 'sha256-"+SCRIPT_HASH+"'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; font-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"}});
    if(request.method==='GET'&&url.pathname==='/qr.js')return new Response(QR,{headers:{...SECURITY,'Content-Type':'application/javascript; charset=utf-8'}});
    if(url.pathname==='/api/state'&&request.method==='GET'){
      const row=await env.DB.prepare('SELECT revision,payload FROM demo_state WHERE id=1').first();if(!row)return json({error:'Database TEST non inizializzato'},503);return json({revision:row.revision,state:JSON.parse(row.payload)});
    }
    if(url.pathname==='/api/state'&&request.method==='PUT'){
      if(request.headers.get('Origin')!==url.origin||!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))return json({error:'Richiesta non consentita'},403);
      let b;try{b=await bodyLimit(request,65536)}catch{return json({error:'Corpo richiesta non valido'},400)};
      if(!b||!Number.isSafeInteger(b.revision)||b.revision<0||!validState(b.state))return json({error:'Stato demo non valido'},400);
      const result=await env.DB.prepare("UPDATE demo_state SET payload=?,revision=revision+1,updated_at=datetime('now') WHERE id=1 AND revision=?").bind(JSON.stringify(sanitizeState(b.state)),b.revision).run();
      if(result.meta?.changes!==1)return json({error:'Dati modificati da un’altra sessione. Ricarica.'},409);
      return json({revision:b.revision+1});
    }
    return json({error:'Not found'},404);
  }catch{return json({error:'Servizio TEST temporaneamente non disponibile'},503)}
}};
