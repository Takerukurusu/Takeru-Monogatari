// Offline fictional owner identity and payload; no production route or storage.
import test from "node:test"
import assert from "node:assert/strict"
import {blank,restore} from "../sites-v23/app/data.ts"
import {baselineResponse} from "../sites-v23/app/baseline-response.ts"
import {configuredBaseline} from "../sites-v23/app/baseline/source.ts"
const anchors=["r1-0","r1-1","r1-3","r2-0","r2-8","r2-10","r2-11","r3-4","r6-0","r6-1"]
const owner="fictional-owner",payload={version:1,date:"2035-06-15",xp:550,tasks:[{...blank,id:"demo-a",title:"Fictional baseline",status:2},...anchors.map(id=>({...blank,id,section:Number(id[1])}))]}
const secure=r=>{assert.equal(r.headers.get("cache-control"),"private, no-store");assert.equal(r.headers.get("x-content-type-options"),"nosniff");assert.equal(r.headers.get("referrer-policy"),"no-referrer")}
test("anonymous or wrong identity never loads the source",async()=>{
 let calls=0;const source={ownerId:owner,load(){calls++;return payload}}
 for(const [id,status] of [[null,401],["fictional-other",403],[owner+" ",403],["",401]]){
  const r=await baselineResponse(id,source);assert.equal(r.status,status);secure(r);assert.equal(await r.text(),"")
 }
 assert.equal(calls,0)
})
test("unconfigured public tree fails closed for authenticated users",async()=>{
 assert.equal(configuredBaseline(),null)
 const r=await baselineResponse(owner,configuredBaseline());assert.equal(r.status,403);secure(r);assert.equal(await r.text(),"")
})
test("owner receives only the baseline payload, matching restore baseline",async()=>{
 const r=await baselineResponse(owner,{ownerId:owner,load:()=>payload});secure(r);assert.equal(r.status,200)
 const result=await r.json();assert.deepEqual(result,payload);assert(!Object.hasOwn(result,"ownerId"));assert.equal(restore([],result.date,result).exp,550)
})
test("invalid source or failure returns empty no-store error",async()=>{
 for(const load of [()=>{throw Error("fictional failure")},()=>({...payload,version:2}),()=>({...payload,xp:-1}),()=>({...payload,tasks:[]}),()=>({...payload,date:"2035-02-30"}),()=>({...payload,tasks:[{id:"partial"}]}),()=>({...payload,tasks:[payload.tasks[0],payload.tasks[0]]})]){
  const r=await baselineResponse(owner,{ownerId:owner,load});secure(r);assert.equal(r.status,503);assert.equal(await r.text(),"")
 }
})

test("server rejects every absent or misplaced required anchor just like bootstrap",async()=>{
 for(const id of anchors){
  for(const tasks of [payload.tasks.filter(t=>t.id!==id),payload.tasks.map(t=>t.id===id?{...t,section:0}:t)]){
   const r=await baselineResponse(owner,{ownerId:owner,load:()=>({...payload,tasks})})
   assert.equal(r.status,503,id);secure(r);assert.equal(await r.text(),"")
  }
 }
})
