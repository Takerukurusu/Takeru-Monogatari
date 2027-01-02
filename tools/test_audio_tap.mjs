// Key-tap audio + BGM relative balance (2026-12-26).
// Static wiring checks only; iPhone interruption/mute behaviour is a
// real-device check and is not claimed here. Invented data only.
// Run: node --test tools/test_audio_tap.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const world = readFileSync("sites-v23/app/World.tsx", "utf8")
const page = readFileSync("sites-v23/app/page.tsx", "utf8")
const widgets = readFileSync("sites-v23/app/page-widgets.tsx", "utf8")
const player = readFileSync("sites-v23/app/music-player.tsx", "utf8")

test("one shared AudioContext: tap lives in World, page has none", () => {
  assert.equal((world.match(/new AudioContext/g) || []).length, 1)
  assert.match(world, /export function tap\(volume=55,decay=240\)/)
  assert.doesNotMatch(page, /AudioContext/)
  assert.doesNotMatch(page, /function tap\(/)
  assert.match(page, /import \{[^}]*\btap\b[^}]*\} from "\.\/World"/)
})

test("tap resumes after interruption and stays silent in background", () => {
  assert.match(world, /resumePromise\?\?=ctx\.resume\(\)/)
  const tapBody = world.slice(world.indexOf("export function tap"), world.indexOf("export function effect"))
  assert.match(tapBody, /if\(!volume\|\|document\.hidden\)return/)
  assert.match(tapBody, /ready\.then\(ok=>\{if\(ok\)play\(\)\}\)/)
  assert.doesNotMatch(tapBody, /\.resume\(\)/)
  assert.match(tapBody, /if\(document\.hidden/)
})

test("engine cannot stack on rapid re-entry", () => {
  assert.match(world, /let engineUntil=0/)
  assert.match(world, /if\(id==="engine"&&a\.currentTime<engineUntil\)return/)
  assert.match(world, /engineUntil=id==="engine"\?a\.currentTime\+2\.5:0/)
})

test("relative balance: amb/motor ceilings lowered, defaults stay opt-in", () => {
  assert.match(world, /export const AMBIENT_VOLUME_MAX=70/)
  assert.match(world, /export const MOTOR_VOLUME_MAX=50/)
  assert.match(world, /Math\.min\(volume,id==="engine"\|\|id==="stop"\?MOTOR_VOLUME_MAX:AMBIENT_VOLUME_MAX\)/)
  assert.match(widgets, /amb:0,motor:0/)
  assert.match(widgets, /sound:false,volume:55/)
  assert.match(page, /value=\{k==="amb"\?amb:motor\} max=\{max\}/)
  assert.match(page, /amb=volumeChoice\(opts\.amb,AMBIENT_VOLUME_MAX,0\),motor=volumeChoice\(opts\.motor,MOTOR_VOLUME_MAX,0\)/)
})

test("slider previews read the latest input value, not stale state", () => {
  // Vol (page-widgets) reads the live input value on pointer-up and hands
  // it to onUp; page wires onUp to effect/tap. Same latest-value guarantee.
  assert.match(widgets, /onPointerUp=\{e=>onUp\(\+e\.currentTarget\.value\)\}/)
  assert.match(page, /onUp=\{v=>effect\(k==="amb"\?"wind":"engine",v\)\}/)
  assert.match(page, /onUp=\{tap\}/)
})

test("no ineffective BGM volume control is added for iPhone", () => {
  assert.doesNotMatch(player, /\.volume/)
  assert.doesNotMatch(world, /createMediaElementSource/)
  assert.match(page, /背景音乐音量请用手机侧边按键调节/)
})

// Behaviour regression with a fictional AudioContext (no audio output):
// extract the real wake/tap/effect source, strip its type annotations,
// and drive the exact call sequences from independent review.
function harness(state = "running", failBuffer = false) {
  const slice = world
    .slice(world.indexOf("let ctx"), world.indexOf("export function outfit"))
    .replace(/export /g, "")
    .replace(/:AudioContext\|undefined/, "")
    .replace(/:Promise<boolean>\|undefined/, "")
    .replace(/:AudioBufferSourceNode\[\]/, "")
    .replace(/:Promise<boolean>/, "")
    .replace(/\(id:string,volume:number\)/, "(id,volume)")
    .replace(/\(delay:number,len:number,hz:number,to:number,gain:number,q=1\)/, "(delay,len,hz,to,gain,q=1)")
  const clock = { now: 0 }
  const doc = { hidden: false }
  let release
  class FakeContext {
    constructor() {
      this.state = state
      this.currentTime = 0
      this.sampleRate = 1000
      this.destination = {}
      this.sources = []
      this.resumeCount = 0
      FakeContext.instance = this
    }
    resume() {
      this.resumeCount++
      return new Promise((resolve) => { release = () => { this.state = "running"; resolve() } })
    }
    createBuffer(_channels, length) { if (failBuffer) throw new Error("fictional buffer failure"); return { getChannelData: () => new Float32Array(length) } }
    createBufferSource() {
      const src = { buffer: null, onended: null, stopped: 0, startedAt: null,
        connect: (node) => node,
        start: (when = 0) => { src.startedAt = when },
        stop: () => { src.stopped++ } }
      this.sources.push(src)
      return src
    }
    createBiquadFilter() {
      return { type: "", Q: { value: 0 }, connect: (node) => node,
        frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} } }
    }
    createGain() {
      return { connect: (node) => node,
        gain: { setValueAtTime() {}, linearRampToValueAtTime() {} } }
    }
  }
  const api = new Function("AudioContext", "document", "performance",
    slice + ";return { wake, tap, effect }")(FakeContext, doc, { now: () => clock.now })
  return { api, doc, clock, ctx: () => FakeContext.instance, release: () => release() }
}
const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

test("behaviour: stop cancels the engine tail and re-ignition is not swallowed", async () => {
  const h = harness()
  h.api.effect("engine", 50); await tick()
  assert.equal(h.ctx().sources.length, 4)
  h.ctx().currentTime = 0.2
  h.api.effect("engine", 50); await tick()
  assert.equal(h.ctx().sources.length, 4, "rapid duplicate engine must not stack")
  h.ctx().currentTime = 0.4
  h.api.effect("stop", 50); await tick()
  assert.equal(h.ctx().sources.length, 5)
  assert.ok(h.ctx().sources.slice(0, 4).every((s) => s.stopped === 1), "scheduled engine tail cancelled")
  h.ctx().currentTime = 0.8
  h.api.effect("engine", 50); await tick()
  assert.equal(h.ctx().sources.length, 9, "re-ignition after stop plays a fresh engine")
  assert.equal(h.ctx().sources[4].stopped, 1, "stop tail cancelled by re-ignition")
})

test("behaviour: concurrent taps share one resume and both play", async () => {
  const h = harness("suspended")
  h.api.tap(55); h.api.tap(55); h.api.wake()
  assert.equal(h.ctx().resumeCount, 1)
  h.release(); await tick()
  assert.equal(h.ctx().sources.length, 2)
})

test("behaviour: stop during resume invalidates the queued engine", async () => {
  const h = harness("suspended")
  h.api.effect("engine", 50)
  h.api.effect("stop", 50)
  assert.equal(h.ctx().resumeCount, 1)
  h.release(); await tick()
  assert.equal(h.ctx().sources.length, 1, "only the stop sound plays")
})

test("behaviour: a late resume does not replay a stale or backgrounded trigger", async () => {
  const stale = harness("suspended")
  stale.api.effect("engine", 50)
  stale.clock.now = 2000
  stale.release(); await tick()
  assert.equal(stale.ctx().sources.length, 0)
  const bg = harness("suspended")
  bg.api.effect("engine", 50)
  bg.doc.hidden = true
  bg.release(); await tick()
  assert.equal(bg.ctx().sources.length, 0)
})

test("behaviour: stop while suspended cancels synchronously, late resume keeps it cancelled", async () => {
  const h = harness()
  h.api.effect("engine", 50); await tick()
  assert.equal(h.ctx().sources.length, 4)
  h.ctx().state = "suspended"
  h.api.effect("stop", 50)
  assert.ok(h.ctx().sources.every((s) => s.stopped === 1), "cancelled before resume resolves")
  h.clock.now = 2000
  h.release(); await tick()
  assert.equal(h.ctx().sources.length, 4, "late resume does not replay the stop tail")
  h.ctx().currentTime = 0.8
  h.api.effect("engine", 50); await tick()
  assert.equal(h.ctx().sources.length, 8, "guard was reset, re-ignition plays")
})

test("behaviour: a throwing createBuffer does not reject unhandled", async () => {
  const seen = []
  const onRejection = (err) => seen.push(err)
  process.on("unhandledRejection", onRejection)
  try {
    const h = harness("running", true)
    h.api.effect("engine", 50)
    h.api.tap(55)
    await tick(); await tick()
    assert.deepEqual(seen, [])
  } finally {
    process.off("unhandledRejection", onRejection)
  }
})
