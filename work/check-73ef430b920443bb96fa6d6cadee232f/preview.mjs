import fs from 'node:fs';
import {Script} from 'node:vm';
import app from './dist/server/index.js';
const origin='https://preview.test',get=async p=>(await app.fetch(new Request(origin+p),{})).text();
const pages={},imgs={};
const xml=await get('/sitemap.xml');
const paths=[...xml.matchAll(/<loc>https:\/\/preview.test([^<]+)<\/loc>/g)].map(m=>m[1]);
for(const p of [...paths,'/sepet','/favoriler','/hesabim','/yonetim']){
 const html=await get(p);
 pages[p]=[html.match(/<title>(.+?)<\/title>/)[1],html.match(/<main>([\s\S]+?)<\/main>/)[1]]
}
for(const f of fs.readdirSync('public').filter(n=>/\.(svg|webp)$/.test(n)))imgs['/'+f]='data:'+(f.endsWith('svg')?'image/svg+xml':'image/webp')+';base64,'+fs.readFileSync('public/'+f).toString('base64');
const base=await get('/');
const css=await get('/style.css')+await get('/shop.css');
const staticData=base.match(/<script type="application\/json" id="data">.*?<\/script>/)[0].replace('id="data">{','id="data">{"offline":true,');
const shell=base.match(/<body>([\s\S]*?)<script type="application\/json"/)[1].replace(/src="(\/[^"]+\.(?:svg|webp))"/g,(_,name)=>'src="'+imgs[name]+'"');
let client=await get('/client.js');
const view=(await get('/parser.js')+'\n'+(await get('/viewer.js')).replace(/^import .*?;/,'')).replaceAll('export ','');
client=client.replace("import('/viewer.js')","Promise.resolve(previewViewer)")
 .replace(/async function api\(path,data\)\{[\s\S]*?\n\}/,"async function api(){throw Error('Bu işlem için yayındaki siteyi kullan.')}")
 .replace(/const r=await fetch\('\/api\/file[^\n]+/,"throw Error('Dosya yalnızca yayındaki siteden gönderilebilir.');");
if(client.includes('fetch('))throw Error('Unexpected network operation in preview');
const run=`const pages=${JSON.stringify(pages)}, imgs=${JSON.stringify(imgs)}, previewViewer=(()=>{${view};return {setup}})();
history.scrollRestoration='manual';
const route=location.hash.slice(1)||'/';const [title,markup]=Object.hasOwn(pages,route)?pages[route]:pages['/'];
document.title=title;
if(route!=='/')document.querySelector('main').innerHTML=markup;
const fix=()=>{document.querySelectorAll('img[src^="/"]').forEach(img=>{const src=imgs[img.getAttribute('src')];if(src)img.src=src})};
fix();new MutationObserver(fix).observe(document.body,{subtree:true,childList:true});
window.addEventListener('hashchange',()=>location.reload());
window.addEventListener('click',e=>{
 const a=e.target.closest('a');if(!a)return;
 const p=a.getAttribute('href')?.split('?')[0];if(!p?.startsWith('/'))return;
 e.preventDefault();e.stopImmediatePropagation();
 if(!pages[p])return;
 document.body.classList.add('printing');
 setTimeout(()=>{if(p===route)location.reload();else location.hash=p},170);
},true);
${client}`;
new Script(run);
const out=`<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Figürika</title><style>${css}</style></head><body>${shell}${staticData}<script>${run.replaceAll('</script','<\\/script')}</script></body></html>`;
fs.mkdirSync('outputs',{recursive:true});fs.writeFileSync('outputs/Figurika-Onizleme.html',out);
console.log(Object.keys(pages).length+' önizleme sayfası, '+Object.keys(imgs).length+' görsel')
