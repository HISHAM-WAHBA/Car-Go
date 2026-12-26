// CAR GO users service: email OTP auth, profiles, shop ratings.
// Needs: D1 binding "DB" (same database as cargo-admin is fine),
// secrets: SENDGRID_API_KEY, ADMIN_PASSWORD (ratings moderation)
// vars (optional): MAIL_FROM="CAR GO <you@verified-sender>", ENC_KEY / HMAC_KEY (base64 32-byte key; falls back to a derived key for testing only), DEV_ECHO=1 (local testing only: returns the code in the response)
const H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type,authorization,x-admin-pass','Access-Control-Allow-Methods':'POST,GET,OPTIONS'};
const enc=new TextEncoder(),dec=new TextDecoder();
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const now=()=>Date.now();
const iso=()=>new Date().toISOString();
const sha=s=>crypto.subtle.digest('SHA-256',enc.encode(s)).then(hex);
const seedOf=env=>env.ENC_KEY||env.HMAC_KEY||env.ADMIN_PASSWORD||'cargo-dev-seed-change-me';
async function hmacHex(env,s){const k=await crypto.subtle.importKey('raw',enc.encode(seedOf(env)),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(await crypto.subtle.sign('HMAC',k,enc.encode(s)))}
async function encKey(env){let raw;try{raw=env.ENC_KEY?unb64(env.ENC_KEY.replace(/\s/g,'')):new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(seedOf(env))))}catch(e){raw=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(seedOf(env))))}if(raw.length!==32)raw=new Uint8Array(await crypto.subtle.digest('SHA-256',raw));return crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['encrypt','decrypt'])}
async function encrypt(env,s){if(s==null||s==='')return '';const k=await encKey(env),iv=crypto.getRandomValues(new Uint8Array(12));const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,enc.encode(String(s)));return b64(iv)+'.'+b64(ct)}
async function decrypt(env,s){if(!s)return '';try{const[i,c]=s.split('.');const k=await encKey(env);const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(i)},k,unb64(c));return dec.decode(pt)}catch(e){return ''}}
const validEmail=e=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)&&e.length<=254;
const clean=(v,n)=>String(v==null?'':v).trim().slice(0,n);
async function initDB(db){
  await db.prepare(`CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email_hmac TEXT UNIQUE,email_enc TEXT,name_enc TEXT,phone_enc TEXT,gov TEXT,center TEXT,consent_at TEXT,created_at TEXT,updated_at TEXT,status TEXT DEFAULT 'active')`).run();
  await db.prepare(`CREATE TABLE IF NOT EXISTS otps(id INTEGER PRIMARY KEY,email_hmac TEXT,code_hash TEXT,attempts INTEGER DEFAULT 0,expires_at INTEGER,created_at INTEGER,used INTEGER DEFAULT 0)`).run();
  await db.prepare(`CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,user_id INTEGER,expires_at INTEGER,created_at INTEGER)`).run();
  await db.prepare(`CREATE TABLE IF NOT EXISTS ratings(id INTEGER PRIMARY KEY,shop_key TEXT,user_id INTEGER,stars INTEGER,comment TEXT,hidden INTEGER DEFAULT 0,created_at TEXT,updated_at TEXT,UNIQUE(shop_key,user_id))`).run();
}
function rawToken(req){return (req.headers.get('Authorization')||'').replace(/^Bearer\s+/i,'').trim()}
async function sessUser(env,req){const t=rawToken(req);if(!t||t.length<20)return null;const th=await sha(t);const r=await env.DB.prepare("SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.status='active'").bind(th,now()).first();return r||null}
async function profile(env,u){return{id:u.id,name:await decrypt(env,u.name_enc),email:await decrypt(env,u.email_enc),phone:await decrypt(env,u.phone_enc),gov:u.gov||'',center:u.center||''}}
async function sendMail(env,email,code){
  if(!env.SENDGRID_API_KEY){if(env.DEV_ECHO=='1')return true;throw new Error('mail_not_configured')}
  const fromRaw=env.MAIL_FROM||'CAR GO <otp@cargo.app>';const m=fromRaw.match(/<([^>]+)>/);
  const from=m?m[1].trim():fromRaw.trim();const name=m?fromRaw.slice(0,m.index).trim()||'CAR GO':'CAR GO';
  const r=await fetch('https://api.sendgrid.com/v3/mail/send',{method:'POST',headers:{Authorization:'Bearer '+env.SENDGRID_API_KEY,'content-type':'application/json'},body:JSON.stringify({personalizations:[{to:[{email}]}],from:{email:from,name},subject:'كود دخول CAR GO',content:[{type:'text/plain',value:'كود الدخول الخاص بك هو: '+code+'\nصالح لمدة 10 دقائق. إذا لم تطلب هذا الكود، تجاهل هذه الرسالة.'}]})});
  if(!r.ok)throw new Error('send_failed');
}
const J=(o,s=200)=>Response.json(o,{status:s,headers:H});
export default {async fetch(req,env){
  const url=new URL(req.url),path=url.pathname;
  if(req.method==='OPTIONS')return new Response(null,{headers:H});
  if(path==='/'||path==='/health')return J({ok:true,service:'cargo-users'});
  let b={};
  if(req.method==='POST'){try{b=await req.json()}catch(e){return J({error:'bad_json'},400)}}
  try{
    await initDB(env.DB);
    if(path==='/otp/request'){
      const email=clean(b.email,254).toLowerCase();
      if(!validEmail(email))return J({error:'invalid_email'},400);
      const hmac=await hmacHex(env,email);
      const last=await env.DB.prepare('SELECT COUNT(*) c, MAX(created_at) last FROM otps WHERE email_hmac=? AND created_at>?').bind(hmac,now()-3600000).first();
      if(last&&last.last&&now()-last.last<60000)return J({error:'cooldown'},429);
      if(last&&last.c>=5)return J({error:'rate_limited'},429);
      const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,'0');
      await env.DB.prepare('INSERT INTO otps(email_hmac,code_hash,attempts,expires_at,created_at,used) VALUES(?,?,?,?,?,0)').bind(hmac,await sha(hmac+':'+code),0,now()+600000,now()).run();
      try{await sendMail(env,email,code)}catch(e){return J({error:'mail_failed'},503)}
      return J({ok:true,...(env.DEV_ECHO=='1'?{devCode:code}:{})});
    }
    if(path==='/otp/verify'){
      const email=clean(b.email,254).toLowerCase();const code=clean(b.code,6);
      if(!validEmail(email)||!/^\d{6}$/.test(code))return J({error:'invalid_input'},400);
      const hmac=await hmacHex(env,email);
      const row=await env.DB.prepare('SELECT * FROM otps WHERE email_hmac=? AND used=0 AND expires_at>? ORDER BY id DESC LIMIT 1').bind(hmac,now()).first();
      if(!row)return J({error:'invalid_or_expired'},400);
      if(row.attempts>=5)return J({error:'too_many_attempts'},429);
      if(await sha(hmac+':'+code)!==row.code_hash){await env.DB.prepare('UPDATE otps SET attempts=attempts+1 WHERE id=?').bind(row.id).run();return J({error:'wrong_code'},401)}
      await env.DB.prepare('UPDATE otps SET used=1 WHERE id=?').bind(row.id).run();
      let user=await env.DB.prepare('SELECT * FROM users WHERE email_hmac=?').bind(hmac).first();
      const p=b.profile||{};
      if(!user){
        const r=await env.DB.prepare('INSERT INTO users(email_hmac,email_enc,name_enc,phone_enc,gov,center,consent_at,created_at,updated_at,status) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(hmac,await encrypt(env,email),await encrypt(env,clean(p.name,80)),await encrypt(env,clean(p.phone,30)),clean(p.gov,40),clean(p.center,40),iso(),iso(),iso(),'active').run();
        user=await env.DB.prepare('SELECT * FROM users WHERE id=?').bind(r.meta.last_row_id).first();
      }else{
        const name=p.name?await encrypt(env,clean(p.name,80)):user.name_enc;
        const phone=p.phone?await encrypt(env,clean(p.phone,30)):user.phone_enc;
        await env.DB.prepare('UPDATE users SET name_enc=?,phone_enc=?,gov=?,center=?,updated_at=? WHERE id=?').bind(name,phone,p.gov?clean(p.gov,40):user.gov,p.center?clean(p.center,40):user.center,iso(),user.id).run();
        user=await env.DB.prepare('SELECT * FROM users WHERE id=?').bind(user.id).first();
      }
      const token=hex(crypto.getRandomValues(new Uint8Array(32)));
      await env.DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').bind(await sha(token),user.id,now()+30*86400000,now()).run();
      return J({token,user:await profile(env,user)});
    }
    if(path==='/ratings/list'){
      const keys=(Array.isArray(b.keys)?b.keys:[]).map(k=>clean(k,300)).filter(Boolean).slice(0,100);
      if(!keys.length)return J({});
      const {results}=await env.DB.prepare(`SELECT shop_key k, ROUND(AVG(stars),1) avg, COUNT(*) cnt FROM ratings WHERE hidden=0 AND shop_key IN (${keys.map(()=> '?').join(',')}) GROUP BY shop_key`).bind(...keys).all();
      const out={};for(const r of results)out[r.k]={avg:r.avg,cnt:r.cnt};return J(out);
    }
    if(path==='/admin/ratings'||path==='/admin/ratings/hide'){
      const pass=req.headers.get('x-admin-pass')||b.pass||'';
      if(!env.ADMIN_PASSWORD||pass!==env.ADMIN_PASSWORD)return J({error:'unauthorized'},401);
      if(path==='/admin/ratings/hide'){await env.DB.prepare('UPDATE ratings SET hidden=? WHERE id=?').bind(b.hidden?1:0,b.id).run();return J({ok:true})}
      const {results}=await env.DB.prepare('SELECT r.id,r.shop_key,r.stars,r.comment,r.hidden,r.created_at,u.name_enc,u.gov FROM ratings r LEFT JOIN users u ON u.id=r.user_id ORDER BY r.id DESC LIMIT 200').all();
      return J(await Promise.all(results.map(async r=>({id:r.id,key:r.shop_key,stars:r.stars,comment:r.comment,hidden:r.hidden,at:r.created_at,name:await decrypt(env,r.name_enc),gov:r.gov}))));
    }
    const me=await sessUser(env,req);
    if(path==='/me'){if(!me)return J({error:'unauthorized'},401);return J(await profile(env,me))}
    if(!me)return J({error:'unauthorized'},401);
    if(path==='/me/update'){
      const name=b.name!==undefined?await encrypt(env,clean(b.name,80)):me.name_enc;
      const phone=b.phone!==undefined?await encrypt(env,clean(b.phone,30)):me.phone_enc;
      await env.DB.prepare('UPDATE users SET name_enc=?,phone_enc=?,gov=?,center=?,updated_at=? WHERE id=?').bind(name,phone,b.gov!==undefined?clean(b.gov,40):me.gov,b.center!==undefined?clean(b.center,40):me.center,iso(),me.id).run();
      const u2=await env.DB.prepare('SELECT * FROM users WHERE id=?').bind(me.id).first();return J(await profile(env,u2));
    }
    if(path==='/logout'){await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await sha(rawToken(req))).run();return J({ok:true})}
    if(path==='/me/delete'){
      if(b.confirm!==true)return J({error:'confirmation_required'},400);
      await env.DB.prepare('DELETE FROM ratings WHERE user_id=?').bind(me.id).run();
      await env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(me.id).run();
      await env.DB.prepare('DELETE FROM otps WHERE email_hmac=?').bind(me.email_hmac).run();
      await env.DB.prepare('DELETE FROM users WHERE id=?').bind(me.id).run();
      return J({ok:true});
    }
    if(path==='/rate'){
      const key=clean(b.shop_key,300);const stars=parseInt(b.stars,10);const comment=clean(b.comment,300).replace(/[<>]/g,'');
      if(!key||!(stars>=1&&stars<=5))return J({error:'invalid_rating'},400);
      await env.DB.prepare('INSERT INTO ratings(shop_key,user_id,stars,comment,hidden,created_at,updated_at) VALUES(?,?,?,?,0,?,?) ON CONFLICT(shop_key,user_id) DO UPDATE SET stars=excluded.stars,comment=excluded.comment,updated_at=excluded.updated_at,hidden=0').bind(key,me.id,stars,comment,iso(),iso()).run();
      const agg=await env.DB.prepare('SELECT ROUND(AVG(stars),1) avg,COUNT(*) cnt FROM ratings WHERE shop_key=? AND hidden=0').bind(key).first();
      return J({ok:true,avg:agg.avg,cnt:agg.cnt});
    }
    if(path==='/my-rating'){
      const k=clean(url.searchParams.get('k'),300);
      const r=await env.DB.prepare('SELECT stars,comment FROM ratings WHERE shop_key=? AND user_id=?').bind(k,me.id).first();
      return J(r||{});
    }
    return J({error:'not_found'},404);
  }catch(e){console.error(e);return J({error:'server_error'},500)}
}};
