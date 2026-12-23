import test from "node:test"
import assert from "node:assert/strict"
import {localAdvice,cloudInput,parseAdvisorInput,parseAdvisorResult} from "../sites-v23/app/motuan-advisor-logic.ts"
import {requestAdvice,ADVISOR_MODEL} from "../sites-v23/app/advisor-provider.ts"
const today="2026-12-24"
const t=(id,extra={})=>({id,title:"fixture "+id,section:0,kind:0,status:0,arch:false,action:1,priority:false,date:"",due:"",cat:0,...extra})
test("local plan excludes completed, archived, private sections and award rows",()=>{
 const rows=[t("x",{status:2}),t("a",{arch:true}),t("b",{section:9}),t("c",{kind:7}),t("d"),t("e",{due:"2026-12-23"}),t("f",{due:today}),t("g",{date:today})]
 const before=JSON.stringify(rows),out=localAdvice(rows,rows,today)
 assert.deepEqual(out.doNow.map(x=>x.task.id),["e","f","g","d"])
 assert.equal(JSON.stringify(rows),before)
})
test("low energy keeps urgent items and reduces ordinary tasks",()=>{
 const rows=[t("a",{due:today}),t("b",{due:today}),t("c",{due:"2026-12-23"}),t("d"),t("e"),t("f")]
 assert.deepEqual(localAdvice(rows,rows,today,"low").doNow.map(x=>x.task.id),["c","a","b"])
 assert.equal(localAdvice(rows.slice(3),rows,today,"low").doNow.length,2)
})
test("future plans, waiting triggers and unmet prerequisites stay out of action list",()=>{
 const rows=[t("p",{date:"2026-12-31"}),t("q",{prerequisiteId:"p",due:today}),t("r",{kind:5,action:0}),t("s",{prerequisiteId:"absent"}),t("bad",{date:"2026-02-31"}),t("late",{date:"2026-12-22"})]
 const out=localAdvice(rows,rows,today)
 assert.deepEqual(out.doNow.map(x=>x.task.id),["late"])
 assert.deepEqual(out.waiting.map(x=>x.id),["p","q","r"])
 assert.deepEqual(out.review.map(x=>x.id),["s","bad"])
})
test("completed prerequisite is honored and cyclic or invalid dates are reviewed",()=>{
 const done=t("p",{status:2,arch:true}),q=t("q",{prerequisiteId:"p",date:today}),cyclic=t("c",{prerequisiteId:"c"})
 const rows=[done,q,cyclic]
 assert.deepEqual(localAdvice(rows,rows,today).doNow.map(x=>x.task.id),["q"])
 assert.deepEqual(localAdvice(rows,rows,today).review.map(x=>x.id),["c"])
 assert.deepEqual(localAdvice(rows,rows,"2026-02-31"),{doNow:[],waiting:[],review:[]})
})
test("cloud projection is minimal and titles opt in",()=>{
 const rows=[t("SECRET_ID",{note:"SECRET_NOTE",cost:999,xp:77,title:"PRIVATE_TITLE",due:today})]
 const plan=localAdvice(rows,rows,today)
 const masked=cloudInput(plan.doNow,"请规划",x=>x.title,false)
 assert.equal(masked.tasks[0].slot,1)
 assert.equal(masked.tasks[0].title,"")
 assert.ok(!/SECRET|PRIVATE_TITLE|999|xp/.test(JSON.stringify(masked)))
 assert.equal(cloudInput(plan.doNow,"请规划",x=>x.title,true).tasks[0].title,"PRIVATE_TITLE")
 assert.deepEqual(parseAdvisorInput(masked),masked)
})
test("malformed, oversized or private additional fields fail closed",()=>{
 const input=cloudInput(localAdvice([t("a")],[t("a")],today).doNow,"计划",x=>x.title,false)
 for(const bad of [null,[],{...input,question:"X".repeat(161)},{...input,ownerId:"bad"},{...input,tasks:[{...input.tasks[0],note:"bad"}]},{...input,tasks:[{...input.tasks[0],slot:2}]},{...input,tasks:[{...input.tasks[0],due:"2026-02-31"}]}])assert.equal(parseAdvisorInput(bad),null)
})
test("provider parses only validated results and makes zero calls when unavailable or input invalid",async()=>{
 const input=cloudInput(localAdvice([t("a")],[t("a")],today).doNow,"计划",x=>x.title,false)
 let calls=0
 const provider={run:async(model,args)=>{calls++;assert.equal(model,ADVISOR_MODEL);assert.equal(args.max_tokens,300);assert.equal(args.messages[1].content,JSON.stringify(input));return {response:'{"summary":"先做必要事项","order":[1]}'}}}
 assert.deepEqual(await requestAdvice(input,null),{ok:false,reason:"disabled"})
 assert.deepEqual(await requestAdvice({...input,tasks:[]},provider),{ok:false,reason:"invalid"})
 assert.equal(calls,0)
 assert.deepEqual(await requestAdvice(input,provider),{ok:true,result:{summary:"先做必要事项",order:[1]}})
 assert.equal(calls,1)
 assert.deepEqual(await requestAdvice(input,{run:async()=>{throw Error("quota")}}),{ok:false,reason:"unavailable"})
 assert.deepEqual(await requestAdvice(input,{run:async()=>({response:'{"summary":"fake","order":[2]}'})}),{ok:false,reason:"unavailable"})
})
test("assistant proposals cannot include writes, unknown IDs, duplicates or unchecked large text",()=>{
 for(const bad of [{summary:"x",order:[2]},{summary:"x",order:[1,1]},{summary:"x",order:[1],changes:[]},{summary:"x".repeat(301),order:[1]},{summary:"x",order:[0]},{summary:"x",order:[]}])assert.equal(parseAdvisorResult(bad,1),null)
})

test("UI and owner-only route are opt-in and read-only",async()=>{
 const {readFileSync}=await import("node:fs")
 const route=readFileSync("sites-v23/app/advisor/route.ts","utf8")
 const ui=readFileSync("sites-v23/app/motuan-advisor.tsx","utf8")
 const page=readFileSync("sites-v23/app/page.tsx","utf8")
 assert.ok(route.includes('bindings.MOU_ADVISOR_FREE_ONLY==="1"')&&route.includes("source.ownerId"))
 assert.ok(route.indexOf("if(!await ownerAllowed())",route.indexOf("export async function POST"))<route.indexOf("const provider=model()"))
 assert.ok(route.includes('r.headers.get("x-mou")!=="advisor"')&&route.includes("bytes>LIMIT"))
 assert.ok(!route.includes('from "../store"')&&!route.includes('from "../../db"'))
 assert.ok(ui.includes('useState(false)')&&ui.includes('onClick={()=>void send()}')&&ui.includes("shareTitles"))
 assert.ok(page.includes("<MotuanAdvisor tasks={live}")&&page.includes("privateMode={!entry.publicFixture}"))
})
