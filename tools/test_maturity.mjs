// Synthetic integration tests; extraction avoids loading platform or private profile.
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {stripTypeScriptTypes as strip} from "node:module"
import {runInNewContext} from "node:vm"
import {test} from "node:test"
import {mergeRead} from "../sites-v23/app/read-state.ts"
const read=p=>readFileSync("sites-v23/app/"+p,"utf8")
const store=read("store.ts"),data=read("data.ts")
const take=(src,re)=>{const m=src.match(re);assert.ok(m,"review source before executing");return m[0]}
const run=(src,ctx,expr)=>runInNewContext(strip(src.replaceAll("export ",""))+"\n"+expr,ctx)
const stamp="2000-01-01T00:00:00Z"
const blank=run(take(data,/export const blank=.+/),{},"blank")
const row=(id,extra={},award=0)=>({task:{...blank,id,title:"fixture",...extra},stamp,award})
const replaySrc=[
 take(data,/export const tokyo=.+/),take(data,/export const weekStart=.+/),
 take(data,/export function effective\([\s\S]*?\n\}/),take(data,/export function recurring.+/),
 take(data,/export function restore\([\s\S]*?\n\}/).replace(/let exp=.+/,"let exp=0"),
 take(data,/export const groups=.+/),
].join("\n")
function world(initial=[],seed=[]){
 const rows=initial.map((e,i)=>({owner:"fixture",rev:i+1,stamp:e.stamp,body:JSON.stringify({...e.task,award:e.award})}))
 const backups=new Map(),objects=new Map()
 const columns={owner:"owner",rev:"rev",day:"day"}
 const eq=(k,v)=>r=>r[k]===v,gt=(k,v)=>r=>r[k]>v,and=(...p)=>r=>p.every(f=>f(r))
 let failBatch=false,loseResponse=false
 const db={select:()=>({from(table){const source=table===columns?rows:[...backups.values()];return {where:filter=>({orderBy:async()=>source.filter(filter).sort((a,b)=>a.rev-b.rev),get:async()=>source.find(filter)})}}}),
  insert(table){return {values:value=>({value,onConflictDoNothing:()=>({returning:async()=>{if(rows.some(r=>r.owner===value.owner&&r.rev===value.rev))return [];rows.push(value);return [{rev:value.rev}]}})})}},
  async batch(batch){if(failBatch)throw Error("fixture failure");if(batch.some(x=>rows.some(r=>r.owner===x.value.owner&&r.rev===x.value.rev)))throw Error("unique");rows.push(...batch.map(x=>x.value));if(loseResponse)throw Error("lost response")}}
 const ctx={blank,seed,privateInfo:()=>({initialXp:0}),crypto,events:columns,backups:{...columns},eq,gt,and,getDb:()=>db,
  schema:{parse:t=>{if(!/^[a-z0-9-]{1,50}$/.test(t.id))throw Error("invalid");return t}},
  z:{string:()=>({datetime:()=>({parse:s=>{if(Number.isNaN(Date.parse(s)))throw Error("date");return s}})})},
  spent:()=>[],school:()=>1,checkpoint:async()=>{},getSnapshot:async(_,key)=>objects.get(key),putSnapshot:async(owner,snap)=>{const key=owner+"/"+objects.size;objects.set(key,snap);return key},hash:async x=>JSON.stringify(x)}
 const src=[replaySrc,take(store,/export async function read\([\s\S]*?\n\}/),take(store,/export async function write\([\s\S]*?\n\}/),take(store,/function validate\([\s\S]*?\n\}/),store.slice(store.indexOf("export async function recover"))].join("\n")
 const api=run(src,ctx,"({read,write,recover,restore})")
 return {api,rows,objects,setFail:()=>failBatch=true,setLost:()=>loseResponse=true}
}
test("empty delta requires an existing anchor; owner and contiguous revision isolation",async()=>{
 const w=world([row("mock-a"),row("mock-b")])
 assert.equal((await w.api.read("fixture",1)).length,1)
 assert.equal((await w.api.read("fixture",2)).length,0)
 await assert.rejects(w.api.read("fixture",3),/storage/)
 await assert.rejects(w.api.read("other",2),/storage/)
 w.rows[1].rev=3;await assert.rejects(w.api.read("fixture",1),/storage/)
 w.rows[1].rev=2;w.rows[1].body="{";await assert.rejects(w.api.read("fixture"),/storage/)
})
test("concurrent and lost-response writes never duplicate awards; rejected batch remains unchanged",async()=>{
 const t=row("mock-a",{status:0,xp:30})
 const w=world([t])
 const patch=[{id:"mock-a",status:2}]
 const results=await Promise.allSettled([w.api.write("fixture",1,patch,true),w.api.write("fixture",1,patch,true)])
 assert.equal(results.filter(x=>x.status==="fulfilled").length,1)
 assert.equal(w.rows.length,2);assert.equal(w.api.restore(await w.api.read("fixture")).exp,30)
 await assert.rejects(w.api.write("fixture",1,patch,true),/conflict/)
 assert.equal(w.rows.length,2)
 const lost=world([t]);lost.setLost();await assert.rejects(lost.api.write("fixture",1,patch,true),/conflict/)
 assert.equal(lost.api.restore(await lost.api.read("fixture")).exp,30)
 const fail=world([t]);fail.setFail();await assert.rejects(fail.api.write("fixture",1,patch,true),/storage/);assert.equal(fail.rows.length,1)
})
test("patch array not mutated by linked-entry generation; invalid patch denied",async()=>{
 const w=world([row("mock-car",{section:7,kind:5,date:"2000-01-01",cost:20}),row("linked-mock-car",{section:10,kind:7,date:"2000-01-01",cost:20})])
 const patches=[{id:"mock-car",cost:40}]
 const a=await w.api.write("fixture",2,patches,false)
 assert.equal(patches.length,1);assert.equal(a.length,4);assert.equal(a[3].task.id,"linked-mock-car");assert.equal(a[3].task.cost,40)
 await assert.rejects(w.api.write("fixture",4,[null],false),/invalid/)
 assert.equal(w.rows.length,4)
})
test("import rejects duplicate award, malformed revision, extra snapshot and mismatched record IDs before publishing",async()=>{
 const task=row("mock-a",{status:2,xp:30},30)
 for(const variant of ["duplicate","revision","snapshot","records","award"]){
  const w=world([]),log=variant==="duplicate"?[task,task]:variant==="snapshot"?[{...task,snap:[]}]:variant==="award"?[{...task,award:null}]:[task]
  const r=w.api.restore(log)
  const d={format:"MOU-001/1",revision:variant==="revision"?-1:log.length,log,records:variant==="records"?[{...task.task,id:"mock-other"}]:r.all,exp:r.exp,lv:r.lv,sp:r.sp}
  await assert.rejects(w.api.recover("fixture",0,"import",{data:d,digest:JSON.stringify(d)}),/invalid/)
  assert.equal(w.rows.length,0);assert.equal(w.objects.size,0)
 }
 // Valid older projected rows may differ because daily recurring status is derived at read time.
 const w=world([]),r=w.api.restore([task]),d={format:"MOU-001/1",revision:1,log:[task],records:r.all,exp:r.exp,lv:r.lv,sp:r.sp}
 const a=await w.api.recover("fixture",0,"import",{data:d,digest:JSON.stringify(d)})
 assert.equal(a.length,1);assert.equal(w.rows.length,1)
})
test("nested snapshot and invalid task fields reject without altering base",()=>{
 const a=[row("mock-a")],before=JSON.stringify(a)
 for(const invalid of [row("mock-b",{status:9}),row("mock-b",{note:9}),row("mock-b",{arch:"false"}),row("mock-b",{cost:-1}),{...row("mock-b"),snap:[{}]},{...row("mock-b"),snap:[{...row("mock-c"),snap:[]}]}]){
  assert.throws(()=>mergeRead(a,1,{after:1,delta:[invalid]}),/event|snapshot/)
 }
 assert.equal(JSON.stringify(a),before)
 assert.equal(mergeRead(a,1,{after:1,delta:[]}),a)
 assert.equal(mergeRead(a,1,{after:1,delta:[{...row("mock-b"),snap:[row("mock-c")]}]}).length,2)
})
test("API malformed offset, denial and storage failures are explicit and never cacheable",async()=>{
 let identity="fixture",reads=0
 const src=read("api/route.ts")
 const api=run(src.slice(src.indexOf("async function id")),{
  URL,Response,ownerOnly:x=>x==="fixture"?x:null,getChatGPTUser:async()=>({userId:identity}),
  read:async(_,after)=>{reads++;if(after===3)throw Error("storage");return []},checkpoint:async()=>{},daily:async()=>[],write:async()=>{throw Error("conflict")}
 },"({GET,POST})")
 const req=q=>new Request("https://fixture.invalid/api"+q)
 for(const q of ["?after=-1","?after=3.5","?after=abc","?after=","?after=999999999999999999999"]){
  const r=await api.GET(req(q));assert.equal(r.status,400);assert.match(r.headers.get("cache-control"),/no-store/)
 }
 assert.equal(reads,0)
 const r=await api.GET(req("?after=3"));assert.equal(r.status,503);assert.match(r.headers.get("cache-control"),/no-store/)
 identity="other";const denied=await api.GET(req(""));assert.equal(denied.status,401);assert.match(denied.headers.get("cache-control"),/no-store/)
 const p=await api.POST(new Request("https://fixture.invalid/api",{method:"POST",headers:{"content-type":"application/json"},body:"{}"}));assert.equal(p.status,403);assert.match(p.headers.get("cache-control"),/no-store/)
})
test("MCP parse errors, invalid envelopes, denials and unknown methods do not leak or cache",async()=>{
 const src=read("mcp/route.ts")
 const post=run(src.slice(src.indexOf("const tools=")),{Response,ownerOnly:x=>x==="fixture"?x:null},"POST")
 for(const [body,code] of [["{",-32700],["null",-32600],["[]",-32600],["{}",-32600]]){
  const r=await post(new Request("https://fixture.invalid/mcp",{method:"POST",body}))
  assert.equal(r.status,400);assert.equal((await r.json()).error.code,code);assert.match(r.headers.get("cache-control"),/no-store/)
 }
 for(const [identity,method,status] of [["other","tools/list",401],["fixture","unknown",200],["other","notifications/initialized",202]]){
  const r=await post(new Request("https://fixture.invalid/mcp",{method:"POST",headers:{"oai-authenticated-user-id":identity},body:JSON.stringify({id:1,method})}))
  assert.equal(r.status,status);assert.match(r.headers.get("cache-control"),/no-store/)
 }
})
test("optimized replay keeps reference semantics including seed-completed recurring and restore",()=>{
 const seed=[row("seed-done",{status:2,kind:1}).task,row("seed-other",{status:2,section:3}).task]
 // Reconstruct the previous replay's relevant loop exactly, preserving the same fixture rules.
 const reference=replaySrc.replace("const old=map.get(e.task.id),t={...blank,...old,...e.task}","const t={...blank,...map.get(e.task.id),...e.task}").replace("!t.section&&(t.kind===1||t.kind===2)&&!cache.seedCompleted?.has(t.id)&&t.status===2","recurring(t)&&t.status===2").replace("if(old?.status!==2","if(map.get(t.id)?.status!==2")
 const old=run(reference,{blank,seed},"restore"),next=run(replaySrc,{blank,seed},"restore")
 const log=Array.from({length:50000},(_,i)=>row(i%17===0?"seed-done":"mock-"+i%257,{kind:i%3,status:i%4,period:"2000-01-01"},i%4===2?30:0))
 for(const a of [[],log.slice(0,75),log,[...log.slice(0,100),{...row("restore"),snap:log.slice(0,15)},...log.slice(48000)]]){
  const x=old(a,"2000-02-01"),y=next(a,"2000-02-01")
  assert.equal(JSON.stringify(x.all),JSON.stringify(y.all));assert.equal(x.exp,y.exp);assert.equal(x.sp,y.sp);assert.deepEqual([...x.paid],[...y.paid])
 }
})

test("source guards: all write replies validated, vault denial fails closed, active reader cache matches worker",()=>{
 const page=read("page.tsx"),vault=read("vault.tsx"),worker=readFileSync("sites-v23/public/mou-sw.js","utf8")
 assert.ok(page.includes('const a=mergeRead(currentLog.current,0,value)'))
 assert.ok(page.includes('mergeRead(currentLog.current,0,await r.json())'))
 assert.ok(page.includes('request.current++;lastDay.current="";setIssue("network");W(true)'))
 assert.ok(vault.includes('if(r.status===401||r.status===403){onDenied();return}'))
 assert.ok(vault.includes('const rows=mergeRead([],0,s.log)'))
 const name=worker.match(/const name="([^"]+)"/)[1];assert.ok(vault.includes('const readerCache="'+name+'"'))
})
