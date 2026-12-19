const fs=require('node:fs')
function change(file,fn){const input=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n'),output=fn(input);if(input===output)throw Error('Nothing changed in '+file);fs.writeFileSync(file,output)}
change('build.mjs',s=>s.replaceAll("'src/api.js'","'src/membership.js','src/api.js'").replace("'public/client.js','public/viewer.js'", "'public/client.js','public/panel.js','public/basket.js','public/viewer.js'"));
change('src/api.js',s=>s.replace(/function visitor\(req,env\)\{[\s\S]+?\n\}\n/,'').replace('const u=visitor(req,env);',`if(path.startsWith('/api/auth/'))return await auth(req,env,url);
  let u=null,authDown=false;
  try{u=await visitor(req,env)}catch(e){
   if(path.startsWith('/api/'))throw e;
   authDown=true
  }`)
 .replace('return html(url,u?{name:u.name,admin:u.admin,uid:u.uid}:null)',`return html(url,u?{name:u.name,admin:u.admin,uid:u.uid,...(path==='/hesabim'?{email:u.email,created:u.created}:{})}:null,authReady(env)&&!authDown)`)
 .replace(" if(path==='favorites'){",` if(path==='profile'&&post){
  const name=displayName(b.name);
  await sql('UPDATE members SET display_name=? WHERE owner=?',name,uid).run();
  return json({name})
 }
 if(path==='favorites'){`)
 .replace("const b=post?await req.json():{};","const b=post?await req.json().catch(()=>null):{};check(b&&typeof b==='object');")
 .replace('console.error(e.message)',"console.error('İşlem tamamlanamadı.')"));
change('src/site.js',s=>s.replace('class="square" href="/hesabim" aria-label="Hesabım"','class="square memberNav" href="/hesabim" title="Giriş yap veya üye ol" aria-label="Hesabım"').replace('<a class="mob" href="/favoriler">','<a class="mob" href="/hesabim">Hesabım</a><a class="mob" href="/favoriler">').replace("['/hesabim','Hesabım']","['/hesabim','Hesabım ve Üyelik']"));
change('src/pages.js',s=>s.replace('function html(url,user){','function html(url,user,emailEnabled=false){').replace('const data={user,searches','const data={user,emailEnabled,searches')
 .replace('<h2>Önizleme ve sepet</h2>',`<h2>Üyelik ve oturum</h2><p>Giriş kodunu göndermek ve doğrulamak için e-posta adresini kimlik doğrulama sağlayıcımız Stytch ile paylaşırız. Kodunu ilk kez doğruladığında üyeliğin otomatik açılır. E-posta adresini yalnızca hesap işlemleri için kullanırız. Kimlik numaran, üyelik tarihin ve istersen eklediğin adın hesabına bağlanır.</p><p>Figürika şifre istemez. Oturum çerezi, hesabını her sayfada yeniden doğrulama kodu girmeden kullanmanı sağlar. Beni hatırla seçeneğiyle bu cihazda 30 güne kadar oturum açabilirsin. Bu seçeneği kullanmazsan oturum en fazla 8 saat sürer. Ortak cihazlarda işin bitince Hesabım bölümünden çıkış yap.</p><h2>Önizleme ve sepet</h2>`)
 .replace("['İletişim ve adres','/iletisim']","['Giriş yap veya üye ol','/hesabim'],['İletişim ve adres','/iletisim']"));
change('src/catalog.js',s=>s.replace('["Kuponumu nasıl kullanırım?",','["Nasıl üye olurum?","Hesabım bölümünde e-posta adresini yaz ve gelen altı haneli kodu beş dakika içinde gir. İlk doğrulamada üyeliğin otomatik açılır. Sonraki girişlerde aynı e-posta adresini kullan."],\n["Kuponumu nasıl kullanırım?",'));
change('public/client.js',s=>s.replace('const {user,products','const {user,emailEnabled,offline=false,products')
 .replace("const login=path=>'/signin-with-chatgpt?return_to='+encodeURIComponent(path);",`const login=path=>path==='/sepet'?'/hesabim?devam=sepet':'/hesabim';
const pendingCart=new URLSearchParams(location.search).get('devam')==='sepet';
const memberButton=$('.memberNav');
if(memberButton&&user){memberButton.classList.add('active');memberButton.title='Hesabım'}
if(memberButton&&!user)memberButton.setAttribute('aria-label','Giriş yap veya üye ol');
window.addEventListener('pageshow',e=>{if(e.persisted&&!offline)location.reload()});`)
 .replace("const result=await r.json();if(!r.ok)throw Error(result.error||'Lütfen yeniden dene.');return result",`const result=await r.json().catch(()=>({}));if(!r.ok){
  const err=Error(result.error||'Lütfen yeniden dene.');err.status=r.status;throw err
 }
 return result`)
 .replace('if(user)favWork=',"if(user&&($('#favlist')||read('favorites.guest').length||read(favKey,null)===null))favWork=")
 .replace("save(favKey,favorites);if(user)await api('favorites',{ids:favorites})","save(favKey,favorites);if(user)await api('favorites',{ids:favorites})"));
change('public/basket.js',s=>s.replaceAll('target="_top" ','').replace('Giriş Yap ve Teklif İste','Giriş Yap veya Üye Ol').replace('Dosyalarla birlikte göndermek ve talebini takip etmek için ChatGPT hesabınla giriş yap.','Dosyanı iletmek ve talebini takip etmek için e-postana gelen kodla giriş yap.').replace('if(cart)renderCart();','if(cart)renderCart();'));
change('public/panel.js',s=>s.replace(/ if\(!user\)\{[\s\S]*? if\(!user.admin\)/,` if(!user){renderJoin(el);return}
 if(account){await renderProfile(account);return}
 if(!user.admin)`));
change('local.mjs',s=>s.replace("ADMIN_EMAIL:'studio@localhost.test'","ADMIN_EMAIL:process.env.ADMIN_EMAIL||'studio@localhost.test',STYTCH_PROJECT_ID:process.env.STYTCH_PROJECT_ID,STYTCH_SECRET:process.env.STYTCH_SECRET")
 .replace("Buffer.from(b)","Buffer.from(await new Response(b).arrayBuffer())"));
change('server.mjs',s=>s.replace(/ if\(url\.pathname==='\/signin-with-chatgpt'[\s\S]*? let body=/," let body="));
change('public/shop.css',s=>s+'\n'+fs.readFileSync('work/account-layout.css','utf8')+'\n');

