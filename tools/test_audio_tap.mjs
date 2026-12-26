// Key-tap audio + BGM relative balance (2026-12-26).
// Static wiring checks only; iPhone interruption/mute behaviour is a
// real-device check and is not claimed here. Invented data only.
// Run: node --test tools/test_audio_tap.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const world = readFileSync("sites-v23/app/World.tsx", "utf8")
const page = readFileSync("sites-v23/app/page.tsx", "utf8")
const player = readFileSync("sites-v23/app/music-player.tsx", "utf8")

test("one shared AudioContext: tap lives in World, page has none", () => {
  assert.equal((world.match(/new AudioContext/g) || []).length, 1)
  assert.match(world, /export function tap\(volume=55,decay=240\)/)
  assert.doesNotMatch(page, /AudioContext/)
  assert.doesNotMatch(page, /function tap\(/)
  assert.match(page, /import \{[^}]*\btap\b[^}]*\} from "\.\/World"/)
})

test("tap resumes after interruption and stays silent in background", () => {
  assert.match(world, /export function wake\(\)\{[^}]*state!=="running"[^}]*resume\(\)/)
  const tapBody = world.slice(world.indexOf("export function tap"), world.indexOf("export function effect"))
  assert.match(tapBody, /if\(!volume\|\|document\.hidden\)return/)
  assert.match(tapBody, /wake\(\)/)
  assert.match(tapBody, /a\.resume\(\)\.then\(play\)/)
  assert.match(tapBody, /if\(document\.hidden\)return/)
})

test("engine cannot stack on rapid re-entry", () => {
  assert.match(world, /let engineUntil=0/)
  assert.match(world, /if\(id==="engine"\)\{if\(ctx\.currentTime<engineUntil\)return;engineUntil=ctx\.currentTime\+2\.5\}/)
})

test("relative balance: amb/motor ceilings lowered, defaults stay opt-in", () => {
  assert.match(world, /export const AMBIENT_VOLUME_MAX=70/)
  assert.match(world, /export const MOTOR_VOLUME_MAX=50/)
  assert.match(world, /Math\.min\(volume,id==="engine"\|\|id==="stop"\?MOTOR_VOLUME_MAX:AMBIENT_VOLUME_MAX\)/)
  assert.match(page, /amb:0,motor:0/)
  assert.match(page, /sound:false,volume:55/)
  assert.match(page, /max=\{max\} value=\{Math\.min\(opts\[k\],max\)\}/)
})

test("slider previews read the latest input value, not stale state", () => {
  assert.match(page, /onPointerUp=\{e=>effect\(k==="amb"\?"wind":"engine",\+e\.currentTarget\.value\)\}/)
  assert.match(page, /onPointerUp=\{e=>tap\(\+e\.currentTarget\.value\)\}/)
  assert.doesNotMatch(page, /onPointerUp=\{\(\)=>effect\(/)
  assert.doesNotMatch(page, /onPointerUp=\{\(\)=>tap\(opts\.volume\)\}/)
})

test("no ineffective BGM volume control is added for iPhone", () => {
  assert.doesNotMatch(player, /\.volume/)
  assert.doesNotMatch(world, /createMediaElementSource/)
  assert.match(page, /背景音乐音量请用手机侧边按键调节/)
})
