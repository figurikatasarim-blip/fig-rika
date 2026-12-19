const fs=require('node:fs');
function update(file,edits){
 let source=fs.readFileSync(file,'utf8');
 for(const [a,b] of edits){
  if(!source.includes(a))throw new Error(file+' missing '+a);
  source=source.replaceAll(a,b)
 }
 fs.writeFileSync(file,source)
}
update('src/site.js',[
 ['<img src="/mark.svg" alt="" width="43" height="47">FİGÜRİKA','<img src="/figurika-logo.webp" alt="Figürika" width="160" height="70">'],
 ["['Blog','/blog'],['İletişim','/iletisim']","['Blog','/blog'],['İş Ortaklığı','/is-ortakligi'],['İletişim','/iletisim']"],
 ["['/blog','Blog ve rehberler'],","['/blog','Blog ve rehberler'],['/is-ortakligi','İş Ortaklığı'],"]
]);
update('src/pages.js',[
 [" if(path==='/')return", " if(path==='/is-ortakligi')return [partnerTitle,inner('İş Ortaklığı',partnerPage()),partnerDescription];\n if(path==='/')return"],
 ["'/ozel-tasarim','/blog','/sss'", "'/ozel-tasarim','/blog','/is-ortakligi','/sss'"],
 ["['Özel Tasarım İste','/ozel-tasarim'],...products", "['Özel Tasarım İste','/ozel-tasarim'],['İş Ortaklığı · Fason 3D Baskı ve Toptan Üretim','/is-ortakligi'],...products"],
 ['image=url.origin+(products.find','image=url.origin+(path==="/is-ortakligi"?"/ortaklik.webp":products.find'],
 ['<link rel="icon" href="/mark.svg">','<link rel="icon" type="image/webp" href="/figurika-logo.webp">'],
 ['telephone:"+905300690618",url:url.origin,image,address:', 'telephone:"+905300690618",url:url.origin,logo:url.origin+"/figurika-logo.webp",image,address:']
]);
update('build.mjs',[["'src/site.js','src/pages.js'","'src/site.js','src/partner.js','src/pages.js'"]]);
update('README.md',[['altı rehber içerir.','altı rehber ve iş ortaklığı sayfası içerir.'],['## Kaynak dosyaları','## İş ortaklığı\n\nBlog ile İletişim arasındaki İş Ortaklığı sayfası /is-ortakligi adresindedir. Başvuru alanı ziyaretçinin WhatsApp uygulamasında düzenlenebilir bir mesaj hazırlar. Mesajı ziyaretçi gönderir. Bu form teklif sepetinden bağımsızdır ve yönetim paneline kayıt açmaz.\n\nÜst menü ve alt bilgide public/figurika-logo.webp kullanılır. Görsel, iletilen logonun şeffaf zeminli yeniden oluşturulmuş bir sürümüdür. Orijinal dosyayı aynı adla koyup derleme komutunu çalıştırarak değiştirebilirsin. public/ortaklik.webp temsili bir üretim görselidir.\n\n## Kaynak dosyaları']]);
