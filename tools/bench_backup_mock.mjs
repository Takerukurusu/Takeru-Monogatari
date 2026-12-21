// Local in-memory R2/D1 benchmark; not platform I/O or a production backup.
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {stripTypeScriptTypes as strip} from "node:module"
import {runInNewContext} from "node:vm"
const source=readFileSync("sites-v23/app/store.ts","utf8"),data=readFileSync("sites-v23/app/data.ts","utf8")
const hashSrc=data.match(/export async function hash\([\s\S]*?\n\}/)[0]
const functions=source.slice(source.indexOf("async function putSnapshot"),source.indexOf("export async function read("))+
 source.slice(source.indexOf("export async function checkpoint"),source.indexOf("export async function recover"))
const sample=(n)=>Array.from({length:n},(_,i)=>({task:{id:"mock-"+i%500,date:"2000-01-01",title:"fictional task",section:0,kind:0,status:2,note:"synthetic"},stamp:"2000-01-01T00:00:00Z",award:0}))
const median=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)]
for(const n of [1000,10000,50000]){
 const times=[],verify=[],heap=[]
 const log=sample(n)
 for(let i=0;i<3;i++){
  const objects=new Map();let record,reads=0,writes=0
  const bucket={head:async k=>objects.has(k)?{}:null,put:async(k,v)=>{writes++;objects.set(k,v)},get:async k=>objects.has(k)?{json:async()=>{reads++;return JSON.parse(objects.get(k))}}:null}
  const db={select:()=>({from:()=>({where:()=>({get:async()=>record})})}),insert:()=>({values:v=>({onConflictDoNothing:async()=>{record??=v}})})}
  const api=runInNewContext(strip((hashSrc+"\n"+functions).replaceAll("export ",""))+"\n;({checkpoint,verifyDay,getSnapshot})",{
   crypto,TextEncoder,env:{BUCKET:bucket},getDb:()=>db,backups:{},eq:()=>0,and:()=>0,tokyo:()=>"2000-01-01",effective:l=>l
  })
  const before=process.memoryUsage().heapUsed,start=performance.now();await api.checkpoint("fixture",log);times.push(performance.now()-start);heap.push(Math.max(0,process.memoryUsage().heapUsed-before))
  const t=performance.now(),saved=await api.verifyDay("fixture","2000-01-01");verify.push(performance.now()-t)
  assert.equal(saved.length,n);assert.equal(JSON.stringify(saved),JSON.stringify(log));assert.equal(writes,1);assert.equal(reads,3)
  await assert.rejects(api.getSnapshot("different",JSON.parse(record.body).snapshotKey),/storage/)
  objects.clear();await assert.rejects(api.verifyDay("fixture","2000-01-01"),/storage/)
 }
 console.log(JSON.stringify({syntheticRows:n,jsonBytes:Buffer.byteLength(JSON.stringify(log)),checkpointMedianMs:+median(times).toFixed(2),verifyMedianMs:+median(verify).toFixed(2),observedHeapDeltaMedianBytes:median(heap),runs:3}))
}
