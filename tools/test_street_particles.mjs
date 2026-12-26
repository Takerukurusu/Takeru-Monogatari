import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"

const app=name=>readFileSync(new URL("../sites-v23/app/"+name,import.meta.url),"utf8")
const css=app("street-particles.css"), sky=app("visual-sky.tsx"), scene=app("widgets.tsx")

test("existing weather slots and styles agree",()=>{
  for(const cls of ["vSnow","vFirefly"]){
    assert.ok(sky.includes(cls))
    assert.ok(css.includes("."+cls))
  }
  assert.match(scene,/className=\{"fx f"\+fx\}/)
  for(const cls of [".f1",".f2",".f3"])assert.ok(css.includes(cls))
  for(const [,name] of css.matchAll(/animation-name:\s*(\w+)/g)){
    assert.ok(css.includes("@keyframes "+name),name)
  }
})
test("ground impact and ripple use the same timing as the parent drop",()=>{
  assert.match(css,/animation:\s*inherit/)
  for(const name of ["streetImpact","streetRing","streetDrop"]){
    const block=css.split("@keyframes "+name+" {")[1].split("@keyframes")[0]
    assert.match(block,/72%/)
  }
  assert.match(css,/:has\(\.f2\)::before\s*\{\s*content:none;\s*animation:none/)
})
test("preserve reduced motion, low density and visibility cleanup",()=>{
  assert.match(css,/prefers-reduced-motion:reduce/)
  assert.match(css,/\.art\.move \.sky, \.art\.move \.sky::after \{ animation:none \}/)
  assert.match(css,/update:slow/)
  assert.match(css,/animation-play-state:paused/)
  assert.match(css,/data-sky-paused\]::before,/) // legacy wet pseudo layer cannot run in background
  assert.match(sky,/document\.hidden/)
  for(const op of ["add","remove"])assert.ok(sky.includes(op+'EventListener("visibilitychange",sync)'))
  assert.ok(sky.includes('removeAttribute("data-sky-paused")'))
})
test("no new asset fetch, timer, frame loop, background swap or hit target",()=>{
  assert.doesNotMatch(css,/url\(|@import|\.land\b|pointer-events:\s*auto/)
  assert.doesNotMatch(sky,/requestAnimationFrame|setInterval|setTimeout|fetch\(|<canvas/)
})
test("weather off removes SkyLight but keeps visibility on the persistent art layer",()=>{
  const body=scene.slice(scene.indexOf("export function Scene("))
  assert.match(body,/const art=useSceneMotion\(motion\)/)
  assert.match(body,/<div ref=\{art\} style=.*? className=\{"art p"/)
  assert.match(body,/weather!==5&&<SkyLight/)
  assert.doesNotMatch(sky.slice(sky.indexOf("export function SkyLight")) ,/visibilitychange/)
  assert.match(sky,/if\(!motion \|\| !layer\) return/)
  assert.match(sky,/sync\(\)\s*document\.addEventListener/)
  assert.match(css,/data-sky-paused.*\.flight,\.sky/)
})
