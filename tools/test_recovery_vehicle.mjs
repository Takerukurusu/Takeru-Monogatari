// Isolated candidate handler tests; never load production modules.
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {stripTypeScriptTypes as strip} from 'node:module'
import {readFileSync} from 'node:fs'
const source=p=>readFileSync('sites-v23/app/'+p,'utf8')
const run=(s,ctx,expr)=>vm.runInNewContext(strip(s.replaceAll('export ',''))+'\n'+expr,ctx)
const route=source('vehicle-photo/route.ts')
let owner='mock',object=null,putCalls=0,corruptRead=false
const env={BUCKET:{
 async put(key,b){assert.equal(key,'mock/vehicle-photo');object=Uint8Array.from(b);putCalls++},
 async get(){return object?{body:object,size:object.length,arrayBuffer:async()=>corruptRead?new Uint8Array(object.length).buffer:object.buffer}:null}
}}
const photo=run(route.slice(route.indexOf('const headers=')),{Response,Uint8Array,env,getChatGPTUser:async()=>owner?{userId:owner}:null,ownerOnly:id=>id==='mock'?id:null},'({GET,POST})')
const jpeg=Uint8Array.of(255,216,255,224,255,217)
const post=(body=jpeg,headers={'content-type':'image/jpeg'})=>photo.POST(new Request('https://mock.invalid/photo',{method:'POST',body,headers}))
assert.equal((await photo.GET()).status,404)
owner='other';assert.equal((await post()).status,403);assert.equal(putCalls,0);owner='mock'
assert.equal((await post()).status,200)
assert.equal((await post(jpeg,{'content-type':'image/jpeg','content-length':'6'})).status,200)
assert.equal((await post(jpeg,{'content-type':'image/jpeg','content-length':'broken'})).status,400)
assert.equal((await post(jpeg,{'content-type':'image/jpeg','content-length':'7'})).status,400)
assert.equal((await post(jpeg,{'content-type':'image/jpeg','content-length':'3000001'})).status,413)
assert.equal((await post(new Uint8Array(3000001))).status,413)
assert.equal((await post(Uint8Array.of(255,216,255,0))).status,400)
assert.equal((await post(jpeg,{'content-type':'text/plain'})).status,415)
assert.equal(putCalls,2)
assert.deepEqual(new Uint8Array(await (await photo.GET()).arrayBuffer()),jpeg)
corruptRead=true;assert.equal((await post()).status,503)
console.log('PASS vehicle handler: auth, absent/invalid/mismatched length, streamed limit, JPEG markers, readback')
const store=source('store.ts'),recover=store.slice(store.indexOf('export async function recover'))
const current=[{task:{id:'mock-a'},stamp:'2000-01-01T00:00:00Z'},{task:{id:'mock-b'},stamp:'2000-01-02T00:00:00Z'}]
let rows=[],objects=new Map(),failWrite=false,conflict=false,badReturn=false,reads=0
const replay=async()=>reads++?current.concat(rows.map(r=>({task:{section:14},stamp:r.stamp,protected:true}))):current
const mockDb={select:()=>({from:()=>({where:()=>({get:async()=>rows.at(-1)})})}),insert:()=>({values:r=>({onConflictDoNothing:()=>({returning:async()=>{if(conflict)return [];rows.push(r);return [badReturn?{...r,body:"inconsistent"}:r]}})})})}
const restore=()=>({all:[],exp:0,sp:0})
const restoreFn=run(recover,{read:replay,restore,spent:()=>[],effective:a=>a,tokyo:()=>'2000-01-02',blank:{},checkpoint:async()=>{throw Error('storage')},
 putSnapshot:async(owner,snap)=>{if(failWrite)throw Error('storage');const key=owner+'/'+JSON.stringify(snap);objects.set(key,snap);return key},
 getSnapshot:async(owner,key)=>{assert.ok(key.startsWith(owner+'/'));return objects.get(key)},
 events:{},and:()=>0,eq:()=>0,getDb:()=>mockDb},'recover')
await restoreFn('mock',2,'version',1)
const event=JSON.parse(rows[0].body)
assert.deepEqual(objects.get(event.beforeSnapshotKey),current)
assert.deepEqual(objects.get(event.snapshotKey),current.slice(0,1))
assert.equal(rows[0].rev,3)
await restoreFn('mock',3,'protected',3)
assert.deepEqual(objects.get(JSON.parse(rows[1].body).snapshotKey),current)
failWrite=true
await assert.rejects(restoreFn('mock',4,'version',1),/storage/)
assert.equal(rows.length,2)
failWrite=false;conflict=true
await assert.rejects(restoreFn('mock',4,'version',1),/conflict/)
assert.equal(rows.length,2)
console.log('PASS recovery: corrupt daily fallback, indexed protection, recovery of protection, failed write and conflict')
const api=source('api/route.ts'),days=Array.from({length:8},(_,i)=>({day:'2000-01-0'+(8-i),rev:8-i}))
let verified=0
const get=run(api.slice(api.indexOf('async function id')),{
 ownerOnly:()=> 'mock',getChatGPTUser:async()=>({userId:'mock'}),URL,Response,read:async()=>current,checkpoint:async()=>{throw Error('storage')},
 daily:async()=>days,verifyDay:async(_,day)=>{verified++;if(day===days[0].day)throw Error('storage')}
},'GET')
const response=await get(new Request('https://mock.invalid/api?backups=1'))
assert.equal(response.status,200)
const list=await response.json()
assert.equal(list[0].state,'unavailable');assert.equal(list[1].state,'verified');assert.equal(list[7].state,'unchecked');assert.equal(verified,7)
console.log('PASS partial daily list: broken newest, valid older, bounded verification')
// A successful insert followed by inconsistent readback must not report success.
conflict=false
const previous=rows.length
badReturn=true
await assert.rejects(restoreFn('mock',4,'version',1),/storage/)
assert.equal(rows.length,previous+1)
await assert.rejects(restoreFn('mock',4,'version',1),/conflict/)
assert.equal(rows.length,previous+1)
console.log('PASS ambiguous restore outcome and stale retry')
