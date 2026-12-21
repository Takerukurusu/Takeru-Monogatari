import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {join} from "node:path"
import {pathToFileURL} from "node:url"
const root=join(process.env.OUTPUT,"sites-v23/app")
const {briefing,countdown}=await import(pathToFileURL(join(root,"next-core.ts")))
const today="2032-02-28"
const task=(id,date="",due="",extra={})=>({id,arch:false,kind:0,section:0,status:0,priority:false,date,due,...extra})
const rows=(items,plan=[])=>briefing(items,today,plan).rows
test("one task with two dates appears once, both dates preserved",()=>{
 const r=rows([task("a","2032-02-29","2032-04-06")])
 assert.equal(r.length,1)
 assert.equal(r[0].day,"2032-02-29")
 assert.equal(r[0].due,"2032-04-06")
})
test("same-day dates appear once, distinct tasks remain distinct",()=>{
 const r=rows([task("b",today,today),task("a",today,today)])
 assert.deepEqual(r.map(x=>x.t.id),["a","b"])
})
test("earlier elapsed plan never eclipses a pending deadline",()=>{
 const r=rows([task("a","2032-02-01","2032-03-02")])
 assert.equal(r[0].day,"2032-03-02")
 assert.equal(r[0].bucket,3)
})
test("deadline earlier than planned date wins",()=>{
 assert.equal(rows([task("a","2032-03-06","2032-02-27")])[0].bucket,0)
})
test("30-day cutoff and leap day",()=>{
 const r=rows([task("a","","2032-03-29"),task("b","2032-03-30")])
 assert.deepEqual(r.map(x=>x.t.id),["a"])
 assert.equal(countdown(r[0].day,today,cn=>cn),"还剩 30 天")
})
test("Tokyo calendar day labels cross year and leap boundaries",()=>{
 const jp=(_,s)=>s,zh=s=>s
 assert.equal(countdown("2033-01-01","2032-12-31",jp),"あと1日")
 assert.equal(countdown("2032-03-01",today,zh),"还剩 2 天")
 assert.equal(countdown("2032-02-27",today,zh),"已过 1 天")
 assert.equal(countdown(today,today,jp),"今日")
})
test("undated priority and invalid dates",()=>{
 const r=rows([task("a","2032-02-31"),task("b"),task("c",today,"bad")],["b"])
 assert.deepEqual(r.map(x=>x.t.id),["c","b"])
 assert.equal(r[1].day,"")
})
test("counts align with expanded list and stay immutable",()=>{
 const items=Object.freeze([task("a",today),task("b","2032-02-26"),task("c","2032-03-02"),task("d"),task("e","2032-03-23")].map(Object.freeze))
 const b=briefing(items,today,["d"])
 assert.deepEqual(b.counts,[1,1,1,1])
 assert.equal(b.rows.length,5)
})
test("long schedules skip closed and archived, preserve every unique eligible ID",()=>{
 const items=Array.from({length:5000},(_,i)=>task(String(i),today,today,{arch:i%2===0,status:i%5===0?2:0}))
 const r=rows(items)
 assert.equal(r.length,2000)
 assert.equal(new Set(r.map(x=>x.t.id)).size,r.length)
})
test("single calculation, original editor, no extra network or storage",()=>{
 const page=readFileSync(join(root,"page.tsx"),"utf8")
 const ui=readFileSync(join(root,"brief.tsx"),"utf8")
 assert.equal(page.split("briefing(").length,2)
 assert.match(page,/schedule=useMemo\(\(\)=>briefing/)
 assert.match(page,/Quick\(false\);open\(t\)/)
 assert.doesNotMatch(ui,/fetch\(|localStorage|save\(/)
 assert.match(ui,/rows.slice\(0,limit\)/)
})
