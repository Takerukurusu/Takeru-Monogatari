// Static regression for the record slow-network guard.
// loadBlobUrl fetches the shipped audio (~2.3MB) and cover on first
// play; without a bound a stalled network leaves the HUD in
// "loading" forever (cancel only bumps the generation, the fetch
// keeps running). The request must abort after 30s, matching the
// photo upload bound, so the controller lands in its error/retry
// state and the cover load fails silently as before.
// Fictional/static only.
import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const src = readFileSync(new URL("../sites-v23/app/music-player.tsx", import.meta.url), "utf8")

test("music asset load is bounded by a cleared 30s abort timer", () => {
  assert.match(src, /const req = new AbortController\(\)/)
  assert.match(src, /setTimeout\(\(\) => req\.abort\(\), 30000\)/)
  assert.match(src, /finally \{ clearTimeout\(timer\) \}/)
})

test("fetch and blob read run under the abort signal, errors still propagate", () => {
  assert.match(src, /await fetch\(src, \{ signal: req\.signal \}\)/)
  assert.match(src, /if \(!res\.ok\) throw new Error\(`music asset \$\{res\.status\}`\)/)
  assert.match(src, /if \(!blob\.size\) throw new Error\("music asset empty"\)/)
  assert.equal(src.match(/await fetch\(/g)?.length, 1) // only the bounded load
})
