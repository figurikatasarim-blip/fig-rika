function localFile(key,action='get',file){
 return new Promise((resolve,reject)=>{
  let dbReq=indexedDB.open('figurika-attachments',1);
  dbReq.onupgradeneeded=()=>dbReq.result.createObjectStore('files');
  dbReq.onerror=()=>reject(Error('Dosya alanı açılamadı.'));
  dbReq.onsuccess=()=>{const db=dbReq.result,tx=db.transaction('files',action==='get'?'readonly':'readwrite'),st=tx.objectStore('files'),r=action==='put'?st.put(file,key):st[action](key);
   tx.oncomplete=()=>{resolve(r.result);db.close()};tx.onabort=()=>reject(Error('Tarayıcıda dosya için boş alan yok.'))}
 })
}
const updateBasket=()=>{save(basketKey,basket);save(draftKey,crypto.randomUUID());count()};
let studio=null;
const itemForm=$('#product')||$('#custom');
if($('#custom'))import('/viewer.js').then(m=>studio=m.setup(toast)).catch(()=>toast('Önizleme açılamadı. Sayfayı yenile.'));
if($('.photo'))$('.photo input').onchange=e=>{
 const file=e.target.files[0];if(!file)return;
 if(file.size>10485760||!/[.](png|jpe?g|webp)$/i.test(file.name)){toast('En fazla 10 MB boyutunda JPG, PNG veya WebP seç.');e.target.value='';$('#previewPhoto').hidden=true;return}
 const img=$('#previewPhoto');img.src=URL.createObjectURL(file);img.hidden=false;$('.photo span').textContent=file.name
};
if(itemForm)itemForm.onsubmit=async e=>{
 e.preventDefault();const f=itemForm,info=Object.fromEntries(new FormData(f)),id=f.id==='custom'?-1:Number(f.dataset.id);
 const file=id===-1?studio?.file:info.photo?.size?info.photo:null;
 if(id===-1&&!file)return toast('Önce kendi model dosyanı seç.');
 if(id===-2&&!file&&!info.note.trim())return toast('Bir görsel ekle veya fikrini tarif et.');
 count();if(basket.length>=30)return toast('Tek teklife en fazla 30 farklı ürün eklenebilir.');
 const details=[info.size,info.color,info.material,info.layer,info.fill?'Dolgu '+info.fill:null,info.scale?'Ölçek %'+info.scale:null,studio?.dimensions,info.note.trim()].filter(Boolean).join(' · ');
 const key=crypto.randomUUID(),btn=$('[type=submit]',f);btn.disabled=true;
 try{
  if(file)await localFile(key,'put',file);
  basket.push({id,qty:+info.qty,options:details,file:file?key:null,filename:file?.name||''});updateBasket();
  toast('Teklif sepetine eklendi.',true)
 }catch(e){toast(e.message)}finally{btn.disabled=false}
};
const titleOf=x=>products[x.id]?.title||(x.id===-1?'3D Baskı':'Özel Tasarım');
const whatsLink=t=>'https://wa.me/905300690618?text='+encodeURIComponent(t);
const cart=$('#cart');
let coupon=null;
function renderCart(){
 count();
 if(!basket.length){cart.innerHTML=empty('Sepetin henüz boş','Beğendiğin bir ürünü seç veya kendi modelini yükle.');return}
 const brief='Merhaba Figürika, teklif almak istiyorum.\n'+basket.map(x=>x.qty+' × '+titleOf(x)+' · '+x.options+(x.filename?' · Ek dosya: '+x.filename:'')).join('\n');
 const wa=`<a href="${whatsLink(brief.slice(0,2600))}" target="_blank" rel="noopener" class="btn light">${I.MessageCircle}WhatsApp ile Teklif İste</a><small>Mesajı WhatsApp’ta onayla. Dosya ve fotoğrafları sohbete ayrıca ekle.${brief.length>2600?' Uzun notlarının devamını da mesaja eklemelisin.':''}</small>`;
 const formState=$('#request')?Object.fromEntries(new FormData($('#request'))):{};
 cart.innerHTML=`<div class="split cartGrid"><div><div class="row cartHead"><h2>Ürünler (${basket.length})</h2><a href="/urunler" class="textBtn">Ürün Ekle</a></div>
 ${basket.map((x,i)=>`<div class="cartItem" data-index="${i}">${products[x.id]?`<img class="itemImg" alt="" src="${products[x.id].img}">`:I.FileBox}<div class="stack"><h3>${titleOf(x)}</h3><small>${esc(x.options)} ${esc(x.filename)}</small><div class="row"><div class="qty"><button type="button" data-n="-1" aria-label="Azalt">${I.Minus}</button><input type="number" min="1" max="9999" value="${x.qty}" aria-label="Adet"><button type="button" data-n="1" aria-label="Artır">${I.Plus}</button></div><button class="square remove" aria-label="Sepetten çıkar">${I.Trash2}</button></div></div></div>`).join('')}
 <div class="strip sectionSmall">${user?`<form id="coupon" class="stack"><label>Kupon kodu<div class="row"><input name="code" type="text" maxlength="32" value="${esc(coupon?.code)}" placeholder="Kuponunu gir" required><button class="btn">Uygula</button></div></label><div id="benefit" aria-live="polite">${esc(coupon?.benefit)}</div></form>`:`Kupon kullanmak için <a href="${login('/sepet')}">giriş yap</a>.`}</div></div>
 <div class="panel stack summary"><h2>Teklif iste</h2><p>Atölyemiz ölçü, renk ve adet bilgilerini inceleyip sana ulaşacak. Bu adımda ödeme alınmaz.</p>
 ${user?`<form id="request" class="stack"><label>Ad soyad<input name="name" autocomplete="name" required minlength="2" maxlength="90" value="${esc(formState.name??user.name)}"></label><label>Telefon<input type="tel" required name="phone" autocomplete="tel" maxlength="25" placeholder="05XX XXX XX XX" value="${esc(formState.phone)}"></label><label>Teslim tercihi<select name="delivery"><option>Atölyeden teslim</option><option>Kargo</option><option>Henüz karar vermedim</option></select></label><label>Ek not<textarea name="note" maxlength="800" placeholder="Teslim şehri, hedef tarih veya isteklerin…">${esc(formState.note)}</textarea></label>
 <label class="checkbox"><input type="checkbox" required><span>Talebimin ve eklerimin teklif için Figürika’ya iletilmesini istiyorum.</span></label><small><a href="/gizlilik" target="_blank">Gizlilik ve dosya bilgileri</a></small>
 <button class="btn" id="send">Teklif Talebini Gönder</button><small id="state" role="status"></small></form>`:`<a href="${login('/sepet')}" class="btn">Giriş Yap veya Üye Ol</a><small>Dosyanı iletmek ve talebini takip etmek için e-postana gelen kodla giriş yap. Üyeliksiz talep için WhatsApp’ı kullan.</small>`}${wa}</div></div>`;
 $$('.cartItem').forEach(el=>{const idx=+el.dataset.index;
  $('input',el).onchange=e=>{basket[idx].qty=e.target.value=Math.min(9999,Math.max(1,Math.round(e.target.value)||1));updateBasket()};
  $('.remove',el).onclick=()=>{const [item]=basket.splice(idx,1);if(item.file)localFile(item.file,'delete');updateBasket();renderCart()}
 });
 if(!user)return;
 if(formState.delivery)$('#request select').value=formState.delivery;
 $('#coupon').onsubmit=async e=>{
  e.preventDefault();coupon=null;const input=$('#coupon input');
  try{coupon=await api('coupon',{code:input.value});input.value=coupon.code;$('#benefit').textContent=coupon.benefit;toast('Kupon eklendi.')}catch(err){$('#benefit').textContent=err.message}
 };
 $('#coupon input').oninput=()=>{coupon=null;$('#benefit').textContent=''};
 $('#request').onsubmit=async e=>{
  e.preventDefault();const data=Object.fromEntries(new FormData(e.target)),state=$('#state');
  if(data.phone.replace(/\D/g,'').length<10){state.textContent='Telefon numaranı alan kodu ile birlikte gir.';return}
  if(basket.length>30){state.textContent='Bir talepte en fazla 30 farklı ürün olabilir.';return}
  const key=read(draftKey,crypto.randomUUID());save(draftKey,key);
  cart.inert=true;
  try{
   for(const [i,x] of basket.entries())if(x.file){
    const file=await localFile(x.file);if(!file)throw Error('Dosya bulunamadı. Ürünü sepetten çıkarıp yeniden ekle.');
    state.textContent='Dosya yükleniyor · '+file.name;
    const r=await fetch('/api/file?name='+encodeURIComponent(file.name)+'&id='+x.file,{method:'POST',body:file,headers:{'X-Figurika':'1','X-Account':user.uid}});if(!r.ok)throw Error((await r.json()).error)
   }
   state.textContent='Talep iletiliyor…';
   const {id}=await api('requests',{...data,key,items:basket,coupon:coupon?.code});
   basket.forEach(x=>x.file&&localFile(x.file,'delete').catch(()=>{}));basket=[];updateBasket();
   cart.innerHTML=empty('Teklif talebin alındı','Talep numaran '+id+'. Yanıtı hesabından takip edebilirsin.','/hesabim','Taleplerimi Gör','CircleCheck');window.scrollTo(0,0)
  }catch(err){state.textContent=err.message;toast('Gönderilemedi. '+err.message)}finally{cart.inert=false}
 }
}
if(cart)renderCart();
