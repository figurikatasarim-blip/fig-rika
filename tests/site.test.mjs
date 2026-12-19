import assert from 'node:assert/strict';
import test from 'node:test';
import app from '../dist/server/index.js';
import {parseModel,sampleModel} from '../public/parser.js';
import {Script} from 'node:vm';
import {mockEnv,identity} from './auth-fixture.mjs';
const env=mockEnv();
for(const who of ['alice','burak','studio']){
 env.DB.prepare('INSERT INTO members(owner,created,notice_version) VALUES (?,?,?)').bind('stytch:'+who,Date.now(),'v1').run()
}
globalThis.fetch=async (url,init)=>{
 if(!url.endsWith('/v1/sessions/authenticate'))throw Error('Unexpected call');
 const {session_token}=JSON.parse(init.body);
 return Response.json(identity(session_token.slice(8)))
};
const origin='https://example.test';
const req=(path,who='',data=null,raw=false)=>{
 const headers={origin,'x-figurika':'1'};
 if(who)headers.cookie='__Host-figurika=session-'+who;
 if(data){headers['content-type']=raw?'application/octet-stream':'application/json';if(!raw)data=JSON.stringify(data);headers['content-length']=String(Buffer.byteLength(data))}
 return app.fetch(new Request(origin+path,{headers,body:data,method:data?'POST':'GET'}),env,{})
};
test('All listed pages are server rendered and assets exist',async()=>{
 const xml=await (await req('/sitemap.xml')).text(),paths=[...xml.matchAll(/<loc>https:\/\/example.test([^<]+)<\/loc>/g)].map(m=>m[1]),titles=new Set(),assets=new Set();
 assert.equal(paths.length,new Set(paths).size);
 for(const path of paths.concat('/hesabim','/yonetim','/sepet','/favoriler')){
  const r=await req(path);assert.equal(r.status,200,path);const s=await r.text();
  assert.match(s,/<h1[ >]/);assert.equal(s.includes('undefined'),false,path);
  const title=s.match(/<title>(.*?)<\/title>/)[1];assert(!titles.has(title),title);titles.add(title);
  assert(!s.includes('figurikatasarim@'));assert(!s.includes('₺'));
  for(const [,href] of s.matchAll(/(?:href|src)="(\/[^"]*)"/g))assets.add(href);
  JSON.parse(s.match(/id="data">(.*?)<\/script>/)[1])
 }
 for(const path of assets)assert.equal((await req(path)).status,200,path);
 new Script((await (await req('/client.js')).text()).replace("import('/viewer.js')","Promise.resolve({})"));
 assert.equal((await req('/missing')).status,404);
 console.log(paths.length+' public routes, '+titles.size+' titles, '+assets.size+' internal targets');
});
test('File formats, dimensions, invalid models',async()=>{
 const ab=t=>new TextEncoder().encode(t).buffer;
 const a=await parseModel(ab('solid a\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 25 0 0\nvertex 0 13 8\nendloop\nendfacet\nendsolid a'),'stl');assert.deepEqual(a.size,[25,13,8]);
 const binary=new ArrayBuffer(134),v=new DataView(binary);v.setUint32(80,1,true);v.setFloat32(108,45,true);v.setFloat32(124,20,true);
 assert.deepEqual((await parseModel(binary,'stl')).size,[45,20,0]);
 const obj=await parseModel(ab('v 1 0 0\nv 2 0 0\nv 2 2 3\nv 1 2 3\nf -4 -3 -2 -1'),'obj');assert.deepEqual(obj.size,[1,2,3]);assert.equal(obj.points.length,18);
 await assert.rejects(parseModel(ab('bad file'),'stl'));await assert.rejects(parseModel(ab('bad file'),'3mf'));assert.equal(sampleModel().size[2],100);
});
test('Account authorization, attachments, coupons, quotes and admin reply',async()=>{
 const store=new Map();env.BUCKET={put:async (id,b)=>store.set(id,await new Response(b).text()),get:id=>({body:store.get(id)})};
 const a='alice',b='burak',admin='studio',c={code:'BASKI',benefit:'Özel indirim',until:'2099-02-01'};
 assert.equal((await req('/api/requests')).status,401);
 assert.equal((await req('/api/admin/list',a)).status,403);
 assert.equal((await req('/api/admin/coupon',a,c)).status,403);
 assert.equal((await req('/api/admin/coupon',admin,c)).status,200);
 assert.equal((await req('/api/coupon',a,{code:'yanlis'})).status,400);
 assert.equal((await (await req('/api/coupon',a,{code:'baski'})).json()).benefit,c.benefit);
 assert.deepEqual(await (await req('/api/favorites',a,{ids:[1,5,105]})).json(),[1,5]);
 assert.deepEqual(await (await req('/api/favorites',b)).json(),[]);
 const file=crypto.randomUUID(),url='/api/file?id='+file;
 assert.equal((await req(url+'&name=parca.html',a,'test',true)).status,400);
 assert.equal((await req(url+'&name=parca.stl',a,'mesh',true)).status,200);
 assert.equal((await req(url,b)).status,404);
 assert.equal((await req(url,admin)).status,404);
 const q={key:crypto.randomUUID(),name:'Deniz Test',phone:'05000000000',coupon:'BASKI',items:[{id:1,qty:2},{id:-1,qty:1,file}]};
 assert.equal((await req('/api/requests',b,q)).status,400);
 let result=await req('/api/requests',a,q);assert.equal(result.status,200);let {id}=await result.json();
 assert.equal((await (await req('/api/requests',a,q)).json()).id,id);
 assert.equal((await (await req('/api/requests',b)).json()).length,0);
 assert.equal((await req(url,b)).status,404);assert.equal(await (await req(url,admin)).text(),'mesh');
 assert.equal((await (await req('/api/admin/list',admin)).json()).list.length,1);
 const upd={id,status:'İncelemede',reply:'Renk onayı bekliyoruz.'};
 assert.equal((await req('/api/admin/update',b,upd)).status,403);
 assert.equal((await req('/api/admin/update',admin,upd)).status,200);
 const mine=await (await req('/api/requests',a)).json();assert.equal(mine[0].reply,upd.reply);assert.equal(mine.length,1);assert.match(mine[0].coupon,/BASKI/);
 assert.equal((await req('/api/admin/coupon',admin,{...c,remove:true})).status,200);
 assert.equal((await req('/api/coupon',a,c)).status,400);
});
