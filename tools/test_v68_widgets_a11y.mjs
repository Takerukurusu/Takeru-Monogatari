import {test} from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
const src=readFileSync(new URL("../sites-v23/app/widgets.tsx",import.meta.url),"utf8")
test("alloc +/- icon buttons name the stat they change",()=>{
  assert.match(src,/aria-label=\{l\(`减少\$\{stats\[i\]\}培养方向`,`\$\{statsJ\[i\]\}の育成方針を減らす`\)\}/)
  assert.match(src,/aria-label=\{l\(`增加\$\{stats\[i\]\}培养方向`,`\$\{statsJ\[i\]\}の育成方針を増やす`\)\}/)
})
test("prefecture list toggles announce pressed state like JapanTiles",()=>{
  assert.match(src,/aria-pressed=\{set\.includes\(idx\)\}/)
})
test("widgets buttons all declare type",()=>{
  const buttons=src.match(/<button[^>]*>/g)||[]
  assert.ok(buttons.length>=5)
  for(const b of buttons)assert.match(b,/type="button"/,b)
})
