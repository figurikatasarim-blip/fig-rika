const formatDay=n=>new Date(n).toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Istanbul'});
function requestCard(r,admin=false){
 const d=JSON.parse(r.details);
 return `<article class="panel request stack"><div class="row"><strong>${esc(r.id)}</strong><span class="strip">${esc(r.status)}</span></div><small>${formatDay(r.created)} · ${esc(d.delivery)}</small>
 ${admin?`<div class="row"><h3>${esc(r.fullname)}</h3><a href="tel:${esc(r.phone)}">${esc(r.phone)}</a></div>`:''}
 <ul>${d.items.map(x=>`<li><strong>${x.qty} × ${esc(x.title)}</strong><p>${esc(x.options)}</p>${x.file?`<a href="/api/file?id=${x.file}" download>${esc(x.filename)} · İndir</a>`:''}</li>`).join('')}</ul>
 ${d.note?`<p>${esc(d.note)}</p>`:''}${r.coupon?`<span class="strip">Kupon · ${esc(r.coupon)}</span>`:''}
 ${admin?`<form data-request="${r.id}" class="stack"><label>Durum<select name="status">${steps.map(s=>`<option ${s===r.status?'selected':''}>${s}</option>`).join('')}</select></label><label>Müşteriye yanıt<textarea maxlength="1600" name="reply" placeholder="Müşteri panelinde gösterilecek mesaj">${esc(r.reply)}</textarea></label><button class="btn">Güncelle</button></form>`:`${r.reply?`<div class="strip"><strong>Atölyenin yanıtı</strong><p>${esc(r.reply)}</p></div>`:''}<a href="${whatsLink('Merhaba, '+r.id+' numaralı talebim hakkında bilgi almak istiyorum.')}" target="_blank" rel="noopener">WhatsApp’ta Sor</a>`}</article>`
}
const account=$('#account'),admin=$('#admin');
async function panel(){
 const el=account||admin;
 if(!user){renderJoin(el);return}
 if(account){await renderProfile(account);return}
 if(!user.admin){el.innerHTML=empty('Yetkili hesap gerekli','Atölye yönetimi için yetkilendirilmiş hesabı kullan.','/hesabim','Hesabım','UserRound');return}
 let offset=0;
 async function loadAdmin(){
  const {list,more,coupons}=await api('admin/list?offset='+offset);
  admin.innerHTML=`<div class="split cartGrid"><div class="stack"><h2>Gelen talepler</h2>${list.map(r=>requestCard(r,true)).join('')||'<p>Henüz talep yok.</p>'}<div class="row">${offset?'<button class="btn light" id="backPage">Önceki</button>':''}${more?'<button class="btn light" id="morePage">Sonraki</button>':''}</div></div>
  <div class="panel stack"><h2>Kuponlar</h2><p>Kupon avantajı müşteriye ve teklif kaydına eklenir. Tutarı belirlerken indirimi sen uygularsın.</p><form class="stack" id="newCoupon"><label>Kupon kodu<input name="code" placeholder="Örn. ATOLYE" minlength="3" maxlength="32" required></label><label>Avantaj<input name="benefit" placeholder="Örn. %10 indirim" maxlength="150" required></label><label>Son kullanım tarihi<input name="until" type="date" required></label><button class="btn">Kaydet / Güncelle</button></form>
  ${coupons.map(c=>`<div class="row cartHead"><strong>${esc(c.code)}</strong><button type="button" data-rm="${esc(c.code)}" class="textBtn">Kaldır</button></div><p>${esc(c.benefit)} · ${formatDay(c.end_at)}</p>`).join('')}</div></div>`;
  const run=async(action,data)=>{try{await api('admin/'+action,data);toast('Kaydedildi.');await loadAdmin()}catch(err){toast(err.message)}};
  $('#newCoupon').onsubmit=e=>{e.preventDefault();run('coupon',Object.fromEntries(new FormData(e.target)))};
  $$('[data-rm]').forEach(b=>b.onclick=()=>{if(confirm('Bu kupon kaldırılsın mı?'))run('coupon',{code:b.dataset.rm,remove:true})});
  $$('[data-request]').forEach(f=>f.onsubmit=e=>{e.preventDefault();run('update',{id:f.dataset.request,...Object.fromEntries(new FormData(f))})});
  if($('#morePage'))$('#morePage').onclick=()=>{offset+=50;loadAdmin()};if($('#backPage'))$('#backPage').onclick=()=>{offset-=50;loadAdmin()}
 }
 await loadAdmin()
}
if(account||admin)panel().catch(e=>{toast(e.message);(document.querySelector('#history')||account||admin).innerHTML='<p>Bilgiler yüklenemedi. Lütfen tekrar dene.</p>'});
