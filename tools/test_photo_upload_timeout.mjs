// Static regression for the album/task photo upload slow-network guard.
// The upload disables the form submit while in flight, so a hung request
// must time out instead of blocking saving forever, and a stale earlier
// selection must not overwrite a newer one. Fictional/static only.
import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const src = readFileSync(new URL("../sites-v23/app/collection.tsx", import.meta.url), "utf8")
const photo = src.slice(src.indexOf("export function Photo"), src.indexOf("export function Memoir"))

test("photo upload is bounded by an abort timeout that is always cleared", () => {
  assert.match(photo, /new AbortController\(\)/)
  assert.match(photo, /setTimeout\(\(\)=>controller\.abort\(\),30000\)/)
  assert.match(photo, /fetch\("\/media",\{.*signal:controller\.signal\}\)/)
  assert.match(photo, /finally\{clearTimeout\(timer\)/)
})

test("only the latest photo selection may apply its result", () => {
  assert.match(photo, /const generation=useRef\(0\)/)
  assert.match(photo, /const mine=\+\+generation\.current/)
  assert.match(photo, /if\(mine!==generation\.current\)return/)
  assert.match(photo, /if\(mine===generation\.current&&form\?\.isConnected\)change/)
})
