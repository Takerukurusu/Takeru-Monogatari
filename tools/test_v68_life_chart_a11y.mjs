import {test} from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
const life=readFileSync(new URL("../sites-v23/app/life.tsx",import.meta.url),"utf8")
const hero=readFileSync(new URL("../sites-v23/app/hero-player.tsx",import.meta.url),"utf8")
test("monthly cashflow bars announce month, income, expense and selected state",()=>{
  assert.match(life,/aria-pressed=\{m===month\}/)
  assert.match(life,/aria-label=\{l\(`\$\{m\} 收入 \$\{money\(v\[0\]\)\} 支出 \$\{money\(v\[1\]\)\}`,`\$\{m\} 収入 \$\{money\(v\[0\]\)\} 支出 \$\{money\(v\[1\]\)\}`\)\}/)
})
test("life and hero buttons all declare type",()=>{
  for(const src of [life,hero]){
    const buttons=src.match(/<button[^>]*>/g)||[]
    assert.ok(buttons.length>=1)
    for(const b of buttons)assert.match(b,/type="button"/,b)
  }
})
test("hero EXP track is decorative beside its text readout",()=>{
  assert.match(hero,/<div className="track" aria-hidden="true">/)
})
