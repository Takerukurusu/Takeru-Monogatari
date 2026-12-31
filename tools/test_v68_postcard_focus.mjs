import {test} from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
const src=readFileSync(new URL("../sites-v23/app/visual-postcard.tsx",import.meta.url),"utf8")
test("postcard preview moves focus to save link, close restores to generate",()=>{
  assert.match(src,/saveRef=useRef<HTMLAnchorElement/)
  assert.match(src,/generateRef=useRef<HTMLButtonElement/)
  assert.match(src,/useEffect\(\(\)=>\{if\(preview\)saveRef\.current\?\.focus\(\)/)
  assert.match(src,/restoreFocus\.current=true;setPreview\(""\)/)
  assert.match(src,/<a ref=\{saveRef\}/)
  assert.match(src,/<button ref=\{generateRef\} type="button"/)
})
test("postcard buttons all declare type",()=>{
  const buttons=src.match(/<button[^>]*>/g)||[]
  assert.ok(buttons.length>=3)
  for(const b of buttons)assert.match(b,/type="button"/,b)
})
