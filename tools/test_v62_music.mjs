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
  MUSIC_TRACKS,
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

test("shipped assets are a real mp3 and webp", () => {
  const audio = readFileSync("sites-v23/public/yoru-narita-8bit.mp3")
  assert.ok(audio.length > 1_000_000)
  // MP3 frame sync or ID3 header.
  assert.ok(
    (audio[0] === 0xff && (audio[1] & 0xe0) === 0xe0) ||
      String.fromCharCode(...audio.slice(0, 3)) === "ID3",
  )
  const cover = readFileSync("sites-v23/public/yoru-narita-cover.webp")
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
  assert.match(player, /MUSIC_TRACKS/)
  assert.match(player, /<strong>\{track.title\}<\/strong>/)
  assert.doesNotMatch(player, /autoPlay/)
  assert.match(player, /MusicController/)
  assert.match(player, /dispose\(\)/)
  assert.match(player, /revokeObjectURL/)
  const page = readFileSync("sites-v23/app/page.tsx", "utf8")
  assert.match(page, /import \{MusicPlayer\} from "\.\/music-player"/)
  assert.match(page, /<MusicPlayer ja=\{ja\} sceneLocation=\{locationSlot\} sceneId=\{newId\}>[\s\S]*?!view\?home\(\)[\s\S]*?<\/MusicPlayer>/)
  assert.equal(MUSIC_STORAGE_KEY, "mou-music")
  assert.equal(MUSIC_TITLE, "夜行成田 8-BIT REMIX")
  assert.equal(MUSIC_AUDIO_SRC, "/yoru-narita-8bit.mp3")
  assert.equal(MUSIC_COVER_SRC, "/yoru-narita-cover.webp")
})

test("record launcher uses album art and rotates only while actually playing", () => {
  const player = readFileSync("sites-v23/app/music-player.tsx", "utf8")
  const css = readFileSync("sites-v23/app/globals.css", "utf8") + readFileSync("sites-v23/app/map-wall.css", "utf8")
  assert.match(player, /const coverImage = .*cover \|\| track.coverSrc/)
  assert.match(player, /mouMusic__disc" aria-hidden="true"><i className="mouMusic__recordCover" style=\{\{ backgroundImage: coverImage \}\}/)
  assert.match(player, /const playing = state === "playing"/)
  assert.match(player, /data-playing=\{playing\}/)
  assert.match(css, /\.mouMusic__launcher\{[^}]*width:48px;height:48px/)
  assert.match(css, /\.mouMusic__disc\{[^}]*animation:mouDiscSpin 7s linear infinite;animation-play-state:paused/)
  assert.match(css, /\.mouMusic__recordCover\{[^}]*border-radius:50%[^}]*background-size:cover/)
  assert.match(css, /\.mouMusic\[data-playing=true\] \.mouMusic__disc\{animation-play-state:running\}/)
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)\{\.mouMusic__disc[^}]*animation:none!important/)
  assert.match(css, /body\.still \.mouMusic__disc[^}]*animation:none!important/)
})

test("track catalog is append-only in structure, selection binds every current field", () => {
  assert.ok(MUSIC_TRACKS.length >= 1)
  assert.equal(new Set(MUSIC_TRACKS.map(t => t.id)).size, MUSIC_TRACKS.length)
  for (const t of MUSIC_TRACKS) {
    assert.ok(t.id && t.title && t.artist && t.audioType && t.coverType)
    assert.ok(readFileSync("sites-v23/public" + t.audioSrc).length > 0)
    assert.ok(readFileSync("sites-v23/public" + t.coverSrc).length > 0)
  }
  const player = readFileSync("sites-v23/app/music-player.tsx", "utf8")
  assert.match(player, /MUSIC_TRACKS.map\(item => <option/)
  assert.match(player, /chooseRecord\(e.target.value\)/); assert.match(player,/function chooseRecord\(id:string\).*c.selectTrack\(id\)/)
  assert.match(player, /selected.audioSrc, selected.audioType/)
  assert.match(player, /selected.coverSrc, selected.coverType/)
  assert.match(player, /track.artist/)
  assert.deepEqual(parseMusicPref(serializeMusicPref({on:false, trackId:"later"})), {on:false, trackId:"later"})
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

// --- QA10/QA20: rapid reopen, stale play() must not stop current ---
function reopenHarness() {
  const calls = { play: 0, pause: 0, revoked: [], remembered: [] }
  const playGates = []
  const handle = {
    url: "blob:audio",
    play: () => { calls.play++; const g = deferred(); playGates.push(g); return g.promise },
    pause: () => { calls.pause++ },
  }
  let loads = 0
  const controller = new MusicController({
    loadAudio: () => { loads++; return Promise.resolve(handle) },
    loadCover: () => Promise.resolve("blob:cover-" + loads),
    revoke: (url) => calls.revoked.push(url),
    remember: (on) => calls.remembered.push(on),
  })
  return { controller, calls, handle, playGates }
}

test("QA10 cancel then reopen: stale play() resolution does not pause current", async () => {
  const { controller, calls, playGates } = reopenHarness()
  const first = controller.toggle()
  await tick(); await tick()
  assert.equal(calls.play, 1)
  await controller.toggle() // cancel while play() pending
  const second = controller.toggle() // rapid reopen, same handle
  await tick(); await tick()
  assert.equal(calls.play, 2)
  const pausesBefore = calls.pause
  playGates[0].resolve() // stale attempt resolves late
  await first; await tick()
  assert.equal(calls.pause, pausesBefore)
  playGates[1].resolve()
  await second; await tick()
  assert.equal(controller.state, "playing")
  assert.deepEqual(calls.remembered, [false, true])
})

test("QA10 close then reopen: stale play() resolution does not pause or release current", async () => {
  const { controller, calls, playGates } = reopenHarness()
  const first = controller.toggle()
  await tick(); await tick()
  controller.close()
  const second = controller.toggle()
  await tick(); await tick()
  assert.equal(calls.play, 2)
  const pausesBefore = calls.pause
  const revokedBefore = calls.revoked.length
  playGates[0].resolve()
  await first; await tick()
  assert.equal(calls.pause, pausesBefore)
  assert.equal(calls.revoked.length, revokedBefore)
  playGates[1].resolve()
  await second; await tick()
  assert.equal(controller.state, "playing")
})

test("QA10 dispose/revive remount: stale play() resolution does not stop current", async () => {
  const { controller, calls, playGates } = reopenHarness()
  const first = controller.toggle()
  await tick(); await tick()
  controller.dispose()
  controller.revive()
  const second = controller.toggle()
  await tick(); await tick()
  assert.equal(calls.play, 2)
  const pausesBefore = calls.pause
  playGates[0].resolve()
  await first; await tick()
  assert.equal(calls.pause, pausesBefore)
  playGates[1].resolve()
  await second; await tick()
  assert.equal(controller.state, "playing")
})

// Two fictional catalog entries; no extra media is shipped.
const TRACKS = [
  {id:"a",title:"A",artist:"Artist A",audioSrc:"/a.mp3",audioType:"audio/mpeg",coverSrc:"/a.webp",coverType:"image/webp"},
  {id:"b",title:"B",artist:"Artist B",audioSrc:"/b.mp3",audioType:"audio/mpeg",coverSrc:"/b.webp",coverType:"image/webp"},
]
function multiHarness(initialTrackId) {
  const events = [], remembered = [], revoked = [], audioLoads = [], coverLoads = [], handles = []
  const controller = new MusicController({
    tracks: TRACKS, initialTrackId,
    loadAudio(track) {const gate=deferred(); audioLoads.push({track,gate}); return gate.promise},
    loadCover(track) {const gate=deferred(); coverLoads.push({track,gate}); return gate.promise},
    revoke(url) {revoked.push(url)},
    remember(on,track) {remembered.push([on,track.id])},
    onChange(state,cover,track) {events.push([state,cover,track.id])},
  })
  function handle(id, pending) {
    const h={url:"blob:audio-"+id,plays:0,pauses:0,play(){this.plays++;return pending?.promise ?? Promise.resolve()},pause(){this.pauses++}}
    handles.push(h);return h
  }
  return {controller,events,remembered,revoked,audioLoads,coverLoads,handle,handles}
}

test("catalog selection remembers valid id, unknown and same id are no-ops, stopped stays silent", async () => {
  const m=multiHarness("b")
  assert.equal(m.controller.track.id,"b")
  m.controller.revive()
  assert.deepEqual(m.events.at(-1),["off","","b"])
  await m.controller.selectTrack("bogus")
  await m.controller.selectTrack("b")
  assert.deepEqual(m.remembered,[])
  await m.controller.selectTrack("a")
  assert.deepEqual(m.events.at(-1),["off","","a"])
  assert.deepEqual(m.remembered,[[false,"a"]])
  assert.equal(m.audioLoads.length,0)
  assert.equal(multiHarness("missing").controller.track.id,"a")
})

test("playing selection releases old audio/art and starts chosen track", async () => {
  const m=multiHarness()
  const first=m.controller.toggle(); const a=m.handle("a")
  m.coverLoads[0].gate.resolve("blob:cover-a"); m.audioLoads[0].gate.resolve(a)
  await first; await tick()
  assert.equal(m.controller.state,"playing")
  const next=m.controller.selectTrack("b")
  assert.equal(m.controller.track.id,"b")
  assert.equal(m.controller.cover,"")
  assert.equal(a.pauses,1)
  assert.ok(m.revoked.includes("blob:audio-a") && m.revoked.includes("blob:cover-a"))
  assert.equal(m.audioLoads[1].track.id,"b"); assert.equal(m.coverLoads[1].track.id,"b")
  const b=m.handle("b"); m.coverLoads[1].gate.resolve("blob:cover-b");m.audioLoads[1].gate.resolve(b)
  await next;await tick()
  assert.deepEqual(m.events.at(-1),["playing","blob:cover-b","b"])
  assert.equal(b.plays,1)
  await m.controller.toggle()
  assert.equal(m.controller.state,"paused")
  await m.controller.selectTrack("a")
  assert.equal(m.controller.state,"paused");assert.equal(m.audioLoads.length,2)
})

test("switch during old load: stale audio/cover never take over chosen track", async () => {
  const m=multiHarness()
  const first=m.controller.toggle()
  const next=m.controller.selectTrack("b")
  const b=m.handle("b");m.coverLoads[1].gate.resolve("blob:cover-b");m.audioLoads[1].gate.resolve(b)
  await next;await tick()
  const a=m.handle("a");m.coverLoads[0].gate.resolve("blob:cover-a");m.audioLoads[0].gate.resolve(a)
  await first;await tick()
  assert.equal(a.plays,0)
  assert.ok(m.revoked.includes("blob:audio-a") && m.revoked.includes("blob:cover-a"))
  assert.deepEqual(m.events.at(-1),["playing","blob:cover-b","b"])
  assert.equal(b.pauses,0)
})

test("switch during pending play: resolving old play must never stop new handle", async () => {
  const m=multiHarness(), play=deferred()
  const first=m.controller.toggle();const a=m.handle("a",play)
  m.audioLoads[0].gate.resolve(a);m.coverLoads[0].gate.resolve("blob:cover-a")
  await tick();await tick()
  assert.equal(a.plays,1)
  const next=m.controller.selectTrack("b");const b=m.handle("b")
  m.audioLoads[1].gate.resolve(b);m.coverLoads[1].gate.resolve("blob:cover-b")
  await next;await tick()
  play.resolve();await first
  assert.equal(b.pauses,0);assert.ok(a.pauses>=1)
  assert.deepEqual(m.events.at(-1),["playing","blob:cover-b","b"])
})

test("collapsed music launcher has a reserved HUD slot beside home and nav controls",()=>{
 const css=readFileSync(new URL("../sites-v23/app/globals.css",import.meta.url),"utf8")+readFileSync(new URL("../sites-v23/app/map-wall.css",import.meta.url),"utf8")
 assert.match(css,/\.vShell:has\(\.home:not\(\.admire\)\) \.pad\{padding-right:58px\}/)
 assert.match(css,/\.vShell:has\(nav\) nav\{padding-right:72px\}/)
 assert.match(css,/\.vShell>\.mouMusic\{right:max\(10px,calc\(\(100vw - 540px\)\/2/)
 assert.match(css,/\.vShell:has\(\.batch\)>\.mouMusic\{visibility:hidden;pointer-events:none\}/)
})

test("room monitor retains the active sleeve and uses the same transport", () => {
  const player = readFileSync("sites-v23/app/music-player.tsx", "utf8")
  const room = readFileSync("sites-v23/app/room-art-layer.tsx", "utf8")
  assert.ok(room.includes("<RoomMusicScreen/>"))
  assert.ok(player.includes("<Monitor.Provider value={screen}>{children}</Monitor.Provider>"))
  const screen = player.slice(player.indexOf("const screen ="), player.indexOf("<Monitor.Provider"))
  assert.ok(screen.includes("<image href={cover || track.coverSrc}"))
  assert.ok(screen.includes("aria-pressed={playing}"))
  assert.ok(screen.includes("onClick={toggleRecord}")); assert.match(player,/function toggleRecord\(\).*c.toggle\(\)/)
  assert.equal(player.split("new MusicController(").length - 1, 1)
  assert.doesNotMatch(room, /new (Audio|MusicController)\(/)
})


// --- External interruption: OS/other-app pause or media error ---
function interruptHarness() {
  const calls = { play: 0, pause: 0, revoked: [], remembered: [], unwatch: 0 }
  let notify = null
  let actualPaused = true
  const handle = {
    url: "blob:audio",
    play: () => { calls.play++; actualPaused = false; return Promise.resolve() },
    // Browsers fire "pause" for our own pause() too (asynchronously;
    // the harness fires synchronously unless a test queues it).
    pause: () => { calls.pause++; actualPaused = true; notify?.("paused") },
    paused: () => actualPaused,
    watch: (cb) => { notify = cb; return () => { calls.unwatch++; } },
  }
  const controller = new MusicController({
    loadAudio: () => Promise.resolve(handle),
    loadCover: () => Promise.resolve("blob:cover"),
    revoke: (url) => calls.revoked.push(url),
    remember: (on) => calls.remembered.push(on),
  })
  return { controller, calls, handle,
    // Genuine external pause: the element really is paused.
    interrupt: (kind) => { if (kind === "paused") actualPaused = true; notify?.(kind) },
    // Queued stale event delivered after playback resumed.
    stalePause: () => notify?.("paused") }
}

test("external pause syncs HUD state once; own pause is not double-counted", async () => {
  const { controller, calls, interrupt } = interruptHarness()
  await controller.toggle(); await tick()
  assert.equal(controller.state, "playing")
  interrupt("paused") // iOS interruption, not our pause()
  assert.equal(controller.state, "paused")
  assert.deepEqual(calls.remembered, [true, false])
  await controller.toggle(); await tick() // resume reuses handle
  assert.equal(controller.state, "playing")
  await controller.toggle() // own pause fires the event synchronously
  assert.equal(controller.state, "paused")
  assert.deepEqual(calls.remembered, [true, false, true, false])
})

test("media error while playing releases handle; retry reloads; stale notify ignored", async () => {
  const { controller, calls, interrupt } = interruptHarness()
  await controller.toggle(); await tick()
  assert.equal(controller.state, "playing")
  interrupt("error")
  assert.equal(controller.state, "error")
  assert.equal(controller.cover, "")
  assert.deepEqual(calls.revoked.sort(), ["blob:audio", "blob:cover"])
  assert.deepEqual(calls.remembered, [true, false])
  assert.equal(calls.unwatch, 1)
  interrupt("paused") // stale subscription callback after release
  assert.equal(controller.state, "error")
  assert.deepEqual(calls.remembered, [true, false])
  await controller.toggle(); await tick() // retry reloads and re-watches
  assert.equal(controller.state, "playing")
  controller.close()
  assert.equal(controller.state, "off")
  interrupt("paused")
  assert.equal(controller.state, "off")
})

test("player wires pause/error listeners with cleanup", () => {
  const player = readFileSync("sites-v23/app/music-player.tsx", "utf8")
  assert.match(player, /addEventListener\("pause", onPause\)/)
  assert.match(player, /addEventListener\("error", onError\)/)
  assert.match(player, /removeEventListener\("pause", onPause\)/)
  assert.match(player, /removeEventListener\("error", onError\)/)
  // Stale queued pause events are dropped at the bridge.
  assert.match(player, /if \(audio\.paused\) notify\("paused"\)/)
})

test("stale queued pause event after resume does not pause the HUD", async () => {
  const { controller, calls, stalePause } = interruptHarness()
  await controller.toggle(); await tick()
  assert.equal(controller.state, "playing")
  await controller.toggle() // own pause; its event is still queued
  assert.equal(controller.state, "paused")
  await controller.toggle(); await tick() // resumed before event lands
  assert.equal(controller.state, "playing")
  stalePause() // last round's pause event, audio actually playing
  assert.equal(controller.state, "playing")
  assert.deepEqual(calls.remembered, [true, false, true])
})

test("error during cover load revokes the late cover; retry reloads", async () => {
  const calls = { revoked: [], remembered: [] }
  let notify = null
  let resolveCover = null
  let coverLoads = 0
  const handle = {
    url: "blob:audio",
    play: () => Promise.resolve(),
    pause: () => {},
    paused: () => false,
    watch: (cb) => { notify = cb; return () => {} },
  }
  const controller = new MusicController({
    loadAudio: () => Promise.resolve(handle),
    loadCover: () => {
      coverLoads++
      return coverLoads === 1
        ? new Promise((resolve) => { resolveCover = resolve })
        : Promise.resolve("blob:cover2")
    },
    revoke: (url) => calls.revoked.push(url),
    remember: (on) => calls.remembered.push(on),
  })
  await controller.toggle(); await tick()
  assert.equal(controller.state, "playing")
  assert.equal(controller.cover, "") // cover still loading
  notify("error")
  assert.equal(controller.state, "error")
  resolveCover("blob:latecover") // unfinished load lands after error
  await tick()
  assert.equal(controller.cover, "")
  assert.ok(calls.revoked.includes("blob:latecover"))
  await controller.toggle(); await tick() // retry reloads audio+cover
  assert.equal(controller.state, "playing")
  assert.equal(controller.cover, "blob:cover2")
})

test("error while paused releases the dead handle; retry reloads", async () => {
  const { controller, calls, interrupt } = interruptHarness()
  await controller.toggle(); await tick()
  await controller.toggle() // own pause
  assert.equal(controller.state, "paused")
  interrupt("error")
  assert.equal(controller.state, "error")
  assert.equal(controller.cover, "")
  assert.deepEqual(calls.remembered, [true, false]) // no double remember
  await controller.toggle(); await tick()
  assert.equal(controller.state, "playing")
})

test("media error while play() pending releases dead handle; retry reloads", async () => {
  const calls = { loads: 0, revoked: [], remembered: [] }
  let notify = null
  let rejectPlay = null
  const controller = new MusicController({
    loadAudio: () => {
      calls.loads++
      const n = calls.loads
      return Promise.resolve({
        url: `blob:audio${n}`,
        // First handle: play() stays pending until the test rejects
        // it, after the media error event has already fired.
        play: () => n === 1
          ? new Promise((_, reject) => { rejectPlay = reject })
          : Promise.resolve(),
        pause: () => {},
        paused: () => true,
        watch: (cb) => { notify = cb; return () => {} },
      })
    },
    loadCover: () => Promise.resolve("blob:cover"),
    revoke: (url) => calls.revoked.push(url),
    remember: (on) => calls.remembered.push(on),
  })
  const pending = controller.toggle()
  await tick() // handle adopted, play() pending, still loading
  assert.equal(controller.state, "loading")
  notify("error") // genuine media error mid-load
  assert.equal(controller.state, "error")
  assert.equal(controller.cover, "")
  assert.ok(calls.revoked.includes("blob:audio1"))
  rejectPlay(new Error("decode")) // pending play() now rejects
  await pending; await tick()
  assert.equal(controller.state, "error") // stale attempt cannot overwrite
  assert.deepEqual(calls.remembered, []) // never played, pref untouched
  await controller.toggle(); await tick() // retry must load a fresh handle
  assert.equal(calls.loads, 2)
  assert.equal(controller.state, "playing")
})

test("media error arriving after play() rejection releases; plain rejection keeps handle", async () => {
  const calls = { loads: 0, revoked: [], remembered: [] }
  let notify = null
  let failPlay = true
  const controller = new MusicController({
    loadAudio: () => {
      calls.loads++
      return Promise.resolve({
        url: `blob:audio${calls.loads}`,
        play: () => failPlay
          ? Promise.reject(new Error("decode"))
          : Promise.resolve(),
        pause: () => {},
        paused: () => true,
        watch: (cb) => { notify = cb; return () => {} },
      })
    },
    loadCover: () => Promise.resolve("blob:cover"),
    revoke: (url) => calls.revoked.push(url),
    remember: (on) => calls.remembered.push(on),
  })
  await controller.toggle(); await tick() // play() rejects first
  assert.equal(controller.state, "error")
  notify("error") // media error event lands after the rejection
  assert.equal(controller.state, "error")
  assert.ok(calls.revoked.includes("blob:audio1"))
  failPlay = false
  await controller.toggle(); await tick() // retry reloads, not dead handle
  assert.equal(calls.loads, 2)
  assert.equal(controller.state, "playing")

  // A plain play() rejection with no media error (e.g. NotAllowed)
  // keeps the handle: retry reuses it instead of refetching.
  const plain = { loads: 0 }
  let plainFail = true
  const plainController = new MusicController({
    loadAudio: () => {
      plain.loads++
      return Promise.resolve({
        url: "blob:plain",
        play: () => plainFail
          ? Promise.reject(new Error("NotAllowedError"))
          : Promise.resolve(),
        pause: () => {},
        paused: () => true,
        watch: () => () => {},
      })
    },
    loadCover: () => Promise.resolve("blob:cover"),
    revoke: () => {},
    remember: () => {},
  })
  await plainController.toggle(); await tick()
  assert.equal(plainController.state, "error")
  plainFail = false
  await plainController.toggle(); await tick()
  assert.equal(plain.loads, 1) // same handle reused
  assert.equal(plainController.state, "playing")
})
