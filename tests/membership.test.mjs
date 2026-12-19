import assert from 'node:assert/strict';
import test from 'node:test';
import {Script} from 'node:vm';
import {readFileSync} from 'node:fs';
import app from '../dist/server/index.js';
import {identity,mockEnv} from './auth-fixture.mjs';
const origin='https://example.test',pass='028361';
function setup(t,verified=identity){
 const env=mockEnv(),calls=[],revoked=new Set();
 const call=(path,data,token='',extra={})=>app.fetch(new Request(origin+path,{method:data?'POST':'GET',headers:{origin,'x-figurika':'1','content-type':'application/json',cookie:token,...extra},body:data?JSON.stringify(data):null}),env);
 const post=(action,body,cookie,extra)=>call('/api/auth/'+action,body,cookie,extra);
 const send=(user='ada',remember=false)=>post('send',{email:user+'@localhost.test',accept:true,remember});
 const start=async(...args)=>{
  const r=await send(...args);assert.equal(r.status,200);return (await r.json()).ticket
 };
 const verify=(ticket,code=pass)=>post('verify',{ticket,code});
 const count=()=>env.DB.prepare('SELECT count(*) n FROM members').first().n;
 t.mock.method(globalThis,'fetch',async (url,init)=>{
  const path=new URL(url).pathname,body=JSON.parse(init.body);
  assert.equal(new URL(url).origin,'https://api.stytch.com');
  assert.equal(init.headers.Authorization,'Basic '+btoa(env.STYTCH_PROJECT_ID+':'+env.STYTCH_SECRET));
  calls.push([path,body]);
  if(path==='/v1/otps/email/login_or_create'){
   const id=body.email.split('@')[0];return Response.json({email_id:'address-'+id,user_id:id})
  }
  if(path==='/v1/otps/authenticate'){
   if(body.code!==pass)return Response.json({},{status:400});
   return Response.json(verified(body.method_id.slice(8)))
  }
  if(path==='/v1/sessions/authenticate'){
   if(revoked.has(body.session_token))return Response.json({},{status:401});
   return Response.json(identity(body.session_token.slice(8)))
  }
  if(path==='/v1/sessions/revoke'){revoked.add(body.session_token);return Response.json({})}
  throw Error('Unexpected URL')
 });
 return {env,call,post,send,start,verify,count,calls}
}
const dataOf=async r=>JSON.parse((await r.text()).match(/id="data">(.*?)<\/script>/)[1]);
test('First valid code activates one account. New sign-ins use the same profile and require no approval',async t=>{
 const {env,call,post,start,verify,count,calls}=setup(t);
 const ticket=await start('ADA',true);
 assert.deepEqual(calls[0][1],{email:'ada@localhost.test',expiration_minutes:5,create_user_as_pending:true});
 assert.equal(count(),0);
 const bad=await verify(ticket,'543210');assert.equal(bad.status,400);assert.equal(count(),0);
 const success=await verify(ticket);assert.deepEqual(await success.json(),{ok:true,joined:true});
 assert.equal(calls.at(-1)[1].session_duration_minutes,43200);
 assert.equal(count(),1);
 const header=success.headers.get('set-cookie'),cookie=header.split(';')[0];
 for(const s of ['__Host-figurika=','Path=/','HttpOnly','Secure','SameSite=Lax','Max-Age=2592000'])assert.ok(header.includes(s));
 assert.equal((await verify(ticket)).status,400);
 assert.equal((await call('/api/profile',{name:'<img />'},cookie)).status,400);
 assert.equal((await call('/api/profile',{name:' Ada   Üçer ',admin:true},cookie)).status,200);
 const member=await dataOf(await call('/hesabim',null,cookie));
 assert.equal(member.user.name,'Ada Üçer');assert.equal(member.user.email,'ada@localhost.test');assert.equal(member.user.admin,false);
 assert.equal((await dataOf(await call('/',null,cookie))).user.email,undefined);
 assert.equal((await call('/api/admin/list',null,cookie)).status,403);
 const out=await post('logout',{},cookie);assert.match(out.headers.get('set-cookie'),/Max-Age=0/);
 assert.equal((await call('/api/requests',null,cookie)).status,401);
 env.DB.prepare('DELETE FROM auth_limits').run();
 const again=await verify(await start());assert.equal((await again.json()).joined,false);
 assert.equal(calls.at(-1)[1].session_duration_minutes,480);
 assert.doesNotMatch(again.headers.get('set-cookie'),/Max-Age/);assert.equal(count(),1)
});
test('Missing secret, invalid email, missing notice and cross-site requests fail before mail delivery',async t=>{
 const {env,call,post,send,calls}=setup(t);
 const info={email:'studio@localhost.test',accept:true};
 assert.equal((await post('send',{...info,email:'a@.'})).status,400);
 assert.equal((await post('send',{...info,accept:false})).status,400);
 assert.equal((await post('send',info,'',{origin:'https://elsewhere.test'})).status,403);
 assert.equal((await post('send',info,'',{'x-figurika':''})).status,403);
 assert.equal((await call('/api/admin/list',null,'',{'oai-authenticated-user-id':'studio','oai-authenticated-user-email':info.email})).status,401);
 env.STYTCH_SECRET='';
 assert.equal((await send()).status,503);
 assert.equal((await dataOf(await call('/hesabim'))).emailEnabled,false);assert.equal(calls.length,0)
});
test('Cooldown, attempt limit, replacement and expiration are server-side checks',async t=>{
 const {env,start,send,verify,count,calls}=setup(t);
 const ticket=await start();assert.equal((await send()).status,429);
 for(let n=0;n<5;n++)assert.equal((await verify(ticket,'345234')).status,400);
 assert.equal((await verify(ticket)).status,400);assert.equal(calls.length,6);
 const before=await start('selin');
 env.DB.prepare('UPDATE auth_limits SET expires=1').run();
 const next=await start('selin');assert.notEqual(before,next);
 assert.equal((await verify(before)).status,400);
 env.DB.prepare('UPDATE otp_challenges SET deadline=1').run();
 assert.equal((await verify(next)).status,400);assert.equal(count(),0)
});
test('Only the verified owner address can see the admin area',async t=>{
 const {call,start,verify}=setup(t);
 const admin=await verify(await start('studio'));
 const cookie=admin.headers.get('set-cookie').split(';')[0];
 assert.equal((await call('/api/admin/list',null,cookie)).status,200);
 assert.equal((await dataOf(await call('/hesabim',null,cookie))).user.admin,true)
});
test('Provider mismatches and unverified addresses cannot activate a member',async t=>{
 const {start,verify,count}=setup(t,id=>{
  const record=identity(id);
  if(id==='studio')record.user.emails[0].verified=false;
  else record.user.emails[0].email='studio@localhost.test';
  return record
 });
 for(const name of ['ada','studio']){
  const res=await verify(await start(name));
  assert.equal(res.status,400);assert.equal(res.headers.get('set-cookie'),null)
 }
 assert.equal(count(),0)
});
test('Public browser assets contain no provider secret, shared account or bypass',async t=>{
 const {call}=setup(t);
 const source=await (await call('/client.js')).text();
 assert.doesNotMatch(source,/demo|__Host-figurika|STYTCH_SECRET|STYTCH_PROJECT_ID|\/signin|\/signout|ChatGPT/i);
 assert.match(source,/one-time-code/);assert.match(source,/auth\/send/);
 const guest=await dataOf(await call('/hesabim'));
 assert.equal(guest.emailEnabled,true);assert.equal(guest.user,null)
});

function joinUI(enabled,api){
 const email={value:'deniz@localhost.test',focus(){}},form={elements:{email,accept:{checked:true},remember:{checked:true}}};
 const box={innerHTML:''},verify={},error={},button={},resend={},change={},code={value:'028361',focus(){},select(){}};
 const routes={'.memberContent':box,'#enterEmail':form,'#verifyCode':verify,'.error':error,button,'#resend':resend,'#emailCode':code,'#switchEmail':change};
 const redirects=[],timers=new Set();
 const ctx={emailEnabled:enabled,offline:!enabled,pendingCart:true,api,$:s=>routes[s],I:{LogIn:'',Check:''},esc:x=>x,whatsLink:()=>'https://wa.me/',refreshAccounts(){},setInterval(fn){timers.add(fn);return fn},clearInterval(id){timers.delete(id)},location:{replace(path){redirects.push(path)}}};
 new Script(readFileSync('public/account.js','utf8')+'\nrenderJoin({})').runInNewContext(ctx);
 const evt={preventDefault(){}};
 return {box,button,error,timers,redirects,send:()=>form.onsubmit(evt),submit:()=>verify.onsubmit(evt),resend,change}
}
test('Offline and failed delivery never trigger the code prompt',async()=>{
 let calls=0;
 const noMail=async()=>{calls++;throw Object.assign(Error('Giriş kullanılamıyor'),{status:503})};
 const disabled=joinUI(false,noMail);
 await disabled.send();assert.equal(calls,0);
 assert.match(disabled.box.innerHTML,/disabled>Kod Gönder/);assert.match(disabled.box.innerHTML,/dosyadan e-posta gönderilemez/);
 const online=joinUI(true,noMail);
 await online.send();assert.equal(calls,1);assert.match(online.error.textContent,/kullanılamıyor/);
 assert.doesNotMatch(online.box.innerHTML,/gönderdik/);assert.equal(online.timers.size,0)
});
test('Form preserves leading zero, retries locally and returns the member to the basket',async()=>{
 const calls=[];
 const ui=joinUI(true,async(path,data)=>{
  calls.push([path,data]);
  return path==='auth/send'?{ticket:'current',expiresIn:300,retryAfter:60}:{ok:true}
 });
 await ui.send();
 assert.equal(calls[0][0],'auth/send');assert.equal(calls[0][1].remember,true);
 assert.match(ui.box.innerHTML,/one-time-code/);assert.equal(ui.resend.disabled,true);
 for(const fn of ui.timers)fn();
 assert.equal(calls.length,1);await ui.submit();
 assert.equal(calls[1][0],'auth/verify');assert.equal(calls[1][1].code,'028361');assert.equal(calls[1][1].ticket,'current');
 assert.deepEqual(ui.redirects,['/sepet']);assert.equal(ui.timers.size,0)
});
test('A guest draft transfers on sign-in and stays separate from the next account',async()=>{
 const source=readFileSync('public/client.js','utf8');
 const js=new Script(source.slice(source.indexOf('const basketKey='),source.indexOf('const empty='))+'\nbasket');
 const saved={basket:[{id:1,qty:2}],'basket.ada':[{id:2,qty:1}]};
 const open=uid=>js.runInNewContext({user:uid?{uid}:null,save:(k,v)=>saved[k]=v,read:k=>saved[k]||[],crypto,$:()=>({}),toast(){throw Error('unexpected')}});
 assert.equal(open('ada').length,2);assert.equal(open('can').length,0);assert.equal(open().length,0);assert.equal(open('ada').length,2)
});
test('Requests from a page showing an earlier account are rejected',async t=>{
 const {call,start,verify}=setup(t);
 const active=await verify(await start('can'));
 const cookie=active.headers.get('set-cookie').split(';')[0];
 const stale=await call('/api/profile',{name:'Ada'},cookie,{'X-Account':'stytch:ada'});
 assert.equal(stale.status,409);
 assert.equal((await dataOf(await call('/hesabim',null,cookie))).user.name,'')
});
