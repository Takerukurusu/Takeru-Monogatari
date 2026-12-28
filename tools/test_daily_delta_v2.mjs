import test from "node:test"
import assert from "node:assert/strict"
import {blank} from "../sites-v23/app/data.ts"
import {newCheckpoint,createDeltaSnapshot,reviewSlots,readCheckpoint,deltaKey,clipboardDelta,parseDeltaResponse} from "../sites-v23/app/daily-check-delta.ts"
const today="2035-02-02",nonce="fixture-1234",first=newCheckpoint("fixed-salt-test"),task=(i,extra={})=>({...blank,id:"fiction-"+i,title:"架空 "+i,note:"DO-NOT-EXPORT",cost:777,xp:888,...extra})
const prepare=(tasks,checkpoint=first,o={})=>createDeltaSnapshot(tasks,o.all??tasks,o.today??today,o.rev??1,nonce,checkpoint,o.titles??false,t=>t.title,o.mode??"delta")
const slots=s=>s.local.map((_,i)=>i+1)
test("batch 16 + remainder only after explicit local review",async()=>{
 const tasks=Array.from({length:20},(_,i)=>task(i)),a=await prepare(tasks);assert.equal(a.local.length,16);assert.equal(a.payload.omitted,4)
 assert.equal(reviewSlots(first,a,[],a.key),null)
 const checkpoint=reviewSlots(first,a,slots(a),a.key);assert.equal(Object.keys(checkpoint.entries).length,16)
 const b=await prepare(tasks,checkpoint);assert.equal(b.local.length,4);const done=reviewSlots(checkpoint,b,slots(b),b.key);assert.equal((await prepare(tasks,done)).local.length,0)
 assert.ok(!JSON.stringify(done).includes("fiction-"));assert.ok(!JSON.stringify(done).includes("架空"));assert.ok(readCheckpoint(JSON.stringify(done)))
})
test("payload privacy, explicit opt-in and immutable real-shaped tasks",async()=>{
 const tasks=[task(1)],before=JSON.stringify(tasks),a=await prepare(tasks);const exportText=clipboardDelta(a,false);assert.ok(!exportText.includes("fiction-"));assert.ok(!exportText.includes("DO-NOT-EXPORT"));assert.ok(!exportText.includes("架空"));assert.ok(!exportText.includes("777"));assert.ok(!exportText.includes("888"));assert.ok((await prepare(tasks,first,{titles:true})).payload.tasks[0].title);assert.equal(JSON.stringify(tasks),before)
})
test("same day, changed task, prerequisite, full fallback, day rollover",async()=>{
 const a=task(1,{due:"2035-02-01"}),b=task(2,{prerequisiteId:a.id}),ts=[a,b],s=await prepare(ts),ck=reviewSlots(first,s,slots(s),s.key);assert.equal((await prepare(ts,ck)).local.length,0)
 const changed=[{...a,status:2},b],d=await prepare(changed,ck,{rev:2});assert.equal(d.local.length,1);assert.ok(d.payload.tasks[0].reasons.includes("changed"));assert.equal((await prepare(ts,ck,{mode:"full"})).local.length,2)
 const next=await prepare(ts,ck,{today:"2035-02-03"});assert.ok(next.payload.tasks.some(x=>x.reasons.includes("overdue")))
})
test("strict response, stale key and duplicated review slots reject",async()=>{
 const tasks=[task(1)],s=await prepare(tasks),p={slot:1,intent:"consider_complete",date:"",reason:"verify"},response={version:2,session:nonce,day:today,summary:"fixture",suggestions:[p]},parse=v=>parseDeltaResponse(JSON.stringify(v),s,s.key);assert.ok(parse(response));assert.equal(parse({...response,session:"bad"}),null);assert.equal(parse({...response,suggestions:[p,p]}),null);assert.equal(parse({...response,award:1}),null);assert.equal(parse({...response,suggestions:[{...p,intent:"reschedule",date:"2035-01-01"}]}),null);assert.equal(parseDeltaResponse(JSON.stringify(response),s,deltaKey(tasks,tasks,today,2)),null);assert.equal(reviewSlots(first,s,[1,1],s.key),null);assert.equal(reviewSlots(first,s,[1],"stale"),null)
})
test("corrupt checkpoint ignored; no raw record persistence",()=>{assert.equal(readCheckpoint('{"version":2,"salt":"fixture-salt","lastDay":"","entries":{"raw-id":{"signature":"raw-title","day":"2035-02-02"}}}'),null);assert.equal(readCheckpoint('{"version":1}'),null);assert.ok(readCheckpoint(JSON.stringify(first)))})
