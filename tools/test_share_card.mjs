import assert from "node:assert"
let n=0;const ok=(c,m)=>{assert(c,m);n++}
// transpile-free: logic is plain TS with types stripped by regex for this harness
import {readFileSync} from "node:fs"
let src=readFileSync(new URL("../sites-v23/app/share-card-logic.ts",import.meta.url),"utf8")
src=src.replace(/export type[^\n]*\n/,"").replace(/:ProgressCard/g,"").replace(/\(input:\{[^}]*\}\)/,"(input)")
 .replace(/\(v:number,max:number\)/,"(v,max)").replace(/\(v:string\)/g,"(v)").replace(/\(c\)/,"(c)")
 .replace(/export function/g,"function")
const {progressCard,cardFileName}=new Function(src+";return {progressCard,cardFileName}")()
const c=progressCard({lv:18,exp:1580,progress:200,need:1800,title:"虚构称号",chapter:"CHAPTER 06",date:"2026-12-24",done:42,cost:99999,note:"secret"})
ok(c.lv===18&&c.exp===1580,"basic")
ok(!("cost" in c)&&!("note" in c),"whitelist drops amounts/notes")
ok(progressCard({lv:0,exp:-5,progress:9999,need:100,title:"",chapter:"",date:"bad",done:-1}).progress===100,"progress clamped")
ok(progressCard({lv:1,exp:0,progress:0,need:0,title:"x".repeat(80),chapter:"a\nb",date:"2026-1-1",done:0,includeTitle:true}).title.length===40,"title capped")
ok(progressCard({lv:1,exp:0,progress:0,need:1,title:"",chapter:"a\nb",date:"",done:0}).chapter==="","control-char chapter dropped")
ok(progressCard({lv:1,exp:0,progress:0,need:1,title:"",chapter:"",date:"2026-1-1",done:0}).date==="","bad date dropped")
ok(cardFileName(c)==="Takeru-Lv18-2026-12-24.png","filename")
ok(Number.isNaN(progressCard({lv:NaN,exp:Infinity,progress:0,need:1,title:"",chapter:"",date:"",done:0}).exp)===false,"non-finite sanitized")
ok(progressCard({lv:1,exp:0,progress:0,need:1,title:"",chapter:"",date:"2026-02-30",done:0}).date==="","Feb 30 rejected")
ok(progressCard({lv:1,exp:0,progress:0,need:1,title:"",chapter:"",date:"2023-02-29",done:0}).date==="","non-leap Feb 29 rejected")
ok(progressCard({lv:1,exp:0,progress:0,need:1,title:"",chapter:"",date:"2024-02-29",done:0}).date==="2024-02-29","leap Feb 29 accepted")
ok(progressCard({lv:1,exp:0,progress:0,need:1,title:"秘密 99999円",chapter:"",date:"",done:0}).title==="","record title dropped by default")
ok(progressCard({lv:1,exp:0,progress:0,need:1,title:"虚构称号",chapter:"",date:"",done:0,includeTitle:true}).title==="虚构称号","title only on explicit opt-in")
ok(progressCard({lv:1,exp:0,progress:0,need:1,title:"",chapter:"私密备注 123",date:"",done:0}).chapter==="","free-text chapter dropped")
ok(progressCard({lv:1,exp:0,progress:0,need:1,title:"",chapter:"CHAPTER 6",date:"",done:0}).chapter==="CHAPTER 06","chapter code normalized")
console.log(`share-card ${n}/${n} PASS`)

