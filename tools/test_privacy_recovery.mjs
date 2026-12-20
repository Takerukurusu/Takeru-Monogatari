// Node 24. Execute isolated function bodies with mock dependencies, never server modules.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import vm from 'node:vm'
import {permitted} from '../sites-v23/app/access.ts'
const read=p=>readFileSync('sites-v23/app/'+p,'utf8')
function run(code,bindings={}){
 const js=stripTypeScriptTypes(code.replaceAll('export ',''))
 return vm.runInNewContext(js,bindings,{timeout:1000})
}
for(const expected of [undefined,null,'',' ','other']) assert.equal(permitted('mock',expected),false)
assert.equal(permitted('mock','mock'),true)
for(const p of ['api','mcp','media','profile','vehicle-photo']){
 const route=read(p+'/route.ts')
 assert.ok(route.includes('ownerOnly('))
 assert.ok(!route.includes('NODE_ENV'))
}
const fake={seed:[{id:'mock'}],version:1,initialXp:0,start:[],dates:[],expenses:[],translations:[]}
const data=read('data.ts')
const config=run(data.slice(data.indexOf('type Profile='),data.indexOf('export type EventRow'))+
 '\nlet expenses=[];({installProfile,privateInfo})')
assert.throws(()=>config.privateInfo())
assert.throws(()=>config.installProfile({...fake,seed:[]}))
config.installProfile(fake)
assert.equal(config.privateInfo(),fake)
for(const p of ['profile','vehicle-photo']){
 const route=read(p+'/route.ts')
 for(const id of [null,'other','mock']){
  const get=run(route.slice(route.indexOf('const headers='))+'\nGET',{
   getChatGPTUser:async()=>id?{userId:id}:null,ownerOnly:v=>permitted(v,'mock'),
   profile:fake,photo:'data:image/jpeg;base64,/9j/',atob,Response
  })
  const r=await get()
  assert.equal(r.status,id==='mock'?200:id?403:401)
  assert.match(r.headers.get('cache-control'),/no-store/)
  if(!r.ok)assert.equal(await r.text(),'')
  else if(p==='profile')assert.deepEqual(await r.json(),fake)
  else assert.equal((await r.arrayBuffer()).byteLength,3)
 }
}
const store=read('store.ts')
let object=null,record=null,writes=0
const bucket={
 head:async()=>object,
 put:async(_,s)=>{object=JSON.parse(s)},
 get:async()=>object?{json:async()=>object}:null
}
const query={from:()=>query,where:()=>query,get:async()=>record}
const db={select:()=>query,insert:()=>({values:r=>({onConflictDoNothing:async()=>{record=r;writes++}})})}
const unit=run(store.slice(store.indexOf('async function putSnapshot'),store.indexOf('export async function read('))+
 store.slice(store.indexOf('export async function checkpoint'),store.indexOf('export async function recover'))+
 '\n;({checkpoint,verifyDay,getSnapshot})',{
 env:{BUCKET:bucket},getDb:()=>db,backups:{},and:()=>0,eq:()=>0,tokyo:()=>'mock-day',
 effective:a=>a,hash:async a=>JSON.stringify(a)
})
const log=[{task:{id:'mock'},stamp:'2000-01-01'}]
await unit.checkpoint('mock',log)
await unit.checkpoint('mock',[...log,...log])
assert.equal(writes,1)
assert.equal(record.rev,1)
assert.deepEqual(await unit.verifyDay('mock','mock-day'),log)
await assert.rejects(unit.getSnapshot('other',JSON.parse(record.body).snapshotKey),/storage/)
object=[]
await assert.rejects(unit.verifyDay('mock','mock-day'),/storage/)
object=null
await assert.rejects(unit.verifyDay('mock','mock-day'),/storage/)
record=null
bucket.put=async()=>{}
await assert.rejects(unit.checkpoint('mock',log),/storage/)
assert.equal(writes,1)
const portable=read('portable.ts')
const unpack=run(portable.slice(portable.indexOf('const photoIds='),portable.indexOf('export async function pack'))+
 portable.slice(portable.indexOf('export async function unpack'),portable.indexOf('export async function restorePhotos'))+
 '\nunpack',{crypto})
const id='a'.repeat(36)
const backup={data:{log:[{task:{section:15,next:id}}],records:[]}}
const jpg=Buffer.from([255,216,255,217])
async function pack(bytes,size=bytes.length){
 const sha=Buffer.from(await crypto.subtle.digest('SHA-256',bytes)).toString('hex')
 const header=Buffer.from(JSON.stringify({backup,photos:[{id,size,sha}]}))
 const len=Buffer.alloc(4)
 len.writeUInt32BE(header.length)
 return new Blob(['MOU2',len,header,bytes])
}
assert.equal((await unpack(await pack(jpg))).files.length,1)
await assert.rejects(unpack(await pack(Buffer.from('text'))))
await assert.rejects(unpack(await pack(jpg,10)))
assert.equal((await unpack(new Blob(['{"legacy":true}']))).legacy,true)
console.log('PASS owner checks, profile, photo, daily snapshots, missing/corrupt storage, archive compatibility')

import {ready} from './check_owner.mjs'
assert.equal(ready(undefined,undefined,undefined),false)
assert.equal(ready('mock','mock','other'),false)
assert.equal(ready('mock','other','mock'),false)
assert.equal(ready('mock','mock','mock'),true)
const mcp=read('mcp/route.ts')
assert.ok(mcp.indexOf('method==="tools/list"')<mcp.indexOf('ownerOnly(req'))
assert.ok(mcp.includes('name:"sync_mou_save"')&&mcp.includes('name:"read_mou_save"'))
console.log('PASS owner preflight and unchanged MCP names')

let calls=0
const post=run(mcp.slice(mcp.indexOf('export async function POST'))+'\nPOST',{
 Response,tools:[{name:'sync_mou_save'}],ownerOnly:v=>permitted(v,'mock')?v:null,
 write:async(owner,rev,changes,settle)=>{
  assert.equal(owner,'mock')
  assert.equal(rev,0)
  assert.equal(changes[0].id,'mock-task')
  assert.equal(settle,false)
  calls++
  return [{task:changes[0]}]
 },
 restore:()=>({all:[],paid:[],exp:0,lv:1,sp:0}),checkpoint:async()=>{},tokyo:()=>'mock-day',funds:()=>({})
})
for(const identity of [null,'different','mock']){
 const r=await post({headers:{get:()=>identity},json:async()=>({
  id:1,method:'tools/call',params:{name:'sync_mou_save',arguments:{rev:0,changes:[{id:'mock-task'}]}}
 })})
 if(identity!=='mock'){assert.equal(r.status,401);assert.equal(calls,0);continue}
 assert.equal(r.status,200)
 assert.equal(JSON.parse((await r.json()).result.content[0].text).rev,1)
}
assert.equal(calls,1)
console.log('PASS synthetic MCP dispatch, no additional user input')
