import {readFileSync} from "node:fs"
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { stripTypeScriptTypes as strip } from 'node:module'
import { createHash } from 'node:crypto'
import { Miniflare } from 'miniflare'
import { drizzle } from 'drizzle-orm/d1'
import { sqliteTable,integer,text,primaryKey } from 'drizzle-orm/sqlite-core'
import {eq,and,gt,desc} from 'drizzle-orm'
const mf=new Miniflare({modules:true,script:'export default { fetch(){ return new Response("synthetic test") } }',host:'127.0.0.1',port:0,d1Databases:{DB:'qa-only-d1'},r2Buckets:{BUCKET:'qa-only-r2'}})
try{
 const binding=await mf.getD1Database('DB'),BUCKET=await mf.getR2Bucket('BUCKET')
 await binding.prepare('CREATE TABLE backups (owner TEXT NOT NULL, day TEXT NOT NULL, rev INTEGER NOT NULL, body TEXT NOT NULL, PRIMARY KEY(owner,day))').run()
 const backups=sqliteTable("backups",{owner:text().notNull(),day:text().notNull(),rev:integer().notNull(),body:text().notNull()},t=>[primaryKey({columns:[t.owner,t.day]})])
 const db=drizzle(binding),n=16;let arrived=0,release;const barrier=new Promise(r=>{release=r})
 const getDb=()=>({insert:db.insert.bind(db),select:(...args)=>{
  if(!args.length)return db.select()
  return {from:t=>({where:cond=>({get:async()=>{let row=await db.select(...args).from(t).where(cond).get();if(++arrived===n)release();await barrier;return row}})})}
 }})
 const store=readFileSync(new URL('../app/store.ts',import.meta.url),'utf8')
 const source=store.slice(store.indexOf('async function putSnapshot'),store.indexOf('export async function read('))+store.slice(store.indexOf('export async function checkpoint'),store.indexOf('export async function recover'))
 const api=vm.runInNewContext(strip(source.replaceAll('export ',''))+'\n;({checkpoint,verifyDay})',{env:{BUCKET},getDb,backups,eq,and,gt,desc,tokyo:()=>'2000-01-01',effective:l=>l,hash:async v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')})
 const logs=Array.from({length:n},(_,i)=>[{task:{id:'mock-'+i,status:2,kind:0,section:0},stamp:'2000-01-01T00:00:00Z',award:30}])
 const start=performance.now(),results=await Promise.all(logs.map(l=>api.checkpoint('mock',l)))
 const elapsed=performance.now()-start
 assert.ok(results.every(x=>x==='2000-01-01'));assert.equal(arrived,n)
 const rows=await db.select().from(backups);assert.equal(rows.length,1)
 const winner=await api.verifyDay('mock','2000-01-01');assert.ok(logs.some(l=>JSON.stringify(l)===JSON.stringify(winner)))
 const key=JSON.parse(rows[0].body).snapshotKey;await BUCKET.delete(key)
 await assert.rejects(()=>api.checkpoint('mock',logs[0]),/storage/)
 let after=await db.select().from(backups);assert.deepEqual(after,rows)
 console.log('PASS local D1/R2 16-way forced contention, one verified winner, missing winner rejected, original pointer unchanged; ms',Math.round(elapsed))
}finally{await mf.dispose()}
