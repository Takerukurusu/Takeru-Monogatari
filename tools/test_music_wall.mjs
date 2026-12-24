import assert from "node:assert"
let n = 0
const ok = (c, m) => { assert(c, m); n++ }
const { wallSlots, landmarkTrack, parsePlayTrackDetail, PLAY_TRACK_EVENT } =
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
ok(landmarkTrack("narita-station", tracks).id === "fake-a", "landmark falls back to first shipped")
ok(landmarkTrack("unknown-place", tracks).id === "fake-a", "unknown landmark falls back")
ok(landmarkTrack("home", []) === null, "no catalog no track")
ok(parsePlayTrackDetail({ trackId: "fake-b" }, tracks) === "fake-b", "valid detail")
ok(parsePlayTrackDetail({ trackId: "nope" }, tracks) === null, "unknown id rejected")
ok(parsePlayTrackDetail(null, tracks) === null && parsePlayTrackDetail("fake-a", tracks) === null, "malformed detail rejected")
ok(parsePlayTrackDetail({ trackId: 42 }, tracks) === null, "non-string id rejected")
ok(PLAY_TRACK_EVENT === "mou:play-track", "event name stable")
console.log(`music-wall ${n}/${n} PASS`)
