// 6.2 homepage background music: pure logic + asset integrity + wiring.
// Invented data only; never touches a save.
// Run: node --import ./tools/ts-resolve-hook.mjs --test tools/test_v62_music.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createHash } from "node:crypto"
import {
  MUSIC_AUDIO_SRC,
  MUSIC_COVER_SRC,
  MUSIC_STORAGE_KEY,
  MUSIC_TITLE,
  decodeBase64,
  nextMusicState,
  parseMusicPref,
  prefForState,
  serializeMusicPref,
} from "../sites-v23/app/music-logic.ts"

test("default off: missing/malformed prefs parse to off", () => {
  assert.deepEqual(parseMusicPref(null), { on: false })
  assert.deepEqual(parseMusicPref(undefined), { on: false })
  assert.deepEqual(parseMusicPref(""), { on: false })
  assert.deepEqual(parseMusicPref("not json"), { on: false })
  assert.deepEqual(parseMusicPref('{"on":"yes"}'), { on: false })
  assert.deepEqual(parseMusicPref('{"on":true}'), { on: true })
  assert.equal(serializeMusicPref({ on: true }), '{"on":true}')
  assert.equal(serializeMusicPref({ on: false }), '{"on":false}')
})

test("toggle transitions and remembered pref", () => {
  assert.equal(nextMusicState("off"), "loading")
  assert.equal(nextMusicState("paused"), "loading")
  assert.equal(nextMusicState("error"), "loading")
  assert.equal(nextMusicState("playing"), "paused")
  assert.equal(nextMusicState("loading"), "paused")
  assert.deepEqual(prefForState("playing"), { on: true })
  assert.deepEqual(prefForState("paused"), { on: false })
  assert.deepEqual(prefForState("off"), { on: false })
  assert.deepEqual(prefForState("error"), { on: false })
  assert.deepEqual(prefForState("loading"), { on: false })
})

test("base64 decode accepts wrapped text, rejects garbage", () => {
  const bytes = decodeBase64("aGVs\nbG8=")
  assert.equal(new TextDecoder().decode(bytes), "hello")
  assert.equal(decodeBase64(""), null)
  assert.equal(decodeBase64("!!!"), null)
  assert.equal(decodeBase64("abc"), null)
})

test("shipped assets decode to a real mp3 and webp", () => {
  const audio = decodeBase64(
    readFileSync("sites-v23/public/yoru-narita-8bit.mp3.b64.txt", "utf8"),
  )
  assert.ok(audio.length > 1_000_000)
  // MP3 frame sync or ID3 header.
  assert.ok(
    (audio[0] === 0xff && (audio[1] & 0xe0) === 0xe0) ||
      String.fromCharCode(...audio.slice(0, 3)) === "ID3",
  )
  const cover = decodeBase64(
    readFileSync("sites-v23/public/yoru-narita-cover.webp.b64.txt", "utf8"),
  )
  assert.equal(String.fromCharCode(...cover.slice(0, 4)), "RIFF")
  assert.equal(String.fromCharCode(...cover.slice(8, 12)), "WEBP")
  console.log(
    "audio sha256",
    createHash("sha256").update(audio).digest("hex"),
    "cover sha256",
    createHash("sha256").update(cover).digest("hex"),
  )
})

test("player wiring: loop, localStorage, cover card, no autoplay", () => {
  const player = readFileSync("sites-v23/app/music-player.tsx", "utf8")
  assert.match(player, /audio\.loop = true/)
  assert.match(player, /MUSIC_STORAGE_KEY/)
  assert.match(player, /localStorage\.setItem/)
  assert.match(player, /MUSIC_TITLE/)
  assert.doesNotMatch(player, /autoPlay/)
  assert.match(player, /MusicController/)
  assert.match(player, /dispose\(\)/)
  assert.match(player, /revokeObjectURL/)
  const page = readFileSync("sites-v23/app/page.tsx", "utf8")
  assert.match(page, /import \{MusicPlayer\} from "\.\/music-player"/)
  assert.match(page, /<MusicPlayer ja=\{ja\}\/>/)
  assert.equal(MUSIC_STORAGE_KEY, "mou-music")
  assert.equal(MUSIC_TITLE, "夜行成田 8-BIT REMIX")
  assert.match(MUSIC_AUDIO_SRC, /yoru-narita-8bit/)
  assert.match(MUSIC_COVER_SRC, /yoru-narita-cover/)
})

// --- Business #86 race retest: deferred invented loads ---
import { MusicController } from "../sites-v23/app/music-logic.ts"

function deferred() {
  let resolve, reject
  const promise = new Promise((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}
function harness() {
  const audioLoad = deferred(), coverLoad = deferred()
  const calls = { play: 0, pause: 0, revoked: [], remembered: [], changes: [] }
  const handle = {
    url: "blob:audio",
    play: () => { calls.play++; return Promise.resolve() },
    pause: () => { calls.pause++ },
  }
  const controller = new MusicController({
    loadAudio: () => audioLoad.promise,
    loadCover: () => coverLoad.promise,
    revoke: (url) => calls.revoked.push(url),
    remember: (on) => calls.remembered.push(on),
    onChange: (state, cover) => calls.changes.push([state, cover]),
  })
  return { controller, audioLoad, coverLoad, calls, handle }
}
const tick = () => new Promise((r) => setImmediate(r))

test("#86 close during load: late arrival stays silent, pref stays off, URLs revoked", async () => {
  const { controller, audioLoad, coverLoad, calls, handle } = harness()
  const pending = controller.toggle()
  assert.equal(controller.state, "loading")
  controller.close()
  assert.equal(controller.state, "off")
  audioLoad.resolve(handle); coverLoad.resolve("blob:cover")
  await pending; await tick()
  assert.equal(calls.play, 0)
  assert.deepEqual(calls.revoked.sort(), ["blob:audio", "blob:cover"])
  assert.deepEqual(calls.remembered, [false])
  assert.equal(controller.state, "off")
  assert.equal(controller.cover, "")
})

test("#86 unmount during load: no residue, no pref rewrite, no late onChange", async () => {
  const { controller, audioLoad, coverLoad, calls, handle } = harness()
  const pending = controller.toggle()
  controller.dispose()
  const changesAtDispose = calls.changes.length
  audioLoad.resolve(handle); coverLoad.resolve("blob:cover")
  await pending; await tick()
  assert.equal(calls.play, 0)
  assert.deepEqual(calls.revoked.sort(), ["blob:audio", "blob:cover"])
  assert.deepEqual(calls.remembered, [])
  assert.equal(calls.changes.length, changesAtDispose)
})

test("#86 close while play() pending: paused again, pref not rewritten on", async () => {
  const { controller, audioLoad, coverLoad, calls, handle } = harness()
  const playGate = deferred()
  handle.play = () => { calls.play++; return playGate.promise }
  const pending = controller.toggle()
  audioLoad.resolve(handle); coverLoad.resolve("blob:cover")
  await tick(); await tick()
  assert.equal(calls.play, 1)
  controller.close()
  playGate.resolve()
  await pending; await tick()
  assert.ok(calls.pause >= 1)
  assert.deepEqual(calls.remembered, [false])
  assert.equal(controller.state, "off")
  assert.deepEqual(calls.revoked.sort(), ["blob:audio", "blob:cover"])
})

test("#86 tap again while loading cancels; stale error cannot overwrite close", async () => {
  const a = harness()
  const pendingA = a.controller.toggle()
  await a.controller.toggle()
  assert.equal(a.controller.state, "paused")
  a.audioLoad.resolve(a.handle); a.coverLoad.resolve("blob:cover")
  await pendingA; await tick()
  assert.equal(a.calls.play, 0)
  assert.deepEqual(a.calls.revoked.sort(), ["blob:audio", "blob:cover"])
  assert.deepEqual(a.calls.remembered, [false])

  const b = harness()
  const pendingB = b.controller.toggle()
  b.controller.close()
  b.audioLoad.reject(new Error("invented failure")); b.coverLoad.resolve("blob:cover")
  await pendingB; await tick()
  assert.equal(b.controller.state, "off")
  assert.deepEqual(b.calls.remembered, [false])
})

test("normal play/pause/close still works and close releases both URLs", async () => {
  const { controller, audioLoad, coverLoad, calls, handle } = harness()
  const pending = controller.toggle()
  audioLoad.resolve(handle); coverLoad.resolve("blob:cover")
  await pending; await tick()
  assert.equal(controller.state, "playing")
  assert.equal(controller.cover, "blob:cover")
  assert.deepEqual(calls.remembered, [true])
  await controller.toggle()
  assert.equal(controller.state, "paused")
  controller.close()
  assert.equal(controller.state, "off")
  assert.deepEqual(calls.revoked.sort(), ["blob:audio", "blob:cover"])
  assert.deepEqual(calls.remembered, [true, false, false])
})
