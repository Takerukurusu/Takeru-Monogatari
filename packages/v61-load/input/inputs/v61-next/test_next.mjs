import register from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {batchPlan,briefing,health,months,vehicle} from "../sites-v23/app/next-core.ts"
const single=process.env.V61_FIXTURE_ONLY
const test=(name,run)=>{ if (!single || name.startsWith(single+":")) register(name,run) }
const {journey}=!single || single==="island" ? await import("../sites-v23/app/island.mjs") : {}
import {effective,tokyo} from "../sites-v23/app/data.ts"

const today="2032-03-01", future="2032-03-09"
const task=(id,changes={})=>({id,section:0,status:0,arch:false,kind:0,priority:false,action:1,date:"",due:"",...changes})
const event=(id,extra={})=>({task:task(id),stamp:"2032-02-29T15:00:00Z",...extra})
const app=p=>readFileSync(new URL("../sites-v23/app/"+p,import.meta.url),"utf8")
const page=app("page.tsx")
test("brief: excludes closed, archived, cancelled and non-task records",()=>{
  const items=[{status:2},{arch:true},{kind:7},{section:7}].map((t,i)=>task(String(i),{...t,due:today}))
  assert.deepEqual(briefing(items,today,[]).counts,[0,0,0,0])
})
test("brief: one bucket per task, deadline precedence, leap day, seven day edge",()=>{
  const items=[task("a",{date:today,due:future}),task("b",{due:"2032-02-29"}),task("c"),task("d",{date:"2032-03-08"}),task("e",{due:future})]
  const r=briefing(items,today,["b","c"])
  assert.deepEqual(r.counts,[1,1,1,1])
  assert.deepEqual(r.rows.map(r=>r.t.id),["b","a","c","d"])
})
test("brief: quick sheet opens existing editor and retains original week",()=>{
  assert.match(page,/<Brief tasks=.*Quick\(false\);open\(t\).*weekItems.map/)
})
test("batch: completion preserves original fields and does not mutate the input",()=>{
  const t=Object.freeze(task("a",{priority:true,xp:20}))
  assert.deepEqual(batchPlan([t],"complete","",today),[{...t,status:2,action:0,priority:false}])
})
test("batch: archive changes only the flag, with no award",()=>{
  const t=task("a",{kind:1,period:"2032-02-29"})
  assert.deepEqual(batchPlan([t],"archive","",today),[{...t,arch:true}])
})
test("batch: delay deadline, scheduled or undated task",()=>{
  const a=task("a",{date:today,due:"2032-03-05"}),b=task("b",{date:today}),c=task("c")
  assert.deepEqual(batchPlan([a,b,c],"delay",future,today),[{...a,due:future},{...b,date:future},{...c,date:future}])
})
test("batch: malformed dates, shortening a deadline or nonfuture dates block the entire plan",()=>{
  for (const day of ["2032-04-31","",today,"2032-03-04","2032-03-05"])
    assert.equal(batchPlan([task("a"),task("b",{due:"2032-03-05"})],"delay",day,today),null)
})
test("batch: duplicates, stale, over-limit and empty selections block",()=>{
  const items=Array.from({length:61},(_,i)=>task(String(i)))
  assert.equal(batchPlan(items.slice(1),"complete","",today).length,60)
  for(const rows of [[],items,[items[0],items[0]],[task("a",{status:2})],[task("b",{arch:true})]])
    assert.equal(batchPlan(rows,"archive","",today),null)
})
test("batch: single revision-aware save path, no submit while uncertain or in conflict",()=>{
  assert.match(page,/<Batch .*blocked=\{busy\|\|uncertain\|\|offline\|\|warn\|\|err==="conflict".*save=\{save\}/)
  assert.match(page,/rev:log.length,changes,settle:true/)
  assert.equal(app("batch.tsx").match(/void save\(/g).length,1)
})
test("health: a missing, future or malformed day never passes",()=>{
  for(const day of [null,future,"2032-02-31"]) assert.equal(health([],day,today,false,false,0).flags.unknown,true)
})
test("health: strict seven-day boundary and audit signals",()=>{
  assert.equal(health([],"2032-02-23",today,false,false,0).caution,false)
  assert.equal(health([],"2032-02-22",today,false,false,0).flags.old,true)
  for(const args of [[true,false,0],[false,true,0],[false,false,1]]) assert.equal(health([],today,today,...args).caution,true)
})
test("health: anomalous events counted once per event including snapshot rows",()=>{
  const r=health([event("a"),event("",{award:-1}),event("b",{snap:[event("x",{stamp:"bad"})]})],today,today,false,false,0)
  assert.equal(r.anomalies,2)
})
test("year: Tokyo rollover, effective snapshot and dated completion separated",()=>{
  const log=[event("old",{award:400}),event("revert",{snap:[event("a",{award:10})]})]
  const r=months([task("t",{date:"2032-02-29"})],effective(log),[],2032,tokyo)
  assert.equal(r.length,12)
  assert.equal(r[1].done,1)
  assert.equal(r[2].exp,10)
  assert.equal(r.reduce((s,m)=>s+m.exp,0),10)
})
test("year: archived, linked, wrong year and invalid rows cannot double count",()=>{
  const items=[{}, {arch:true},{section:10},{date:"2031-01-01"},{date:"2032-02-30"}].map((x,i)=>task(i,{section:7,date:today,cost:100,...x}))
  assert.equal(months([],[],items,2032,tokyo)[2].cost,100)
})
const fuel=(km,litres,full=true,extra={})=>task(String(km),{section:7,date:today,km,litres,kind:2,full,cost:50,...extra})
test("vehicle: full to full includes partial refuels, excludes starting litres",()=>{
  const items=[fuel(250,3),fuel(100,6),fuel(180,2,false)]
  const r=vehicle(items,today)
  assert.equal(r.intervals[0].rate,30)
  assert.equal(r.perKm,1)
  assert.equal(items[0].km,250)
})
test("vehicle: broken fill chain and missing distance show no fictional efficiency",()=>{
  assert.equal(vehicle([fuel(1,1),fuel(2,0,false),fuel(3,1)],today).intervals.length,0)
  assert.equal(vehicle([fuel(1,1)],today).perKm,null)
  assert.equal(vehicle([fuel(1,1),fuel(2,1,false),fuel(2,1)],today).intervals.length,0)
})
test("vehicle: rolling costs ignore archived and future data, 90 inclusive days",()=>{
  const rows=[today,future,"2031-12-03","2031-12-02"].map((date,i)=>fuel(10+i,2,true,{date}))
  assert.equal(vehicle([...rows,fuel(20,2,true,{arch:true})],today).cost,100)
})
test("island: passport milestones at days 0, 1, 5, 9 and replay after undo",()=>{
  for(const [days,expected] of [[0,1],[1,2],[5,3],[9,4],[500,4],[1,2]]) {
    const r=journey(days,false)
    assert.equal(r.places.filter(p=>p.earned).length,expected)
    assert.equal(r.km,Math.min(days,9)*20)
  }
})
test("island: no records, storage, or invalid inputs pass through the bridge",()=>{
  for(const invalid of [-1,1.5,"2",{},NaN]) assert.throws(()=>journey(invalid,false))
  assert.notEqual(journey(1,true).quests[0],journey(1,false).quests[0])
  assert.deepEqual(Object.keys(journey(1,false)),["count","km","places","quests"])
})
test("mobile: viewport listeners pair with cleanup, small-screen rules stay scoped",()=>{
  const ui=app("mobile.tsx")
  assert.equal((ui.match(/addEventListener/g)||[]).length,4)
  assert.equal((ui.match(/removeEventListener/g)||[]).length,4)
  assert.match(ui,/viewport.scale!==1/)
  assert.match(app("globals.css"),/@media \(max-width: 600px\)[\s\S]*content-visibility:auto/)
})
test("no new transport, storage, or arbitrary HTML in the add-ons",()=>{
  for(const p of ["next-core.ts","health.tsx","brief.tsx","mobile.tsx","vehicle.tsx","year.tsx","route-card.tsx","engine.mjs","passport.mjs","island.mjs","batch.tsx"])
    assert.doesNotMatch(app(p),/fetch\(|XMLHttpRequest|localStorage|sessionStorage|dangerouslySetInnerHTML|navigator\.sendBeacon/)
})
