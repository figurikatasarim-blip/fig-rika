function renderJoin(el){
 el.innerHTML=`<section class="memberCard"><div class="memberVisual"><img src="/hero0.webp" alt=""><div><h2>Tasarımların bir arada.</h2><p>Favorilerini sakla, kuponunu kullan ve atölyeden gelen yanıtları takip et.</p></div></div><div class="memberContent stack"></div></section>`;
 const box=$('.memberContent',el);
 let email='',remember=false,accepted=false,timer;
 const report=err=>err.status?err.message:'Bağlantı kurulamadı. Lütfen tekrar dene.';
 function start(focus=false){
  clearInterval(timer);
  box.innerHTML=`<h2>Giriş yap veya üye ol</h2>
   <p>E-postana gelen 6 haneli kodu gir. İlk girişinde hesabın otomatik açılır.</p>
   <form class="stack" id="enterEmail" method="post">
    <label>E-posta adresin<input type="email" name="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="254" required placeholder="ad@ornek.com" value="${esc(email)}" ${emailEnabled?'':'disabled'}></label>
    <label class="checkbox"><input type="checkbox" name="remember" ${remember?'checked':''} ${emailEnabled?'':'disabled'}><span>Bu cihazda beni 30 gün hatırla</span></label>
    <label class="checkbox"><input type="checkbox" required name="accept" ${accepted?'checked':''} ${emailEnabled?'':'disabled'}><span><a href="/gizlilik" target="_blank" rel="noopener">Gizlilik ve üyelik bilgilerini</a> okudum.</span></label>
    <div role="alert" class="error"></div>
    <button class="btn" type="submit" ${emailEnabled?'':'disabled'}>Kod Gönder ${I.LogIn}</button>
   </form>
   ${!emailEnabled?`<div class="strip">${offline?'Bu dosyadan e-posta gönderilemez. Üyelik için sitenin yayında olması gerekir.':'E-posta ile giriş şu anda kullanılamıyor.'} <a href="${whatsLink('Merhaba Figürika, teklif almak istiyorum.')}" target="_blank" rel="noopener">WhatsApp’tan teklif iste</a></div>`:'<small>Şifre gerekmez. Giriş kodunu kimseyle paylaşma.</small>'}`;
  const form=$('#enterEmail',box);
  if(focus)form.elements.email.focus();
  form.onsubmit=e=>{
   e.preventDefault();if(!emailEnabled)return;
   const fields=form.elements;
   email=fields.email.value.trim();remember=fields.remember.checked;accepted=fields.accept.checked;
   return send(form)
  }
 }
 async function send(form){
  if(box.inert)return;
  const message=$('.error',box),button=$('button',form),label=button.innerHTML;
  box.inert=true;message.textContent='';button.textContent='Gönderiliyor…';
  try{
   const data=await api('auth/send',{email,remember,accept:accepted});
   if(!data.ticket)throw Error();
   verify(data)
  }catch(err){message.textContent=report(err);button.innerHTML=label}
  finally{box.inert=false;$('#emailCode',box)?.focus()}
 }
 function verify({ticket,expiresIn,retryAfter}){
  clearInterval(timer);
  box.innerHTML=`<h2>E-postanı kontrol et</h2><p><strong>${esc(email)}</strong> adresine tek kullanımlık kod gönderdik. Kod 5 dakika geçerli.</p>
   <form id="verifyCode" class="stack" method="post">
    <label>Giriş kodun<input type="text" id="emailCode" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" minlength="6" maxlength="6" required placeholder="000000"></label>
    <div role="alert" class="error"></div>
    <button class="btn" type="submit">Doğrula ve Giriş Yap ${I.Check}</button>
   </form>
   <small>İletiyi bulamadıysan spam klasörünü de kontrol et. Her kod için 5 deneme hakkın var.</small>
   <button type="button" id="resend" class="textBtn" disabled>Kodu tekrar gönder</button>
   <button type="button" id="switchEmail" class="textBtn">E-posta adresini değiştir</button>`;
  const form=$('#verifyCode',box),code=$('#emailCode',box),submit=$('button',form),again=$('#resend',box),message=$('.error',box);
  const at=Date.now();
  let remaining=5;
  function tick(){
   const age=Math.floor((Date.now()-at)/1000),wait=retryAfter-age;
   again.disabled=wait>0;again.textContent=wait>0?'Tekrar gönder ('+wait+' sn)':'Kodu tekrar gönder';
   if(age>=expiresIn){
    code.disabled=true;submit.disabled=true;message.textContent='Kodun süresi doldu. Yeni bir kod iste.';clearInterval(timer)
   }
  }
  timer=setInterval(tick,1000);tick();
  $('#switchEmail',box).onclick=()=>start(true);
  again.onclick=()=>send(form);
  form.onsubmit=async e=>{
   e.preventDefault();if(box.inert||submit.disabled)return;
   const label=submit.innerHTML;
   box.inert=true;submit.textContent='Kod doğrulanıyor…';message.textContent='';
   try{
    const data=await api('auth/verify',{ticket,code:code.value});
    if(!data.ok)throw Error();
    clearInterval(timer);code.value='';refreshAccounts();
    location.replace(pendingCart?'/sepet':'/hesabim')
   }catch(err){
    if(err.status===400)remaining--;
    message.textContent=remaining===0?'Deneme hakkın doldu. Yeni bir kod iste.':report(err);
    if(!remaining){code.disabled=true;submit.disabled=true}
    box.inert=false;submit.innerHTML=label;code.select()
   }
  }
 }
 start()
}
async function renderProfile(el){
 el.innerHTML=`<div class="split cartGrid"><section class="stack"><h2>Teklif taleplerim</h2><div id="history" class="stack" role="status">Taleplerin yükleniyor…</div></section>
  <aside class="panel stack">
   <div class="memberSummary"><h2 id="myName">${esc(user.name)||'Üyelik bilgilerim'}</h2><p>${esc(user.email)}</p><small>Üyelik tarihi · ${formatDay(user.created)}</small></div>
   <form class="stack" id="profile"><label>Ad soyad<input name="name" autocomplete="name" required minlength="2" maxlength="80" placeholder="Adını ekle" value="${esc(user.name)}"></label><button class="btn light">Adımı Kaydet</button><small role="status" id="profileState"></small></form>
   ${user.admin?'<a class="btn" href="/yonetim">Atölye Yönetimi</a>':''}
   <a class="btn light" href="/favoriler">${I.Heart}Favorilerim</a><a class="btn light" href="/sepet">${I.ShoppingBag}Teklif Sepetim</a>
   <button class="textBtn" id="signOut">${I.LogOut} Çıkış Yap</button><small role="alert" id="logoutError"></small>
  </aside></div>`;
 $('#profile').onsubmit=async e=>{
  e.preventDefault();const form=e.target,button=$('button',form);button.disabled=true;
  try{const {name}=await api('profile',{name:form.elements.name.value});$('#myName').textContent=name;form.elements.name.value=name;$('#profileState').textContent='Adın kaydedildi.'}
  catch(err){$('#profileState').textContent=err.message}finally{button.disabled=false}
 };
 $('#signOut').onclick=async e=>{
  const button=e.currentTarget;button.disabled=true;
  try{
   const result=await api('auth/logout',{});
   if(!result.ok)throw Error();
   try{localStorage.removeItem('fg.'+favKey)}catch{}
   if(!result.revoked)window.alert('Bu cihazdaki giriş bilgileri silindi. Oturumun sunucuda kapandığını doğrulayamadık.');
   refreshAccounts();location.replace('/hesabim')
  }catch{$('#logoutError').textContent='Çıkış tamamlanamadı. Bağlantını kontrol edip tekrar dene.';button.disabled=false}
 };
 const items=await api('requests');
 $('#history').innerHTML=items.length?items.map(r=>requestCard(r)).join(''):empty('İlk projenle başlayalım','Katalogdan bir ürün seç veya kendi modelin için teklif iste.','/3d-baski','3D Dosya Yükle','Inbox')
}
