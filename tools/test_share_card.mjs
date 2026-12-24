import assert from "node:assert"
let n=0;const ok=(c,m)=>{assert(c,m);n++}
// transpile-free: logic is plain TS with types stripped by regex for this harness
import {readFileSync} from "node:fs"
let src=readFileSync(new URL("../sites-v23/app/share-card-logic.ts",import.meta.url),"utf8")
src=src.replace(/export type[^\n]*\n/,"").replace(/:ProgressCard/g,"").replace(/\(input:\{[^}]*\}\)/,"(input)")
 .replace(/\(v:number,max:number\)/,"(v,max)").replace(/\(v:string\)/,"(v)").replace(/\(c:ProgressCard\)/,"(c)")
 .replace(/export function/g,"function")
const {progressCard,cardFileName}=new Function(src+";return {progressCard,cardFileName}")()
const c=progressCard({lv:18,exp:1580,progress:200,need:1800,title:"虚构称号",chapter:"CHAPTER 06",date:"2026-12-24",done:42,cost:99999,note:"secret"})
ok(c.lv===18&&c.exp===1580,"basic")
ok(!("cost" in c)&&!("note" in c),"whitelist drops amounts/notes")
ok(progressCard({lv:0,exp:-5,progress:9999,need:100,title:"",chapter:"",date:"bad",done:-1}).progress===100,"progress clamped")
ok(progressCard({lv:1,exp:0,progress:0,need:0,title:"x".repeat(80),chapter:"a\nb",date:"2026-1-1",done:0}).title.length===40,"title capped")
ok(progressCard({lv:1,exp:0,progress:0,need:1,title:"",chapter:"a\nb",date:"",done:0}).chapter==="ab","control chars stripped")
ok(progressCard({lv:1,exp:0,progress:0,need:1,title:"",chapter:"",date:"2026-1-1",done:0}).date==="","bad date dropped")
ok(cardFileName(c)==="Takeru-Lv18-2026-12-24.png","filename")
ok(Number.isNaN(progressCard({lv:NaN,exp:Infinity,progress:0,need:1,title:"",chapter:"",date:"",done:0}).exp)===false,"non-finite sanitized")
console.log(`share-card ${n}/${n} PASS`)
