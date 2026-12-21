import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {join} from "node:path"
import {pathToFileURL} from "node:url"

const app=join(process.env.OUTPUT,"sites-v23/app")
const read=file=>readFileSync(join(app,file),"utf8")
const {ratings,challenge,curve,oilGauge,memoryKind,paintWeather,tiles,seals}=await import(pathToFileURL(join(app,"visual-core.ts")))
const {paint,summary}=await import(pathToFileURL(join(app,"visual-card.ts")))
const page=read("page.tsx"),css=read("globals.css"),widgets=read("widgets.tsx")
const tokyo=stamp=>new Date(stamp+32400000).toISOString().slice(0,10)
const task=(id,opts={})=>({id,kind:0,section:0,arch:false,status:0,due:"",date:"",...opts})
test("weekly JST Monday and December rollover",()=>{
 const w=challenge(["2031-12-30","2031-12-31","2032-01-01"],"2032-01-01",[])
 assert.equal(w.start,"2031-12-29")
 assert.equal(w.end,"2032-01-04")
 assert.equal(w.streak,1)
})
test("week ignores repeats, impossible, and future days",()=>{
 const w=challenge(["2032-02-29","2032-02-29","2032-02-30","2032-03-01"],"2032-02-29",[])
 assert.equal(w.total,1)
 assert.equal(w.days.filter(Boolean).length,1)
})
test("streak carries through open week and expires after missed week",()=>{
 const days=["2032-02-23","2032-02-24","2032-02-25","2032-03-01","2032-03-02","2032-03-03"]
 assert.equal(challenge(days,"2032-03-10",[]).streak,2)
 assert.equal(challenge(days.slice(1),"2032-03-10",[]).streak,1)
 assert.equal(challenge(days,"2032-03-15",[]).streak,0)
})
test("recommend only open tasks within weekly scope, no mutations",()=>{
 const input=[task("priority",{priority:true}),task("late",{due:"2032-01-01"}),task("daily",{kind:1}),
   task("later",{due:"2033-01-01"}),...[{kind:7},{arch:true},{section:15},{status:2}].map((x,i)=>task(i,{priority:true,...x}))]
 const snapshot=structuredClone(input)
 assert.deepEqual(challenge([],"2032-03-01",input).suggestions.map(t=>t.id),["late","priority","daily"])
 assert.deepEqual(input,snapshot)
})
test("previous radar ignores incomplete or unknown grades",()=>{
 assert.deepEqual(ratings("A｜B｜unknown｜C｜级 SS｜S｜D｜A｜B"),[4,3,0,2,6,5,1,4,3])
 assert.equal(ratings("").filter(Boolean).length,0)
 assert.match(widgets,/ratings\(previous\).every/)
})
test("rolling eight seven-day buckets respect Tokyo midnight",()=>{
 const rows=["2032-02-23T14:59:59Z","2032-02-23T15:00:00Z","2032-03-01T15:00:00Z","invalid"].map(stamp=>({stamp,award:10}))
 const result=curve(rows,"2032-03-01",tokyo)
 assert.equal(result.length,8)
 assert.deepEqual(result.map(x=>x.xp),[0,0,0,0,0,0,10,10])
})
test("maintenance ring boundaries and invalid readings",()=>{
 assert.equal(oilGauge(100,100,1600).ratio,1)
 assert.equal(oilGauge(1400,100,1600).level,"soon")
 assert.equal(oilGauge(1600,100,1600).level,"due")
 assert.deepEqual(oilGauge(1666,100,1600),{left:-66,ratio:0,level:"due"})
 assert.equal(oilGauge(10,20,30),null)
 assert.equal(oilGauge(10,10,10),null)
})
test("47 distinct in-bounds cells and accessible names",()=>{
 assert.equal(new Set(tiles.map(x=>x.join())).size,47)
 assert.ok(tiles.every(([x,y])=>x>=1&&x<=11&&y>=1&&y<=15))
 assert.match(read("visual-map.tsx"),/aria-label=\{name\} aria-pressed=\{visited\}/)
 assert.match(widgets,/JapanTiles selected=\{set\} choose=\{A\}/)
})
test("regional seals only for complete regions, duplicates ignored",()=>{
 const groups=JSON.parse(widgets.match(/const regions=(\[.*\])/)[1])
 assert.deepEqual(groups.flat(),Array.from({length:47},(_,i)=>i))
 assert.equal(seals(groups,[0,0,1,2]).filter(m=>m.total===m.got).length,1)
 assert.equal(seals(groups,groups.flat()).filter(m=>m.total===m.got).length,8)
})
test("timeline filters retain private media loader and existing editor",()=>{
 assert.equal(memoryKind(task("a",{section:15,next:"fixture"}),new Set()),"photo")
 assert.equal(memoryKind(task("b"),new Set(["b"])),"milestone")
 assert.equal(memoryKind(task("m",{section:15}),new Set()),"memo")
 assert.equal(memoryKind(task("t"),new Set()),"task")
 assert.match(read("collection.tsx"),/loading="lazy" src=\{"\/media\?id="\+t.next\}/)
})
test("seasonal and explicit weather coexist, disabled stays disabled",()=>{
 assert.equal(paintWeather(12,0,null),4)
 assert.equal(paintWeather(1,2,null),2)
 assert.equal(paintWeather(1,5,null),5)
 assert.equal(paintWeather(7,5,73),4)
 assert.match(widgets,/fx>0&&fx<4/)
})
test("theme stays separate from time selection and save transport",()=>{
 assert.match(page,/onPick=\{palette=>set\(\{palette\}\)\}/)
 for(let i=0;i<4;i++)assert.ok(css.includes('[data-palette="'+i+'"]'))
 assert.match(page,/theme=\{opts.theme\}/)
})
test("medal metal tiers and local-only announcement",()=>{
 assert.match(read("medals.tsx"),/data-tier=\{c.tier\}/)
 assert.match(page,/local=\{undo\?\.rev===log.length\}/)
 assert.match(read("visual-unlock.tsx"),/local&&revision>old.revision&&count>old.count/)
})
test("effects keep opt-out, reduced motion, no interaction interception",()=>{
 assert.match(page,/opts.motion&&<RewardPixels/)
 assert.match(css,/prefers-reduced-motion:reduce\)\{\s*\.vSky>\*,\.vBurst i,\.vRising/)
 assert.match(css,/\.vBurst \{[^}]*pointer-events:none/)
})
test("year card only includes valid dated totals",()=>{
 const s=summary(2032,["2032-02-29","2032-02-29","2031-12-31","2032-02-30"],[5,-3,NaN,10])
 assert.deepEqual([s.days,s.done,s.xp,s.monthly.length],[1,2,15,12])
 assert.deepEqual(Object.keys(s),["year","done","days","xp","monthly"])
})
test("no private record strings on the card, no external assets",()=>{
 const strings=[]
 const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),fillText:s=>strings.push(s)},
   {get:(o,k)=>o[k]||(()=>{})})
 paint(context,{...summary(2032,[],[]),title:"private",note:"secret",next:"mock.jpg"},false)
 assert.ok(strings.includes("2032"))
 assert.doesNotMatch(strings.join(" "),/private|secret|mock.jpg/)
 assert.match(read("visual-postcard.tsx"),/toDataURL\("image\/png"\)/)
})
test("new components introduce no storage, network, writes or HTML injection",()=>{
 for(const f of ["week","map","drive","growth","theme","fx","postcard","sky","unlock"]){
   assert.doesNotMatch(read("visual-"+f+".tsx"),/fetch\(|localStorage|sessionStorage|\.save\(|dangerouslySetInnerHTML|XMLHttpRequest/)
 }
})
