import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const read=p=>fs.readFileSync(p,'utf8');
for (const path of ['src/catalog.js','src/site.js','src/partner.js','src/pages.js','src/membership.js','src/api.js','public/client.js','public/panel.js','public/account.js','public/basket.js','public/viewer.js','public/parser.js']) execFileSync(process.execPath,['--check',path]);
const assets={};
for (const name of fs.readdirSync('public')) {
 if(['basket.js','account.js','panel.js'].includes(name))continue;
 const mime={webp:'image/webp',svg:'image/svg+xml',js:'text/javascript',css:'text/css',txt:'text/plain',woff2:'font/woff2'}[name.split('.').pop()];
 if(!mime)throw new Error(name);
 assets['/'+name]=[mime,(name==='client.js'?Buffer.from(['client','basket','account','panel'].map(f=>read('public/'+f+'.js')).join('\n')):fs.readFileSync('public/'+name)).toString('base64')];
}
const script=['src/icons.js','src/catalog.js','src/site.js','src/partner.js','src/pages.js','src/membership.js','src/api.js'].map(read).join('\n');
fs.mkdirSync('dist/server',{recursive:true});
fs.mkdirSync('dist/.openai',{recursive:true});
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
fs.writeFileSync('dist/server/index.js','const assets='+JSON.stringify(assets)+';\n'+script);
execFileSync(process.execPath,['--check','dist/server/index.js']);
console.log('Figürika • '+Object.keys(assets).length+' kaynak • '+Math.round(fs.statSync('dist/server/index.js').size/1024)+' KB');

