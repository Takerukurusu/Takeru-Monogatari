import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {gallery, visible} from "../sites-v23/app/medal-logic.ts"
import {completionDays} from "../sites-v23/app/module-adapter.ts"

const task = i => ({id:"fixture-"+i, cat:i%8, kind:0, xp:10, section:0})
const dates = Array.from({length:30}, (_,i) => "2026-04-"+String(i+1).padStart(2,"0"))
const build = (tasks=[], days=[], paid=new Set(tasks.map(t=>t.id))) => gallery(tasks,paid,days,"2026-04-30")
test("empty progress suggests first quest",()=>{
  const v=build()
  assert.equal(v.count,0)
  assert.equal(v.next.goal,1)
  assert.equal(visible(v.cards,"earned").length,0)
})
test("paid ids count once including archived and reset recurring tasks",()=>{
  const tasks=[{...task(0),arch:true},{...task(1),kind:2,status:0},task(1),{...task(2),section:3},
    {...task(3),xp:0},{...task(4),kind:7},task(5)]
  const paid=new Set(tasks.slice(0,-1).map(t=>t.id))
  const snapshot=structuredClone({tasks,paid})
  const v=build(tasks,[],paid)
  assert.equal(v.count,2)
  assert.equal(v.cards[1].value,2)
  assert.deepEqual({tasks,paid},snapshot)
})
test("invalid categories never increase breadth",()=>{
  assert.equal(build([-1,8,1.5,0].map((cat,i)=>({...task(i),cat}))).cards[6].value,1)
})
test("nonconsecutive unique days exclude impossible and future dates",()=>{
  const v=build([], [dates[1],dates[1],dates[5],"2026-02-30","invalid","2026-05-01"])
  assert.equal(v.next.key,"days")
  assert.equal(v.next.value,2)
})
test("Tokyo completion days come from the existing adapter",()=>{
  const days=completionDays([0,1].map(i=>({task:{...task(i),status:2},stamp:"2026-04-01T"+(14+i)+":00:00Z"})))
  assert.deepEqual(days,dates.slice(0,2))
  assert.equal(build([],days).cards[3].value,2)
})
test("highest ratio wins and ties prefer the smaller gap",()=>{
  const v=build(Array.from({length:9},(_,i)=>task(i)),dates.slice(0,6))
  assert.equal(v.next.goal,10)
  assert.equal(build([task(1),task(2),task(1+8),task(2+8),task(1+16)]).next.goal,4)
})
test("all medals cap progress, filters partition cards",()=>{
  const v=build(Array.from({length:31},(_,i)=>task(i)),dates)
  assert.equal(v.next,undefined)
  assert.equal(visible(v.cards,"all").length,9)
  assert.equal(visible(v.cards,"pending").length,0)
  assert.equal(visible(v.cards,"earned").length,9)
  assert.ok(v.cards.every(c=>c.value===c.goal))
})
test("gallery is load-gated alongside original records and has no write path",()=>{
  const read=p=>readFileSync(new URL("../sites-v23/app/"+p,import.meta.url),"utf8")
  assert.match(read("page.tsx"),/if\(view===4\).*panelData && <AchievementGallery.*AchievementHall.*effective\(log\).*paid\.has/)
  const ui=read("medals.tsx")
  assert.match(ui,/aria-pressed/)
  assert.match(ui,/<progress aria-label/)
  assert.doesNotMatch(ui+read("medal-logic.ts"),/fetch\(|localStorage|sessionStorage|\.award\b|\.save\(/)
})
