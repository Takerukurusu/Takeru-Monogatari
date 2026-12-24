import assert from "node:assert"
let n = 0
const ok = (c, m) => { assert(c, m); n++ }
const { wallSlots, landmarkTrack, parsePlayTrackDetail, PLAY_TRACK_EVENT, LANDMARK_NAMES, LANDMARK_TRACKS } =
  await import("../sites-v23/app/music-wall-logic.ts")
// Fictional catalog only; never the real save or shipped assets.
const tracks = [
  { id: "fake-a", title: "虚构A", artist: "X", audioSrc: "/a.mp3", audioType: "audio/mpeg", coverSrc: "/a.webp", coverType: "image/webp" },
  { id: "fake-b", title: "虚构B", artist: "X", audioSrc: "/b.mp3", audioType: "audio/mpeg", coverSrc: "/b.webp", coverType: "image/webp" },
]
const slots = wallSlots(tracks, 12)
ok(slots.length === 12, "goal slots")
ok(slots[0].kind === "track" && slots[1].track.id === "fake-b", "shipped first")
ok(slots[2].kind === "locked" && !("track" in slots[2]), "locked has no invented track")
ok(wallSlots(tracks, 1).length === 2, "goal below shipped keeps shipped")
ok(wallSlots([], 12).every(s => s.kind === "locked"), "empty catalog all locked")
ok(wallSlots(tracks, NaN).length === 2, "bad goal sanitized")
ok(wallSlots([null, { id: "" }, tracks[0]], 3).filter(s => s.kind === "track").length === 1, "invalid entries dropped")
ok(landmarkTrack("station", tracks).id === "fake-a", "landmark falls back to first shipped")
ok(landmarkTrack("unknown-place", tracks).id === "fake-a", "unknown landmark falls back")
ok(landmarkTrack("home", []) === null, "no catalog no track")
ok(parsePlayTrackDetail({ trackId: "fake-b" }, tracks) === "fake-b", "valid detail")
ok(parsePlayTrackDetail({ trackId: "nope" }, tracks) === null, "unknown id rejected")
ok(parsePlayTrackDetail(null, tracks) === null && parsePlayTrackDetail("fake-a", tracks) === null, "malformed detail rejected")
ok(parsePlayTrackDetail({ trackId: 42 }, tracks) === null, "non-string id rejected")
ok(PLAY_TRACK_EVENT === "mou:play-track", "event name stable")
ok(JSON.stringify(LANDMARK_NAMES.map(l=>l.id))===JSON.stringify(["station","omotesando","airport","home","aeon-town","kozu-no-mori","naritasan-park"]),"landmark ids match phase-2 map")
ok(Object.keys(LANDMARK_TRACKS).every(id=>LANDMARK_NAMES.some(l=>l.id===id)),"landmark track keys unified")

// Controller play intent races (fictional tracks, deferred loads).
const { MusicController } = await import("../sites-v23/app/music-logic.ts")
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return{promise,resolve}}
const mkHandle=id=>({url:"blob:"+id,plays:0,pauses:0,async play(){this.plays++},pause(){this.pauses++}})
function mkController(loads){
  const remembered=[]
  const c=new MusicController({tracks,loadAudio:t=>loads[t.id].promise,loadCover:async()=>"blob:cover",revoke:()=>{},remember:(on,t)=>remembered.push([on,t.id])})
  return {c,remembered}
}
{ // slow load -> close -> late arrival must stay silent
  const loads={"fake-a":deferred(),"fake-b":deferred()}
  const {c,remembered}=mkController(loads)
  const pending=c.playTrack("fake-a")
  ok(c.state==="loading","play intent starts loading synchronously")
  c.close()
  const h=mkHandle("fake-a"); loads["fake-a"].resolve(h)
  await pending
  ok(c.state==="off"&&h.plays===0&&h.pauses>0,"close during slow load wins, no replay")
  ok(!remembered.some(([on])=>on),"remembered choice never flips back on")
}
{ // rapid switch: A slow, then B; A arrives late, only B plays
  const loads={"fake-a":deferred(),"fake-b":deferred()}
  const {c}=mkController(loads)
  const pa=c.playTrack("fake-a")
  const pb=c.playTrack("fake-b")
  const ha=mkHandle("fake-a"),hb=mkHandle("fake-b")
  loads["fake-b"].resolve(hb); await pb
  loads["fake-a"].resolve(ha); await pa
  ok(c.state==="playing"&&c.track.id==="fake-b"&&hb.plays===1&&ha.plays===0,"rapid switch keeps only latest track")
  await c.playTrack("fake-b")
  ok(c.state==="playing"&&hb.plays===1,"re-tap playing track does not toggle off")
  await c.playTrack("nope")
  ok(c.state==="playing"&&c.track.id==="fake-b","unknown id is a no-op")
}
console.log(`music-wall ${n}/${n} PASS`)

