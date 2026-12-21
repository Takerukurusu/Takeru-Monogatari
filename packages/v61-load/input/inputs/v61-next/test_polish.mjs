import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
const read = file => readFileSync(new URL("../sites-v23/app/"+file,import.meta.url),"utf8")
const css = read("globals.css")
const marker = "/* 6.1 · #69 · Quest hall, search and medals */"
const patch = css.split(marker)[1]
const ui = read("search-calendar.tsx")
const page = read("page.tsx")

test("polish selectors stay local and blocks balance",()=>{
  assert.equal(css.split(marker).length,2)
  let depth=0
  for(const ch of patch){
    if(ch==="{") depth++
    if(ch==="}") depth--
    assert.ok(depth>=0)
  }
  assert.equal(depth,0)
  for(const [,s] of patch.matchAll(/([^{}]+)\{[^{}]*\}/g)){
    for(const selector of s.split(/,\s*(?=\.)/)) assert.match(selector.trim(),/^\.(searchShade|searchBox|deck1|deck4|v61Gallery)\b/)
  }
})
test("search results wrap and keyboard selection remains distinct",()=>{
  assert.match(ui,/line searchHit.*active.* on/)
  assert.match(patch,/\.searchHit \.grow strong\s*\{[^}]*overflow-wrap: anywhere/)
  assert.match(patch,/\.searchHit\.on\s*\{[^}]*inset 4px/)
  assert.match(patch,/\.searchBox :is\(button,input\):focus-visible/)
  assert.match(patch,/outline: 2px solid/)
})
test("seven shrinkable tracks and narrow viewport rules",()=>{
  assert.match(ui,/className="monthCal"/)
  assert.match(patch,/repeat\(7,minmax\(0,1fr\)\)/)
  assert.match(patch,/\.calDay\s*\{[^}]*min-width: 0/)
  assert.match(patch,/@media \(max-width: 400px\)[\s\S]*section\.monthCal/)
  assert.doesNotMatch(patch,/overflow:\s*hidden/)
})
test("today, selected and overdue each retain a non-color cue",()=>{
  for(const token of [" today"," on"," overdue"]) assert.ok(ui.includes('"'+token+'"'))
  assert.match(patch,/\.calDay\.today[^}]*underline/)
  assert.match(patch,/\.calDay\.on[^}]*inset 0 -3px/)
  assert.match(patch,/\.calDay\.overdue[^}]*content: "!"/)
})
test("existing hall and medals work without the gallery component",()=>{
  assert.match(page,/view===1\?quests\(\)/)
  assert.match(page,/className="tree".*<details .*<summary>/)
  assert.match(page,/view===4.*className="medals"/)
  assert.match(patch,/\.tree details\[open\] > summary/)
  assert.match(patch,/\.deck4 section\.medals/)
  assert.match(patch,/\.v61Gallery progress/)
})
test("no motion overrides, external requests or new layering",()=>{
  assert.match(css,/body\.still/)
  assert.match(css,/prefers-reduced-motion:reduce/)
  assert.match(css,/main\.slideFwd/)
  assert.match(css,/main\.slideBack/)
  assert.doesNotMatch(patch,/animation|transition|translate|transform|@keyframes|url\(|@import|position:|z-index|!important/)
})
