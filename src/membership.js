const noticeVersion='2026-12-19';
const sessionKey='__Host-figurika';
const unavailable='E-posta ile giriş şu anda kullanılamıyor. Teklif için WhatsApp üzerinden bize ulaşabilirsin.';
const codeError='Kod hatalı veya süresi doldu. Kontrol et ya da yeni bir kod iste.';
const waitMessage='Çok fazla istek gönderdin. Bir süre bekleyip tekrar dene.';
const authReady=env=>Boolean(env.STYTCH_PROJECT_ID?.startsWith('project-live-')&&env.STYTCH_SECRET);
const getCookie=req=>(req.headers.get('cookie')||'').split(';').map(c=>c.trim()).find(c=>c.startsWith(sessionKey+'='))?.slice(sessionKey.length+1)||'';
const normalizeEmail=s=>typeof s==='string'?s.trim().toLowerCase():'';
function displayName(value){
 const name=typeof value==='string'?value.normalize('NFC').trim().replace(/\s+/gu,' '):'';
 check(name.length>=2&&name.length<=80&&/\p{L}/u.test(name)&&!/[^\p{L}\p{M}\p{N} .’'\-]/u.test(name),
  'Adın 2–80 karakter olmalı. Harf, rakam, boşluk, kesme işareti, nokta veya kısa çizgi kullan.');
 return name;
}
function memberFor(db,uid){
 return db.prepare('SELECT display_name,created FROM members WHERE owner=?').bind(uid).first()
}
function sessionResponse(result,token,lifetime){
 const res=json(result);
 const cookie=sessionKey+'='+encodeURIComponent(token)+'; Path=/; HttpOnly; Secure; SameSite=Lax';
 res.headers.set('Set-Cookie',cookie+(lifetime===null?'':'; Max-Age='+lifetime));
 return res
}
async function provider(env,path,body){
 check(authReady(env),unavailable,503);
 let reply;
 try{
  reply=await fetch('https://api.stytch.com/v1/'+path,{
   method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
   headers:{Authorization:'Basic '+btoa(env.STYTCH_PROJECT_ID+':'+env.STYTCH_SECRET),'Content-Type':'application/json'},
   body:JSON.stringify(body)
  });
 }catch{check(false,unavailable,503)}
 if(reply.status===429)check(false,waitMessage,429);
 if(!reply.ok){
  if(reply.status===400||reply.status===401||reply.status===404){
   if(path==='sessions/authenticate'||path==='sessions/revoke')return null;
   if(path==='otps/authenticate')check(false,codeError,400)
  }
  check(false,unavailable,503)
 }
 return reply.json()
}
async function addressKey(env,kind,value){
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(env.STYTCH_SECRET+'\0'+kind+'\0'+value));
 return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
}
async function throttle(db,scope,limit,windowMs,now){
 const r=await db.prepare('INSERT INTO auth_limits(scope,expires,hits) VALUES(?,?,1) ON CONFLICT(scope) DO UPDATE SET hits=CASE WHEN expires<=? THEN 1 ELSE hits+1 END, expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END RETURNING hits')
   .bind(scope,now+windowMs,now,now).first();
 check(r.hits<=limit,waitMessage,429)
}
function userFromProvider(data,expectedMethod){
 const u=data?.user,session=data?.session;
 if(!u?.user_id||session?.user_id!==u.user_id||!Array.isArray(u.emails))return null;
 const factor=session.authentication_factors?.find(f=>f.email_factor?.email_id);
 const emailId=expectedMethod||factor?.email_factor?.email_id;
 if(!emailId||(factor&&factor.email_factor.email_id!==emailId))return null;
 const email=u.emails.find(e=>e.email_id===emailId&&e.verified===true);
 if(!email?.email)return null;
 return {uid:'stytch:'+u.user_id,email:normalizeEmail(email.email)}
}
async function visitor(req,env){
 const raw=getCookie(req);
 if(!raw||!authReady(env))return null;
 let token;try{token=decodeURIComponent(raw)}catch{return null}
 const profile=userFromProvider(await provider(env,'sessions/authenticate',{session_token:token}));
 if(!profile)return null;
 const record=await memberFor(env.DB,profile.uid);
 if(!record)return null;
 return {...profile,name:record.display_name,created:record.created,admin:!!env.ADMIN_EMAIL&&profile.email===normalizeEmail(env.ADMIN_EMAIL)}
}
async function auth(req,env,url){
 check(req.method==='POST','Bu işlem desteklenmiyor.',405);
 check(req.headers.get('origin')===url.origin&&req.headers.get('x-figurika')==='1','İstek doğrulanamadı.',403);
 check(req.headers.get('content-type')?.startsWith('application/json')&&Number(req.headers.get('content-length'))<=2048);
 const raw=await req.text();check(raw.length<=2048);let b;
 try{b=JSON.parse(raw)}catch{check(false)}
 check(b&&typeof b==='object'&&!Array.isArray(b));
 const action=url.pathname.slice('/api/auth/'.length),db=env.DB,now=Date.now();
 if(action==='logout'){
  const token=getCookie(req);let revoked=true;
  if(token)try{await provider(env,'sessions/revoke',{session_token:decodeURIComponent(token)})}catch{revoked=false}
  return sessionResponse({ok:true,revoked},'',0)
 }
 check(authReady(env),unavailable,503);
 const ip=req.headers.get('CF-Connecting-IP')||'no-ip';
 const ipKey=await addressKey(env,'ip',ip);
 if(action==='send'){
  const address=normalizeEmail(b.email);
  check(address.length<=254&&/^[^\s@<>\x00-\x1f]+@[^\s@<>.]+(?:\.[^\s@<>.]+)+$/.test(address)&&address.split('@')[0].length<=64,'Geçerli bir e-posta adresi gir.');
  check(b.accept===true,'Gizlilik ve üyelik bilgilerini okuyup kutuyu işaretle.');
  const key=await addressKey(env,'email',address);
  await db.batch([db.prepare('DELETE FROM otp_challenges WHERE deadline<=?').bind(now),db.prepare('DELETE FROM auth_limits WHERE expires<=?').bind(now)]);
  await throttle(db,'send:'+ipKey,30,3600000,now);
  await throttle(db,'cooldown:'+key,1,60000,now);
  await throttle(db,'hour:'+key,6,3600000,now);
  const sent=await provider(env,'otps/email/login_or_create',{email:address,expiration_minutes:5,create_user_as_pending:true});
  check(sent?.email_id&&sent?.user_id,unavailable,503);
  const ticket=crypto.randomUUID();
  await db.prepare('INSERT INTO otp_challenges(ticket,address_key,method_id,provider_uid,deadline,remember) VALUES(?,?,?,?,?,?) ON CONFLICT(address_key) DO UPDATE SET ticket=excluded.ticket,method_id=excluded.method_id,provider_uid=excluded.provider_uid,deadline=excluded.deadline,attempts=0,remember=excluded.remember')
   .bind(ticket,key,sent.email_id,sent.user_id,now+300000,b.remember===true?1:0).run();
  return json({ticket,expiresIn:300,retryAfter:60})
 }
 if(action==='verify'){
  check(typeof b.ticket==='string'&&idPattern.test(b.ticket)&&typeof b.code==='string'&&/^\d{6}$/.test(b.code),codeError);
  await throttle(db,'verify:'+ipKey,60,3600000,now);
  const challenge=await db.prepare('UPDATE otp_challenges SET attempts=attempts+1 WHERE ticket=? AND deadline>? AND attempts<5 RETURNING method_id,provider_uid,address_key,remember').bind(b.ticket,now).first();
  check(challenge,codeError);
  const duration=challenge.remember?43200:480;
  const verified=await provider(env,'otps/authenticate',{method_id:challenge.method_id,code:b.code,session_duration_minutes:duration});
  const profile=userFromProvider(verified,challenge.method_id);
  check(profile&&profile.uid==='stytch:'+challenge.provider_uid&&verified.session_token&&await addressKey(env,'email',profile.email)===challenge.address_key,codeError);
  const deleted=await db.prepare('DELETE FROM otp_challenges WHERE ticket=? AND deadline>?').bind(b.ticket,Date.now()).run();
  check(deleted.meta.changes===1,codeError);
  const joined=await db.prepare('INSERT INTO members(owner,created,notice_version) VALUES(?,?,?) ON CONFLICT(owner) DO NOTHING').bind(profile.uid,Date.now(),noticeVersion).run();
  return sessionResponse({ok:true,joined:joined.meta.changes===1},verified.session_token,challenge.remember?duration*60:null)
 }
 check(false,'Sayfa bulunamadı.',404)
}