import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import app from '../dist/server/index.js';

const page=async path=>app.fetch(new Request('https://example.test'+path),{});
test('Menu position, partnership page, logo, search and catalog links',async()=>{
 const html=await (await page('/is-ortakligi')).text();
 assert.match(html,/<title>3D Baskı İş Ortaklığı ve Fason Üretim \| Figürika<\/title>/);
 assert.match(html,/<nav>.*href="\/blog">Blog<\/a><a href="\/is-ortakligi">İş Ortaklığı<\/a><a href="\/iletisim">İletişim<\/a>/);
 assert.equal((html.match(/<img src="\/figurika-logo.webp"/g)||[]).length,2);
 assert.ok(html.includes('id="partnerForm"')&&html.includes('id="jumpPartner"'));
 assert.ok(html.includes('href="/urunler"')&&html.includes('href="/3d-baski"'));
 assert.ok(html.includes('content="https://example.test/ortaklik.webp"'));
 const data=JSON.parse(html.match(/id="data">(.*?)<\/script>/)[1]);
 assert.ok(data.searches.some(([,url])=>url==='/is-ortakligi'));
 assert.match(await (await page('/sitemap.xml')).text(),/example.test\/is-ortakligi<\/loc>/);
 for(const f of ['/figurika-logo.webp','/ortaklik.webp']){
  const r=await page(f);assert.equal(r.headers.get('content-type'),'image/webp');assert.equal(Buffer.from(await r.arrayBuffer()).subarray(8,12).toString(),'WEBP')
 }
});
test('Application validates inputs and prepares a user-controlled WhatsApp message',async()=>{
 const script=await (await page('/client.js')).text();
 const start=script.indexOf("if($('#partnerForm'))"),end=script.indexOf('function localFile(',start);
 assert.ok(start>0&&end>start);
 const code=script.slice(start,end)+'\n'+script.match(/const whatsLink=[^\n]+/)[0];
 const fields={brand:'Bilim & Sanat',goal:'Fason 3D baskı desteği',amount:'26–100 adet',city:'Ankara',project:'50 adet #1 mor tilki + 2 kutu'};
 const form={elements:Object.fromEntries(Object.entries(fields).map(([k,value])=>[k,{value}])),addEventListener(){}};
 const button={};let opened=null;
 new Script(code).runInNewContext({$:k=>k==='#partnerForm'?form:k==='#jumpPartner'?button:null,window:{open(url){opened=url}}});
 assert.equal(opened,null);
 form.onsubmit({preventDefault(){}});
 const link=new URL(opened);assert.equal(link.origin,'https://wa.me');assert.equal(link.pathname,'/905300690618');
 for(const val of Object.values(fields))assert.ok(link.searchParams.get('text').includes(val));
 opened=null;form.elements.brand={value:'  ',setCustomValidity(){},reportValidity(){}};
 form.onsubmit({preventDefault(){}});assert.equal(opened,null)
});
test('Standalone preview includes the partnership page and both embedded images',async()=>{
 await import('../preview.mjs');
 const out=readFileSync('outputs/Figurika-Onizleme.html','utf8');
 assert.ok(out.includes('"/is-ortakligi":["3D Baskı İş Ortaklığı'));
 for(const n of ['figurika-logo','ortaklik'])assert.ok(out.includes('"/'+n+'.webp":"data:image/webp;base64,'));
 assert.ok(out.includes('WhatsApp’ta Mesajı Hazırla'));
});

