import {test} from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
const read=(p)=>readFileSync(new URL("../sites-v23/app/"+p,import.meta.url),"utf8")
// Expandable outlook panels replace their summary button with a section
// (and vice versa on close); without explicit focus moves, keyboard and
// screen-reader users lose their place to <body> on every toggle.
const panels=[
 "achievement-outlook.tsx","annual-outlook.tsx","explore-outlook.tsx",
 "finance-outlook.tsx","garage-outlook.tsx","history-outlook.tsx",
 "memoir-outlook.tsx","save-outlook.tsx","weekly-review.tsx","modules.tsx",
]
test("every expandable panel wires summary/section focus refs",()=>{
  for(const p of panels){
    const src=read(p)
    assert.match(src,/useExpandableFocus\(open/,p)
    assert.match(src,/ref=\{summaryRef\}/,p)
    assert.match(src,/<section ref=\{sectionRef\} tabIndex=\{-1\}/,p)
    assert.match(src,/markRestore\(\);setOpen\(false\)/,p)
  }
})
test("shared hook focuses section on expand, restores summary on close",()=>{
  const src=read("expandable-focus-hook.ts")
  assert.match(src,/summaryRef=useRef<HTMLButtonElement/)
  assert.match(src,/sectionRef=useRef<HTMLElement/)
  assert.match(src,/if\(open\)sectionRef\.current\?\.focus\(\)/)
  assert.match(src,/restoreFocus\.current=false;summaryRef\.current\?\.focus\(\)/)
  // garage privacy reveal swaps the expanded branch, so it passes reveal
  assert.match(read("garage-outlook.tsx"),/useExpandableFocus\(open,reveal\)/)
})
test("expandable panel buttons all declare type",()=>{
  for(const p of panels){
    const buttons=read(p).match(/<button[^>]*>/g)||[]
    assert.ok(buttons.length>=2,p)
    for(const b of buttons)assert.match(b,/type="button"/,p+" "+b)
  }
})
