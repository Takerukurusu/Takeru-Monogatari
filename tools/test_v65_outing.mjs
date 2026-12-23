import test from "node:test"
import assert from "node:assert/strict"
import {outingRows,outingChecklist,externalWait,validPlanDay} from "../sites-v23/app/outing-logic.ts"
const day="2035-01-10",t=(id,patch={})=>({id,title:"虚构任务 "+id,next:"虚构下一步",section:0,kind:0,status:0,arch:false,action:1,date:"",due:"",priority:false,...patch})
const a=t("a",{date:day}),b=t("b",{due:"2035-01-09"}),c=t("c",{kind:5,action:0}),d=t("d",{status:3,action:2}),e=t("e",{prerequisiteId:"c"}),f=t("f",{prerequisiteId:"missing"}),g=t("g",{due:"2035-02-30"}),h=t("h",{status:2}),i=t("i",{arch:true}),j=t("j",{kind:7}),k=t("k",{section:10})
const all=[a,b,c,d,e,f,g,h,i,j,k]
test("active only, no duplicates, overdue before today",()=>{
 const rows=outingRows([...all,a],all,day)
 assert.equal(rows.length,7);assert.deepEqual(rows.slice(0,2).map(x=>x.task.id),["b","a"])
})
test("waiting, action reply, blocked and invalid dates stay distinct",()=>{
 const map=new Map(outingRows(all,all,day).map(r=>[r.task.id,r.state]))
 assert.equal(map.get("c"),"external-wait");assert.equal(map.get("d"),"ready");assert.equal(map.get("e"),"prerequisite");assert.equal(map.get("f"),"review");assert.equal(map.get("g"),"review")
 assert.equal(externalWait(t("x",{kind:5,action:2})),false)
})
test("explicit fields only, unknown never converted to zero or fabricated",()=>{
 const rows=outingRows(all,all,day)
 const selected=outingChecklist(rows,["a","a","e","j","not-found"],{a:{place:" 虚构地点 ",fee:"0",materials:" "}})
 assert.equal(selected.length,2);assert.equal(selected[0].fields.place,"虚构地点");assert.equal(selected[0].fields.fee,"0")
 assert.deepEqual(selected[0].unknown,["time","transport","materials"]);assert.equal(selected[1].ready,false)
})
test("date validation and future planning are deterministic",()=>{
 assert.ok(validPlanDay(day));assert.equal(validPlanDay("2035-02-30"),false);assert.deepEqual(outingRows(all,all,""),[])
 assert.equal(outingRows([t("x",{date:"2035-01-12"})],[],day)[0].timing,"future")
})
test("no task mutation from selecting and editing details",()=>{
 const before=JSON.stringify(all);outingChecklist(outingRows(all,all,day),["b"],{b:{fee:"500"}});assert.equal(JSON.stringify(all),before)
})
