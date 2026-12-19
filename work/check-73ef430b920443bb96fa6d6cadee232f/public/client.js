const $=(q,r=document)=>r.querySelector(q), $$=(q,r=document)=>Array.from(r.querySelectorAll(q));
const {user,emailEnabled,offline=false,products,icons:I,steps,searches}=JSON.parse($('#data').textContent);
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const read=(key,d=[])=>{try{return JSON.parse(localStorage.getItem('fg.'+key))??d}catch{return d}};
const save=(k,v)=>localStorage.setItem('fg.'+k,JSON.stringify(v));
const login=path=>path==='/sepet'?'/hesabim?devam=sepet':'/hesabim';
const pendingCart=new URLSearchParams(location.search).get('devam')==='sepet';
const memberButton=$('.memberNav');
if(memberButton&&user){memberButton.classList.add('active');memberButton.title='Hesabım'}
if(memberButton&&!user)memberButton.setAttribute('aria-label','Giriş yap veya üye ol');
window.addEventListener('pageshow',e=>{if(e.persisted&&!offline)location.reload()});
if(!offline)window.addEventListener('storage',e=>{if(e.key==='fg.accountChange')location.reload()});
function refreshAccounts(){try{save('accountChange',crypto.randomUUID())}catch{}}
let hideToast;
function toast(msg,cart=false){
 const el=$('#toast');el.innerHTML=esc(msg)+(cart?'<a href="/sepet">Sepete Git</a>':'');el.classList.add('show');clearTimeout(hideToast);hideToast=setTimeout(()=>el.classList.remove('show'),4500)
}
async function api(path,data){
 const headers=user?{'X-Account':user.uid}:{};
 const r=await fetch('/api/'+path,data==null?{headers}:{method:'POST',headers:{...headers,'X-Figurika':'1','Content-Type':'application/json'},body:JSON.stringify(data)});
 const result=await r.json().catch(()=>({}));if(!r.ok){
  const err=Error(result.error||'Lütfen yeniden dene.');err.status=r.status;throw err
 }
 return result
}
function closeNav(){
 $$('.navitem.open').forEach(el=>{el.classList.remove('open');$('button',el).setAttribute('aria-expanded',false)})
}
function mobile(on){$('nav').classList.toggle('open',on);$('.mobileToggle').setAttribute('aria-expanded',String(on))}
$$('.navtoggle').forEach(el=>el.onclick=()=>{const open=!el.parentNode.classList.contains('open');closeNav();el.parentNode.classList.toggle('open',open);el.setAttribute('aria-expanded',String(open))});
$('.mobileToggle').onclick=()=>mobile(!$('nav').classList.contains('open'));
document.addEventListener('click',ev=>{if(!ev.target.closest('nav,.mobileToggle')){mobile(false);closeNav()}});
document.onkeydown=ev=>{if(ev.key==='Escape'){closeNav();mobile(false)}};
const searchBox=$('#searchBox'),normalize=s=>s.toLocaleLowerCase('tr').replaceAll('ı','i').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function search(){
 const q=normalize($('#query').value.trim()).split(/\s+/);
 const items=searches.filter(([t,u,id,c])=>q.every(w=>normalize(t+' '+(c||'')+' '+u).includes(w)));
 $('#results').innerHTML=items.map(([title,url,n])=>`<a href="${url}">${n!=null?`<img alt="" src="/p${n}.webp" loading="lazy">`:I.Box}${esc(title)}</a>`).join('')||'<p>Sonuç bulunamadı. <a class="textBtn" href="/ozel-tasarim">Bize fikrini anlat</a></p>'
}
$('#search').onclick=()=>{searchBox.showModal();search();$('#query').focus()};
$('#query').oninput=search;
$('#query').onkeydown=e=>{if(e.key==='Enter')$('#results a')?.click()};
$('.close').onclick=()=>searchBox.close();searchBox.onclick=e=>{if(e.target===searchBox&&e.target.getBoundingClientRect().top>e.clientY)searchBox.close()};
if($('.hero')){
 let n=0,x=0;const slides=$$('.slide'),dots=$$('[data-slide]');
 const show=i=>{n=(i+slides.length)%slides.length;slides.forEach((s,k)=>{s.inert=k!==n;s.classList.toggle('active',k===n);dots[k].classList.toggle('active',k===n);dots[k].setAttribute('aria-pressed',String(k===n))})};
 $('#prev').onclick=()=>show(n-1);$('#next').onclick=()=>show(n+1);dots.forEach((d,i)=>d.onclick=()=>show(i));
 $('.hero').ontouchstart=e=>x=e.touches[0].clientX;$('.hero').ontouchend=e=>{let delta=x-e.changedTouches[0].clientX;if(Math.abs(delta)>55)show(n+Math.sign(delta))}
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a');if(!a||a.origin!==location.origin||a.target||a.download||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 e.preventDefault();document.body.classList.add('printing');setTimeout(()=>location.assign(a.href),230)
});
window.addEventListener('pageshow',()=>{document.body.classList.remove('printing');count()});
const basketKey=user?'basket.'+user.uid:'basket',draftKey=user?'draftKey.'+user.uid:'draftKey';
let basket=read(basketKey);
if(user){
 const guest=read('basket');
 if(guest.length){
  try{
   const joined=basket.concat(guest);
   save(basketKey,joined);save('basket',[]);save(draftKey,crypto.randomUUID());
   if(joined.length>30)toast('Sepette 30’dan fazla ürün var. Teklif için bazı ürünleri çıkarabilirsin.',true)
  }catch{toast('Bu cihazda sepet birleştirilemedi. Depolama iznini kontrol et.')}
 }
}
function count(){basket=read(basketKey);$('#count').textContent=basket.reduce((s,x)=>s+x.qty,0)}
count();
const empty=(title,t,link='/urunler',btn='Ürünleri Keşfet',ic='ShoppingBag')=>`<div class="empty">${I[ic]}<h2>${title}</h2><p>${t}</p><a class="btn" href="${link}">${btn}</a></div>`;
let favKey='favorites.'+(user?.uid||'guest'),favorites=read(favKey);
function showFavorites(){
 $$('[data-fav]').forEach(b=>{const yes=favorites.includes(+b.dataset.fav);b.setAttribute('aria-pressed',String(yes));b.setAttribute('aria-label',yes?'Favorilerden çıkar':'Favorilere ekle');if($('span',b))$('span',b).textContent=yes?'Favorilerden çıkar':'Favorilere ekle'});
 const list=$('#favlist');if(!list)return;
 list.classList.add('loaded');$$('[data-p]',list).forEach(card=>card.hidden=!favorites.includes(+card.dataset.p));
 $('#none')?.remove();if(!favorites.length)list.insertAdjacentHTML('beforeend','<div id="none">'+empty('Favorilerin henüz boş','Beğendiğin tasarımları kalp simgesiyle burada biriktir.','/urunler','Ürünleri Keşfet','Heart')+'</div>')
}
showFavorites();
let favWork=Promise.resolve();
if(user&&($('#favlist')||read('favorites.guest').length||read(favKey,null)===null))favWork=api('favorites').then(async ids=>{favorites=[...new Set([...ids,...read('favorites.guest')])];if(favorites.length!==ids.length)await api('favorites',{ids:favorites});save('favorites.guest',[]);save(favKey,favorites);showFavorites()}).catch(e=>toast(e.message));
$$('[data-fav]').forEach(b=>b.onclick=()=>{favWork=favWork.then(async()=>{
 const n=+b.dataset.fav;favorites=favorites.includes(n)?favorites.filter(i=>i!==n):[...favorites,n];showFavorites();save(favKey,favorites);if(user)await api('favorites',{ids:favorites})
}).catch(e=>toast(e.message))});
document.addEventListener('click',e=>{const b=e.target.closest('[data-n]');if(!b)return;const q=$('input',b.parentElement);q.value=Math.max(1,Math.min(9999,(Number(q.value)||0)+Number(b.dataset.n)));q.dispatchEvent(new Event('change',{bubbles:true}))});

if($('#partnerForm')){
 const form=$('#partnerForm');
 const active=$('nav a[href="/is-ortakligi"]');
 if(active)active.setAttribute('aria-current','page');
 $('#jumpPartner').onclick=()=>{
  form.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'});
  form.elements.brand.focus({preventScroll:true});
 };
 form.addEventListener('input',e=>e.target.setCustomValidity(''));
 form.onsubmit=e=>{
  e.preventDefault();
  for(const field of [form.elements.brand,form.elements.project]){
   if(!field.value.trim()){field.setCustomValidity('Lütfen bu alanı doldur.');field.reportValidity();return}
  }
  const value=key=>form.elements[key].value.trim();
  const lines=['Merhaba Figürika, iş ortaklığı için bilgi almak istiyorum.','',value('brand'),value('city')?'Şehir · '+value('city'):'','İş birliği · '+value('goal'),'Tahmini adet · '+value('amount'),'','Projem',value('project')];
  const url=whatsLink(lines.filter((line,i)=>i!==3||line).join('\n'));
  window.open(url,'_blank','noopener,noreferrer')
 };
}

