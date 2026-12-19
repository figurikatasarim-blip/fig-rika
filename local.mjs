
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';


export function localBindings(path='work/local.sqlite'){
fs.mkdirSync('work',{recursive:true});const db=new DatabaseSync(path);
db.exec('CREATE TABLE IF NOT EXISTS applied(name TEXT PRIMARY KEY)');
for (const name of fs.readdirSync('drizzle').filter(n=>n.endsWith('.sql')).sort()) {
 if(!db.prepare('SELECT 1 FROM applied WHERE name=?').get(name)){
 db.exec(fs.readFileSync('drizzle/'+name,'utf8'));db.prepare('INSERT INTO applied VALUES (?)').run(name)}
}
const env={ADMIN_EMAIL:process.env.ADMIN_EMAIL,STYTCH_PROJECT_ID:process.env.STYTCH_PROJECT_ID,STYTCH_SECRET:process.env.STYTCH_SECRET,DB:{prepare(s){let params=[];return {bind(...args){params=args;return this},first(){return db.prepare(s).get(...params)},all(){return {results:db.prepare(s).all(...params)}},run(){const meta=db.prepare(s).run(...params);return {meta}}}},batch(statements){try{db.exec('begin');const r=statements.map(s=>s.run());db.exec('commit');return r}catch(e){db.exec('rollback');throw e}}},BUCKET:{async put(id,b){fs.writeFileSync('work/'+id,Buffer.from(await new Response(b).arrayBuffer()))},async delete(id){fs.rmSync('work/'+id,{force:true})},async get(id){return {body:fs.readFileSync('work/'+id)}}}};
return env;}

