import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
const src=readFileSync(new URL("../sites-v23/app/narita-hub.tsx",import.meta.url),"utf8")
test("hub picker triggers announce dialog to screen readers",()=>{
 assert.match(src,/aria-haspopup=\{h\.ids\.length>1\?"dialog":undefined\}/)
 assert.match(src,/aria-expanded=\{h\.ids\.length>1\?picker!==null:undefined\}/)
 assert.match(src,/aria-haspopup="dialog" aria-expanded=\{all\}/)
})
test("hub picker dialog buttons are type=button and focus enters",()=>{
 assert.match(src,/<button type="button" key=\{i\} onClick/)
 assert.match(src,/<button type="button" key=\{id\} onClick/)
 assert.match(src,/<button type="button" className="gold" autoFocus onClick=\{close\}/)
 assert.match(src,/onCancel=\{e=>\{e\.preventDefault\(\);close\(\)\}\}/)
})
