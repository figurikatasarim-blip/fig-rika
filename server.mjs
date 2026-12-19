import http from 'node:http';
import fs from 'node:fs';
import './build.mjs';
import {localBindings} from './local.mjs';
const env=localBindings();
http.createServer(async(req,res)=>{
 try{
 const url=new URL(req.url,'http://127.0.0.1:4786');
 if(req.headers.host!=='127.0.0.1:4786'){res.writeHead(403).end();return}
 const headers=new Headers(req.headers);for (const k of [...headers.keys()]) if(k.startsWith('oai-'))headers.delete(k);
 let body=[];for await(const c of req)body.push(c);
 const raw=new Request(url,{method:req.method,headers,body:body.length?Buffer.concat(body):undefined});
 const {default:site}=await import("./dist/server/index.js?v="+fs.statSync("dist/server/index.js").mtimeMs);const out=await site.fetch(raw,env,{});res.writeHead(out.status,Object.fromEntries(out.headers));res.end(Buffer.from(await out.arrayBuffer()))
 }catch(e){console.error(e);res.writeHead(500).end()}
}).listen(4786,'127.0.0.1',()=>console.log('Local: http://127.0.0.1:4786/'));

