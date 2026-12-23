import test from "node:test"
import assert from "node:assert/strict"
import {bridgeKey,createBridgeSnapshot,clipboardText,parseBridgeResponse} from "../sites-v23/app/daily-check-bridge.ts"
const day="2026-12-24",reviewId="fixture-session-123",t=(id,extra={})=>({id,title:"fixture private title "+id,note:"PRIVATE NOTE",next:"PRIVATE MATERIAL",xp:800,section:0,kind:0,status:0,arch:false,action:1,priority:false,date:"",due:day,cat:0,...extra})
const tasks=[t("secret1"),t("secret2"),t("finished",{status:2}),t("other",{section:1}),t("arch",{arch:true})]
const snap=createBridgeSnapshot(tasks,tasks,day,1,reviewId,false,t=>t.title)
const valid={version:1,session:reviewId,day,summary:"fixture",suggestions:[{slot:1,intent:"review",date:"",reason:"check"}]}
test("export includes only active tasks, randomized session aliases, minimal data and no actual IDs or titles by default",()=>{
 assert.equal(snap.payload.tasks.length,2)
 const text=clipboardText(snap,false)
 for(const secret of ["secret1","secret2","PRIVATE NOTE","PRIVATE MATERIAL","800","fixture private title"])assert.ok(!text.includes(secret),secret)
 assert.equal(snap.ids.length,2);assert.ok(!text.includes(snap.key))
})
test("explicit titles opt in; bound and omit surplus tasks",()=>{
 const many=Array.from({length:30},(_,i)=>t("id"+i))
 const s=createBridgeSnapshot(many,many,day,1,reviewId,true,t=>t.title)
 assert.equal(s.payload.tasks.length,16);assert.equal(s.payload.omitted,14)
 assert.ok(clipboardText(s,true).includes("fixture private title"))
})
test("valid JSON suggestions are read-only, known slots and date constraints",()=>{
 assert.deepEqual(parseBridgeResponse(JSON.stringify(valid),snap,snap.key),valid)
 assert.ok(parseBridgeResponse(JSON.stringify({...valid,suggestions:[{slot:2,intent:"reschedule",date:"2026-12-25",reason:"fixture"}]}),snap,snap.key))
})
test("reject duplicate/unknown slots, bogus reward/extra keys, stale session/day/revision and invalid dates",()=>{
 const p=valid.suggestions[0]
 for(const x of [{...valid,session:"other-token"},{...valid,day:"2026-12-25"},{...valid,suggestions:[{...p,slot:3}]},{...valid,suggestions:[p,p]},{...valid,suggestions:[{...p,xp:80}]},{...valid,suggestions:[{...p,intent:"complete"}]},{...valid,suggestions:[{...p,intent:"reschedule",date:"2026-02-30"}]},{...valid,suggestions:[{...p,intent:"followup",date:"2026-12-23"}]},{...valid,save:true}])assert.equal(parseBridgeResponse(JSON.stringify(x),snap,snap.key),null)
 assert.equal(parseBridgeResponse(JSON.stringify(valid),snap,bridgeKey(tasks,tasks,day,2)),null)
 assert.equal(parseBridgeResponse("x".repeat(12001),snap,snap.key),null)
})
test("only a single JSON fenced response accepted; no commands or trailing commentary",()=>{
 assert.deepEqual(parseBridgeResponse("\x60\x60\x60json\n"+JSON.stringify(valid)+"\n\x60\x60\x60",snap,snap.key),valid)
 assert.equal(parseBridgeResponse("run this\n"+JSON.stringify(valid),snap,snap.key),null)
})
