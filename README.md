# FİGÜRİKA | 3D Baskı ve Tasarım Merkezi

Bu proje fiyat yayımlamadan teklif toplayan Türkçe bir mağazadır. 24 ürün, altı kategori, yedi hizmet, altı rehber ve iş ortaklığı sayfası içerir. Ürün görselleri tasarım örnekleridir. Boyut ve renk seçenekleri teklif talebinde tercih olarak kullanılır. Katalogdaki ürünler, örnek boyutlar ve üretim seçenekleri işletme tarafından doğrulanmalıdır.

## Önizleme

Figurika-Onizleme.html dosyasını güncel bir tarayıcıda aç. Arama, favoriler, sepet, model önizleme ve ürün seçeneklerini deneyebilirsin. Hesabım sayfası üyelik ekranını gösterir. İndirilen dosyadan üyelik açılmaz, kod gönderilmez ve yönetim paneline girilemez. WhatsApp ve harita bağlantıları gerçek hizmetleri açar. HTML önizlemesini üretim sunucusu olarak kullanma.

## İş ortaklığı

Blog ile İletişim arasındaki İş Ortaklığı sayfası /is-ortakligi adresindedir. Başvuru alanı ziyaretçinin WhatsApp uygulamasında düzenlenebilir bir mesaj hazırlar. Mesajı ziyaretçi gönderir. Bu form teklif sepetinden bağımsızdır ve yönetim paneline kayıt açmaz.

Üst menü ve alt bilgide public/figurika-logo.webp kullanılır. Görsel, iletilen logonun şeffaf zeminli yeniden oluşturulmuş bir sürümüdür. Orijinal dosyayı aynı adla koyup derleme komutunu çalıştırarak değiştirebilirsin. public/ortaklik.webp temsili bir üretim görselidir.

## Kaynak dosyaları

- src/catalog.js içinde ürünleri, rehberleri, adresi ve hizmetleri düzenleyebilirsin. Ürün numaraları public/p0.webp ile public/p23.webp dosyalarına karşılık gelir. Mevcut ürünlerin sırasını koru.
- src/site.js ve src/pages.js sayfaları sunucuda hazırlar. public/style.css ile public/shop.css görsel düzeni belirler.
- public/client.js, basket.js, account.js ve panel.js birlikte çalışır. viewer.js ve parser.js yalnızca 3D dosya sayfasında yüklenir.
- src/api.js hesap, kupon, talep, yetki ve dosya işlemlerini barındırır. src/membership.js doğrulama hizmetini çağırır. drizzle/0000_figurika.sql temel şemayı, drizzle/0001_members.sql üyelik ve giriş sınırlarını tanımlar.
- build.mjs sunucu modülünü ve varlıkları paketler. preview.mjs bağımsız HTML dosyası üretir.
- Yerel sunucu ve testlerde kullanılan kimlikler üretim paketine dahil edilmez.

## Yerel çalışma

Node.js 24 ile proje dizininde aşağıdaki komutlar çalışır. Ek paket kurulumu gerekmez.

```sh
node build.mjs
node --test tests/site.test.mjs tests/partnership.test.mjs tests/membership.test.mjs
node preview.mjs
node server.mjs
```

Yerel adres http://127.0.0.1:4786/ olarak ayarlanmıştır. Yerelde gerçek hizmet anahtarı kullanma. Testler e-posta sağlayıcısının yanıtlarını bellekte üretir. Kod göndermez ve canlı veriye erişmez. Yerel test verileri work dizinindedir. Değişikliklerden sonra node build.mjs komutunu tekrarla. Yerel sunucuyu internete açma.

## Sunucu ve hesaplar

Sunucu çıktısı dist/server/index.js dosyasıdır. Üretim ortamı Sites üzerinde Cloudflare Workers kullanır. DB adıyla D1, BUCKET adıyla özel R2 ve ADMIN_EMAIL adıyla sunucuda saklanan yönetici e-postası gerekir. .openai/hosting.json kayıtlı proje kimliğini korur. Yayın sırasında drizzle dizinindeki SQL geçişleri uygulanır.

### E-postayla otomatik üyelik

1. https://stytch.com/dashboard üzerinden mağaza için ayrı bir Consumer projesi oluştur. Live ortamını ve e-posta ile tek kullanımlık kod gönderimini etkinleştir. E-posta şablonunu, gönderen adını ve Türkçe metni doğrula. Sağlayıcının canlı gönderim adımlarını tamamla.
2. Barındırma panelinin sunucuya özel gizli ayarlarında STYTCH_PROJECT_ID ve STYTCH_SECRET adlarını aynı Live projesinin kimliği ve gizli anahtarıyla tanımla. ADMIN_EMAIL yalnızca işletme sahibinin gelen kutusuna erişebildiği adres olmalı. Anahtarları kaynak dosyalarına, tarayıcıya veya sohbet mesajına yazma.
3. DB ve BUCKET bağlantılarını, SQL geçişlerini ve HTTPS erişimini doğrula. Sunucunun https://api.stytch.com adresine erişimi olmalı. Anahtarlar tanımlı olmadığında kod gönderme kapalıdır. Katalog, model önizleme ve WhatsApp üzerinden iletişim kullanılabilir.
4. Hesabım ekranına bir adres yazıp kutuyu işaretle. E-postadaki 6 haneli kodla ilk girişte hesap otomatik açılır. Tekrar giriş aynı hesapla devam eder. Üye dilerse adını sonradan kaydedebilir. Yönetim bağlantısı yalnızca ADMIN_EMAIL adresi doğrulanmış hesaba gösterilir. Müşteri kayıtlarını tek tek onaylaman gerekmez.

Kod 5 dakika geçerlidir. Aynı adrese yeni kod için en az 60 saniye beklenir. Kod başına en çok 5 denemeye ve adres başına bir saat içinde 6 gönderime izin verilir. Daha sıkı sağlayıcı sınırları uygulanabilir. Giriş kodu site veritabanına yazılmaz. Varsayılan oturum en çok 8 saat, Beni hatırla seçilirse en çok 30 gün sürer. Oturum bilgisini Stytch yönetir. Bu bilgi tarayıcıya yalnızca HTTPS üzerinden HttpOnly çereziyle iletilir. Çıkışta hizmetten oturumun iptali istenir ve yerel çerez silinir.

Ortak bilgisayardaki kullanıcıların taslak sepetleri hesaplarına göre ayrılır. Giriş öncesi sepet aynı tarayıcıda giriş yapan hesaba eklenir. Taslak ve gönderilmemiş dosyalar tarayıcıda kalabilir. Paylaşılan cihazda hassas dosyaları sepetten kaldır. Erişim veya silme taleplerinde hem Stytch kaydını hem uygulama veritabanındaki kayıtları ve dosya deposundaki ekleri gözden geçir.

Kullanıcı işlem yapmadığında sunucuda bir bağlantı açık tutulmaz. Kod ekranındaki sayaç cihazda çalışır. Hizmet planlarını, etkin kullanıcıları ve dosya depolama miktarını https://stytch.com/pricing ile https://learn.chatgpt.com/docs/sites/usage-and-cost üzerinden takip et.

Hesap açmadan WhatsApp üzerinden mesaj hazırlanabilir. Bu yolda dosyalar otomatik gönderilmez. Hesapla gelen talep, dosya ve durumlar müşteri paneline bağlanır. Yönetici Hesabım > Atölye Yönetimi üzerinden talebi açar, ekleri indirir ve yanıt yazar. Yanıtlar panelde görüntülenir. Teklif yanıtları için otomatik SMS veya e-posta gönderilmez.

Kod, avantaj açıklaması ve son gün girilerek kupon tanımlanır. Aynı kod yeniden kaydedilirse güncellenir. İndirim, teklif hazırlanırken elle uygulanır. Ödeme veya kart alanı yoktur. Sanal POS seçildiğinde onaylı teklife bağlı 3D Secure akışı ayrıca bağlanmalıdır.

## Dosya sınırları

STL ve OBJ milimetre olarak yorumlanır. 3MF için tek model belgesi, dahili bileşenler ve temel dönüşümler desteklenir. Harici nesne başvuruları içeren 3MF projelerini birleştirilmiş STL olarak aktar. Sınırlar model başına 40 MB, 900 bin üçgen ve açılmış 3MF model belgesi için 16 MB'tır. Fotoğraflar JPEG, PNG veya WebP biçiminde en fazla 10 MB olabilir. Hesap başına günlük dosya toplamı 250 MB, talep sayısı 60 ile sınırlıdır. Önizleme dilimleme veya baskıya uygunluk garantisi vermez.

## Canlıya geçiş

1. Kaynakları kayıtlı Sites projesine aktar, gizli sunucu ayarlarını tanımla, özel sürümü dağıt ve yöneticinin kendi adresine gelen gerçek kod ile yönetim yetkisini doğrula. İkinci bir müşteri hesabıyla küçük bir dosya ve kupon deneyerek teklif akışını kontrol et.
2. İşletme ürünleri, iletişim bilgileri, fotoğraflar, kişisel veri saklama süresi, silme süreci ve aydınlatma metnini doğruladıktan sonra ziyaretçi erişimini site sahibinin onayıyla aç. Müşterinin yalnızca e-posta kodu kullanabilmesi için mağaza sayfaları herkese açık olmalıdır. Özel sürümlerde platformun kendi erişim denetimi de uygulanır. Mevcut gizlilik sayfası işleyiş açıklamasıdır. Otomatik veri silme görevi tanımlanmamıştır.
3. Hedef alan adı figürika.com, teknik yazımı xn--figrika-p2a.com. Alan adını yayımlanan projeye ekle. Vercel DNS alanına yalnızca barındırma hizmetinin bu proje için verdiği hedefleri ve doğrulama kayıtlarını uygula. Mevcut e-posta kayıtlarını koru. HTTPS doğrulamasından sonra alan adıyla üyelik ve teklif akışını ve /sitemap.xml adresini tekrar kontrol et.

İkonların lisansı public/lucide.txt içinde yer alır.

