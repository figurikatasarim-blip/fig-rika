const check=(yes,msg='Bilgileri kontrol edip tekrar dene.',status=400)=>{if(!yes)throw Object.assign(new Error(msg),{status})};
const json=(obj,status=200)=>Response.json(obj,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const clean=(s,n=200)=>typeof s==='string'?s.trim().slice(0,n):'';
const idPattern=/^[a-f0-9-]{36}$/;
const limits=40*1024*1024;
const allOf=async q=>(await q.all()).results;
const couponCode=v=>clean(v,32).toUpperCase();
async function api(req,env,u,url){
 check(u,'Bu işlem için giriş yapmalısın.',401);
 check(!req.headers.has('X-Account')||req.headers.get('X-Account')===u.uid,'Hesap değişti. Sayfayı yenileyip tekrar dene.',409);
 const db=env.DB,bucket=env.BUCKET,uid=u.uid,now=Date.now(),path=url.pathname.slice(5),post=req.method==='POST';
 const sql=(s,...v)=>db.prepare(s).bind(...v);
 const validCoupon=async code=>{const c=await sql('SELECT code,benefit FROM coupons WHERE code=? AND end_at>?',couponCode(code),now).first();check(c,'Kupon geçersiz veya kullanım süresi dolmuş.');return c};
 if(post)check(req.headers.get('origin')===url.origin&&req.headers.get('x-figurika')==='1','İstek doğrulanamadı.',403);
 if(path==='file'&&post){
  const name=clean(url.searchParams.get('name'),150),size=Number(req.headers.get('content-length')),id=url.searchParams.get('id')||'';
  check(idPattern.test(id)&&/\.(stl|obj|3mf|jpg|jpeg|png|webp)$/i.test(name)&&size>0&&size<=(/\.(png|jpe?g|webp)$/i.test(name)?limits/4:limits),'Dosya biçimi veya boyutu uygun değil.');
  const old=await sql('SELECT * FROM uploads WHERE id=?',id).first();
  if(old){check(old.owner===uid&&!old.ref&&old.name===name&&old.size===size,'Dosya kullanımda. Yeniden eklemeyi dene.');return json({id})}
  const totals=await sql('SELECT sum(size) total FROM uploads WHERE owner=? AND created>?',uid,now-86400000).first();
  check((totals.total||0)+size<=250*1024*1024,'Günlük yükleme sınırına ulaştın. Atölyeyle iletişime geç.');
  await bucket.put(id,req.body);
  await sql('INSERT INTO uploads(id,owner,name,size,created) VALUES(?,?,?,?,?)',id,uid,name,size,now).run();
  return json({id})
 }
 if(path==='file'&&!post){
  const f=await sql('SELECT * FROM uploads WHERE id=?',url.searchParams.get('id')||'').first();
  check(f&&(f.owner===uid||u.admin&&f.ref),'Dosya bulunamadı.',404);
  const data=await bucket.get(f.id);check(data,'Dosya bulunamadı.',404);
  return new Response(data.body,{headers:{'Content-Type':'application/octet-stream','Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(f.name).replaceAll("'","%27"),'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
 }
 if(post)check(+req.headers.get('content-length')<=65536&&req.headers.get('content-type')?.startsWith('application/json'));
 const b=post?await req.json().catch(()=>null):{};check(b&&typeof b==='object');
 if(path==='profile'&&post){
  const name=displayName(b.name);
  await sql('UPDATE members SET display_name=? WHERE owner=?',name,uid).run();
  return json({name})
 }
 if(path==='favorites'){
  if(post){
   check(Array.isArray(b.ids));const ids=[...new Set(b.ids.filter(i=>Number.isInteger(i)&&products[i]))];
   await sql('INSERT INTO saved(owner,favorites) VALUES(?,?) ON CONFLICT(owner) DO UPDATE SET favorites=excluded.favorites',uid,JSON.stringify(ids)).run()
  }
  const f=await sql('SELECT favorites FROM saved WHERE owner=?',uid).first();return json(f?JSON.parse(f.favorites):[])
 }
 if(post&&path==='coupon')return json(await validCoupon(b.code));
 if(path==='requests'&&post){
  const fullname=clean(b.name,90),phone=clean(b.phone,30),items=b.items;
  check(fullname.length>1&&/^\+?[0-9 ()-]{10,25}$/.test(phone)&&phone.replace(/\D/g,'').length>=10,'Adını ve telefon numaranı kontrol et.');
  check(Array.isArray(items)&&items.length>0&&items.length<=30&&idPattern.test(b.key));
  const id='FG'+b.key.replaceAll('-','').slice(0,14).toUpperCase();
  const prior=await sql('SELECT owner FROM requests WHERE id=?',id).first();
  if(prior){check(prior.owner===uid);return json({id})}
  const lastDay=await sql('SELECT count(*) n FROM requests WHERE owner=? AND created>?',uid,now-86400000).first();
  check(lastDay.n<60,'Günlük talep sınırına ulaştın. Lütfen bizi ara.');
  const lines=[],changes=[],fileIds=new Set();
  for(const x of items){
   const p=products[x.id];check(Number.isInteger(x.id)&&(p||x.id===-1||x.id===-2)&&Number.isInteger(x.qty)&&x.qty>0&&x.qty<=9999);
   const line={title:p?.title||(x.id===-1?'3D Baskı':'Özel Tasarım'),qty:x.qty,options:clean(x.options,1200)};
   if(x.file){
    const f=await sql('SELECT * FROM uploads WHERE id=? AND owner=? AND ref IS NULL',clean(x.file,36),uid).first();
    check(f&&!fileIds.has(f.id),'Dosya eksik. Sepete yeniden ekleyebilirsin.');
    line.file=f.id;line.filename=f.name;fileIds.add(f.id);
    changes.push(sql('UPDATE uploads SET ref=? WHERE owner=? AND id=? AND ref IS NULL',id,uid,f.id))
   }
   check(x.id!==-1||line.file,'3D dosyası eksik.');lines.push(line)
  }
  const c=b.coupon?await validCoupon(b.coupon):null;
  const details={items:lines,delivery:clean(b.delivery,40),note:clean(b.note,800)};
  changes.push(sql('INSERT INTO requests(id,owner,created,fullname,phone,details,status,coupon) VALUES(?,?,?,?,?,?,?,?)',id,uid,now,fullname,phone,JSON.stringify(details),steps[0],c?c.code+' · '+c.benefit:''));
  await db.batch(changes);return json({id})
 }
 if(path==='requests'&&!post){
  const list=await allOf(sql('SELECT id,created,details,status,reply,coupon FROM requests WHERE owner=? ORDER BY created DESC LIMIT 100',uid));return json(list)
 }
 if(path.startsWith('admin/')){
  check(u.admin,'Bu alan yalnızca atölye yöneticisine açık.',403);
  if(path==='admin/list'&&!post){
   const offset=Math.max(0,parseInt(url.searchParams.get('offset'),10)||0);
   const list=await allOf(sql('SELECT * FROM requests ORDER BY created DESC LIMIT 51 OFFSET ?',offset));
   return json({list:list.slice(0,50),more:list.length>50,coupons:await allOf(db.prepare('SELECT * FROM coupons ORDER BY end_at DESC'))})
  }
  if(post&&path==='admin/coupon'){
   const code=couponCode(b.code);check(/^[A-Z0-9_-]{3,32}$/.test(code),'Kod için 3–32 Latin harfi veya rakam kullan.');
   if(b.remove)await sql('DELETE FROM coupons WHERE code=?',code).run();
   else{
    const end=Date.parse(clean(b.until,10)+'T23:59:59+03:00');check(end>now&&clean(b.benefit,150),'Geçerli bir tarih ve avantaj gir.');
    await sql('INSERT INTO coupons(code,benefit,end_at) VALUES(?,?,?) ON CONFLICT(code) DO UPDATE SET benefit=excluded.benefit,end_at=excluded.end_at',code,clean(b.benefit,150),end).run()
   }
   return json({ok:true})
  }
  if(post&&path==='admin/update'){
   check(steps.includes(b.status));const r=await sql('UPDATE requests SET status=?,reply=? WHERE id=?',b.status,clean(b.reply,1600),clean(b.id,24)).run();
   check(r.meta.changes===1,'Talep bulunamadı.');return json({ok:true})
  }
 }
 return json({error:'Sayfa bulunamadı.'},404)
}
export default {async fetch(req,env,ctx){
 try{
  const url=new URL(req.url),path=url.pathname;
  if(Object.hasOwn(assets,path)){
   const [type,s]=assets[path];
   return new Response(Uint8Array.from(atob(s),x=>x.charCodeAt(0)),{headers:{'Content-Type':type+(type.startsWith('text/')?'; charset=utf-8':''),'Cache-Control':'public, max-age=0, must-revalidate','X-Content-Type-Options':'nosniff'}})
  }
  if(path==='/robots.txt')return new Response('User-agent: *\nDisallow: /api/\nDisallow: /yonetim\nSitemap: '+url.origin+'/sitemap.xml',{headers:{'Content-Type':'text/plain'}});
  if(path==='/sitemap.xml')return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+publicPaths.map(p=>'<url><loc>'+url.origin+p+'</loc></url>').join('')+'</urlset>',{headers:{'Content-Type':'application/xml'}});
  if(path.startsWith('/api/auth/'))return await auth(req,env,url);
  let u=null,authDown=false;
  try{u=await visitor(req,env)}catch(e){
   if(path.startsWith('/api/'))throw e;
   authDown=true
  }
  if(path.startsWith('/api/'))return await api(req,env,u,url);
  return html(url,u?{name:u.name,admin:u.admin,uid:u.uid,...(path==='/hesabim'?{email:u.email,created:u.created}:{})}:null,authReady(env)&&!authDown)
 }catch(e){if(!e.status)console.error('İşlem tamamlanamadı.');return json({error:e.status?e.message:'İşlem tamamlanamadı. Lütfen tekrar dene.'},e.status||500)}
}}
