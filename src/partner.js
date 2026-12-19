const partnerTitle='3D Baskı İş Ortaklığı ve Fason Üretim | Figürika';
const partnerDescription='Kendi markanla 3D baskı ürünleri satmak için Figürika ile iş ortağı ol. Ankara’daki atölyemizde tasarımdan numuneye, küçük serilerden toplu üretime kadar birlikte çalışalım.';
const partnerGroups=[
 ['Store','Yeni bir marka kuruyorum','Mağazanda satmak istediğin ürünü bir fotoğrafla veya çizimle anlat. İlk numuneyi birlikte planlayalım.','Özel tasarım iste','/ozel-tasarim'],
 ['Palette','Mağazam için ürün arıyorum','Rafına uygun figürleri, boyama kitlerini ve hediyelikleri seç. Hangi modellerden kaç adet istediğini birlikte belirleyelim.','Kataloğu incele','/urunler'],
 ['Printer','Siparişlerime yetişemiyorum','Hazır modelini, baskı ayarlarını ve teslim hedefini paylaş. Üretimin hangi kısmını üstlenebileceğimizi değerlendirelim.','3D dosya yükle','/3d-baski']
];
const partnerFaq=[
 ['Yazıcım veya hazır 3D dosyam olmadan başlayabilir miyim?','Evet. Ürün fikrini, yaklaşık boyutunu ve kime satmak istediğini anlatman yeterli. Katalogdan bir tasarım seçebilir veya modelleme desteği isteyebilirsin.'],
 ['İlk aşamada kaç ürün yaptırmalıyım?','Henüz adet belirlemediysen numune isteyerek başlayabilirsin. Üretim adedini modelin boyutuna, renklerine ve satış planına göre birlikte değerlendiririz.'],
 ['Kendi markamın logosu kullanılabilir mi?','Markanı veya kullanma iznin olan logoyu paylaş. Yazı büyüklüğünü, renk ayrımını ve yüzeye yerleşimini numune üzerinden inceleyelim.'],
 ['Teklif ve teslim tarihi nasıl belirlenir?','Ürünün ölçüsü, baskı süresi, malzeme, renk sayısı ve adet üzerinden çalışırız. Hedef tarihini de paylaşırsan atölyenin üretim planını kontrol ederek sana dönüş yaparız.']
];
const partnerPage=()=>`
 <section class="partnerHero">
  <div class="partnerIntro">
   <div class="over"><i></i>3D Baskı İş Ortaklığı</div>
   <h1>Sen sat,<br><em>biz üretelim.</em></h1>
   <p>3D baskı ürünleri satmak istiyor ama üretime nereden başlayacağını mı düşünüyorsun?</p>
   <p>Yazıcı yatırımı yapmadan kendi koleksiyonunu oluşturabilirsin. Ankara’daki atölyemizde ilk numuneden seri üretime kadar birlikte çalışalım.</p>
   <div class="row"><button type="button" class="btn" id="jumpPartner">${icon('MessageCircle',20)}İş Ortağı Ol</button>${button('/urunler','Ürünleri İncele','','light')}</div>
  </div>
  <div class="batch"><img src="/ortaklik.webp" alt="3D yazıcıların önünde farklı renklerde üretilmiş tilki figürleri" fetchpriority="high"></div>
 </section>
 <section class="section">
  ${sectionHead('Nasıl birlikte çalışabiliriz?')}
  <div class="serviceList partners">${partnerGroups.map(([ic,title,copy,cta,url])=>`<a href="${url}">${icon(ic,30)}<h3>${title}</h3><p>${copy}</p><span>${cta}</span></a>`).join('')}</div>
 </section>
 <section class="section partnership" id="is-ortagi-ol">
  <div class="partnerSteps">
   <span class="kicker">Figürika ile üret</span>
   <h2>İlk ürünü birlikte planlayalım.</h2>
   ${[['PencilRuler','Fikrini anlat','Ürünün kimin için olduğunu ve hangi ayrıntıların önemli olduğunu paylaş.'],['Box','Numuneyi değerlendir','Ölçüleri, renkleri ve yüzey detaylarını ilk örnek üzerinde kontrol edelim.'],['Boxes','Üretimi planla','Numuneyi onayladıktan sonra adet, teslim takvimi ve tekrar siparişlerini birlikte netleştirelim.']].map(([ic,h,p])=>`<div class="step">${icon(ic,24)}<div><h3>${h}</h3><p>${p}</p></div></div>`).join('')}
   <a href="tel:+905300690618">${icon('Phone',19)}${phone}</a>
  </div>
  <form id="partnerForm" class="stack panel">
   <h2>İş ortaklığı başvurusu</h2>
   <label>Adın veya marka adın<input name="brand" autocomplete="organization" maxlength="85" placeholder="Sana nasıl hitap edelim?" required></label>
   ${select('goal','Hangi konuda destek istiyorsun?',['Kendi markam için üretim','Katalogdan toptan ürün alımı','Fason 3D baskı desteği','Tasarım ve numune','Diğer'])}
   <div class="twins">${select('amount','Tahmini adet',['Henüz belli değil','Önce numune','1–25 adet','26–100 adet','101–500 adet','500 adetten fazla'])}<label>Şehir (isteğe bağlı)<input name="city" autocomplete="address-level1" maxlength="50" placeholder="Örn. Ankara"></label></div>
   <label>Ne üretmek istiyorsun?<textarea name="project" required maxlength="550" placeholder="Örn. Atölyemdeki etkinlik için 50 adet dinozor boyama kiti istiyorum."></textarea></label>
   <button type="submit" class="btn">${icon('MessageCircle',20)}WhatsApp’ta Mesajı Hazırla</button>
   <small>Bilgilerinle bir WhatsApp mesajı açılır. Başvurunun bize ulaşması için mesajı orada gönder. Görsel veya model dosyanı sohbete ekleyebilirsin.</small>
  </form>
 </section>
 <section class="section">${sectionHead('İş ortaklığı hakkında merak edilenler')}
 <div class="faq">${partnerFaq.map(([q,a])=>`<details><summary>${q}${icon('Plus')}</summary><p>${a}</p></details>`).join('')}</div></section>`;
