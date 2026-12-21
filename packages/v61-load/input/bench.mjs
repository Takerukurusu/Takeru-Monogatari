// Pure CPU comparison of home agenda preparation. No DOM, transport or real records.
import {performance} from "node:perf_hooks"
import {pathToFileURL} from "node:url"
import {join} from "node:path"
import assert from "node:assert/strict"
const load=dir=>import(pathToFileURL(join(dir,"sites-v23/app/next-core.ts")))
const before=await load(process.argv[2]),after=await load(process.argv[3])
const today="2032-04-01", delta=d=>(Date.parse(d)-Date.parse(today))/86400000
const live=Array.from({length:5000},(_,i)=>({id:"fixture-"+i,section:0,kind:0,status:0,arch:false,priority:false,
 date:"2032-04-0"+(i%7+1),due:"2032-04-0"+(i%7+1)}))
const agenda=live.flatMap(t=>[t.date,t.due].map((d,i)=>({t,d,i}))).sort((a,b)=>a.d.localeCompare(b.d))
function old(){
 const brief=before.briefing(live,today,[])
 const weekItems=agenda.filter(({d},i,items)=>delta(d)>=0&&delta(d)<7&&items.findIndex(x=>x.d===d&&x.t.id===items[i].t.id)===i)
 assert.equal(brief.rows.length,weekItems.length)
 return weekItems.length
}
const current=()=>after.briefing(live,today,[]).rows.length
function time(fn){
 const start=performance.now()
 assert.equal(fn(),live.length)
 return performance.now()-start
}
old();current()
const a=[],b=[]
for(let i=0;i<7;i++){
 if(i%2){b.push(time(current));a.push(time(old))}
 else{a.push(time(old));b.push(time(current))}
}
const median=x=>x.sort((a,b)=>a-b)[3].toFixed(2)
console.log("5000 tasks / 10000 date entries, 7 timed trials, median ms:",median(a),"->",median(b))
