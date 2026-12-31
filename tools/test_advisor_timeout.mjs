// Static regression for the advisor slow-network guard.
// check()/send() fetch /advisor with only an unmount abort; on a
// stalled network busy never resets and both buttons stay disabled.
// Each request needs its own timer (30s for the availability check,
// 60s for model inference) that marks timedOut before aborting:
// the catch/finally guards key off signal.aborted, so a bare timer
// abort would skip the failure message and the busy reset forever.
import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const src = readFileSync(new URL("../sites-v23/app/motuan-advisor.tsx", import.meta.url), "utf8")

test("check and send are bounded by cleared abort timers", () => {
  assert.match(src, /setTimeout\(\(\)=>\{timedOut=true;controller\.abort\(\)\},30000\)/)
  assert.match(src, /setTimeout\(\(\)=>\{timedOut=true;controller\.abort\(\)\},60000\)/)
  assert.equal(src.match(/clearTimeout\(timer\)/g)?.length, 2)
})

test("timeout still lands failure state and resets busy, unmount stays silent", () => {
  assert.match(src, /catch\{if\(timedOut\|\|!controller\.signal\.aborted\)setEnabled\(false\)\}/)
  assert.match(src, /catch\{if\(timedOut\|\|!controller\.signal\.aborted\)setMessage\(/)
  assert.equal(src.match(/if\(timedOut\|\|!controller\.signal\.aborted\)setBusy\(false\)/g)?.length, 2)
  assert.equal(src.match(/await fetch\("\/advisor"/g)?.length, 2) // only the bounded calls
})
