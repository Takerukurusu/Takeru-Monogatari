import test from "node:test"
import assert from "node:assert/strict"
import {blank} from "../sites-v23/app/data.ts"
import {eveningSummary} from "../sites-v23/app/evening-summary.ts"
const day="2035-01-10",todayStamp="2035-01-10T01:00:00Z",oldStamp="2035-01-09T01:00:00Z"
const t=(id,patch={})=>({...blank,id,title:"虚构 "+id,...patch})
const a=t("a",{status:0}),b=t("b",{status:2,date:"2035-01-09"}),c=t("c",{status:0}),d=t("d",{status:0,kind:5,action:0,due:day}),e=t("e",{status:0,action:2,date:"2035-01-11"}),f=t("f",{status:0,priority:true,due:"2035-01-11"}),g=t("g",{status:0,prerequisiteId:"d"})
const base={tasks:[a,b,c,d,e,f,g],xp:0}
const doneA={...a,status:2},doneC={...c,status:2},log=[{task:doneA,stamp:todayStamp},{task:doneA,stamp:todayStamp},{task:doneC,stamp:todayStamp},{task:c,stamp:todayStamp},{task:b,stamp:oldStamp}]
const all=[doneA,b,c,d,e,f,g]
test("only actual today completion, no old or duplicate or reopened task",()=>{
 const s=eveningSummary(log,base,all,all,day);assert.deepEqual(s.completed.map(t=>t.id),["a"])
})
test("external wait is separated, urgent original dates surfaced, own reply actionable",()=>{
 const s=eveningSummary(log,base,all,all,day)
 assert.deepEqual(s.waiting.map(r=>r.task.id),["d"]);assert.deepEqual(s.urgent.map(r=>r.task.id),["d"])
 assert.ok(s.review.some(r=>r.task.id==="g"));assert.ok(s.focus.some(r=>r.task.id==="e"));assert.ok(!s.focus.some(r=>r.task.id==="d"||r.task.id==="g"))
})
test("snapshot/rewind consistency filters superseded completion",()=>{
 const undo=[{task:doneA,stamp:todayStamp},{task:t("snapshot",{section:14}),stamp:todayStamp,snap:[]}]
 const s=eveningSummary(undo,base,base.tasks,base.tasks,day);assert.equal(s.completed.length,0)
})
test("today is Tokyo day; invalid history does not fabricate a completion",()=>{
 const stamp="2035-01-09T16:00:00Z"
 const s=eveningSummary([{task:doneA,stamp},{task:t("bad",{status:2}),stamp:"not-a-date"}],base,[doneA],[doneA],day)
 assert.equal(s.completed.length,1);assert.equal(s.tomorrow,"2035-01-11")
 assert.deepEqual(eveningSummary([],base,all,all,"2035-02-30").completed,[])
})
test("read only and low-energy mode retains due tasks",()=>{
 const before=JSON.stringify({log,all})
 const s=eveningSummary(log,base,all,all,day,"low")
 assert.ok(s.focus.some(r=>r.task.id==="f"));assert.equal(JSON.stringify({log,all}),before)
})
