// Static regression for the vehicle photo slow-network guard.
// Replace stays busy until POST + readback verify finish, so each request
// must time out instead of hanging forever. A POST timeout is uncertain
// (it may have landed), so it must still fall through to the GET verify
// with its own fresh bound; only unmount aborts the whole operation.
// Fictional/static only.
import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const src = readFileSync(new URL("../sites-v23/app/garage-vehicle-photo.tsx", import.meta.url), "utf8")

test("each vehicle photo request is bounded by a cleared 30s abort timer", () => {
  assert.match(src, /const bounded=async/)
  assert.match(src, /setTimeout\(\(\)=>\{expired=true;req\.abort\(\)\},30000\)/)
  assert.match(src, /finally\{clearTimeout\(timer\);operation\.signal\.removeEventListener\("abort",relay\)\}/)
})

test("timeout aborts only the request, unmount still aborts the operation", () => {
  assert.match(src, /const relay=\(\)=>req\.abort\(\)/)
  assert.match(src, /operation\.signal\.addEventListener\("abort",relay,\{once:true\}\)/)
  assert.match(src, /if\(expired\)throw Error\("timeout"\)/)
  assert.doesNotMatch(src, /setTimeout\(\(\)=>operation\.abort/)
})

test("POST and readback GET both go through the bounded fetch", () => {
  assert.match(src, /await bounded\(\{method:"POST"/)
  assert.match(src, /await bounded\(\{cache:"no-store"\}\)/)
  assert.equal(src.match(/await fetch\(URL_VEHICLE/g)?.length, 1) // only inside bounded
})
