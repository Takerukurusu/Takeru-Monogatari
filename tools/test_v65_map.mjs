// 6.5 map walking phase 2: Narita pixel mini-map logic + wiring.
// Invented prototype data only; never touches a save.
// Run: node --import ./tools/ts-resolve-hook.mjs --test tools/test_v65_map.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import {
  LANDMARKS,
  MAP_H,
  MAP_ROWS,
  MAP_W,
  START,
  companionPosition,
  findPath,
  isWalkable,
  landmarkAt,
  nearestWalkable,
  resolveDestination,
  tileAt,
} from "../sites-v23/app/map-logic.ts"

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8")
const adjacent = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1

function assertValidPath(from, path, to) {
  assert.ok(Array.isArray(path), "path exists")
  let cur = from
  for (const step of path) {
    assert.ok(adjacent(cur, step), `step ${JSON.stringify(cur)}->${JSON.stringify(step)} adjacent`)
    assert.ok(isWalkable(step.x, step.y), `step ${JSON.stringify(step)} walkable, got ${tileAt(step.x, step.y)}`)
    cur = step
  }
  assert.deepEqual(cur, to)
}

test("map grid is rectangular and start/landmarks are walkable", () => {
  assert.equal(MAP_W, 24)
  assert.equal(MAP_H, 16)
  for (const row of MAP_ROWS) assert.equal(row.length, MAP_W)
  assert.ok(isWalkable(START.x, START.y))
  // Producer's fixed landmark list: no school, AEON TOWN (not Aeon Mall).
  assert.deepEqual(
    LANDMARKS.map((l) => l.id),
    ["station", "omotesando", "airport", "home", "aeon-town", "kozu-no-mori", "naritasan-park"],
  )
  assert.equal(LANDMARKS.find((l) => l.id === "aeon-town").nameZh, "AEON TOWN")
  for (const l of LANDMARKS) {
    assert.doesNotMatch(`${l.nameZh}${l.nameJa}`, /学校|イオンモール/)
  }
  const home = LANDMARKS.find((l) => l.id === "home")
  assert.equal(home.nameZh, "桥贺台")
  assert.equal(home.href, "/")
  for (const l of LANDMARKS) {
    assert.ok(isWalkable(l.x, l.y), `${l.id} walkable`)
    assert.equal(landmarkAt(l.x, l.y)?.id, l.id)
  }
})

test("every walkable tile is reachable from start (no sealed pockets)", () => {
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      if (!isWalkable(x, y)) continue
      assert.ok(findPath(START, { x, y }), `(${x},${y}) reachable`)
    }
  }
})

test("landmark-to-landmark paths never cross blocked tiles", () => {
  const byId = Object.fromEntries(LANDMARKS.map((l) => [l.id, l]))
  for (const [from, to] of [
    ["station", "omotesando"],
    ["station", "airport"],
    ["station", "home"],
    ["home", "aeon-town"],
    ["station", "kozu-no-mori"],
    ["omotesando", "naritasan-park"],
    ["home", "airport"],
  ]) {
    assertValidPath(byId[from], findPath(byId[from], byId[to]), { x: byId[to].x, y: byId[to].y })
  }
})

test("blocked tiles are never a direct path target (no walls, water, hills, rail)", () => {
  for (const blocked of [
    { x: 16, y: 2 }, // temple building
    { x: 4, y: 9 }, // station building
    { x: 5, y: 13 }, // river
    { x: 22, y: 1 }, // hill
    { x: 0, y: 10 }, // rail
    { x: 2, y: 2 }, // forest
  ]) {
    assert.equal(isWalkable(blocked.x, blocked.y), false, JSON.stringify(blocked))
    assert.equal(findPath(START, blocked), null)
  }
  assert.equal(findPath(START, { x: -1, y: 0 }), null)
  assert.deepEqual(findPath(START, START), [])
})

test("clicking a blocked tile snaps to the nearest walkable tile with a valid path", () => {
  // Temple building click -> nearest plaza/grass, flagged as redirected.
  const dest = resolveDestination(START, { x: 16, y: 2 })
  assert.equal(dest.kind, "path")
  assert.equal(dest.redirected, true)
  assert.ok(isWalkable(dest.target.x, dest.target.y))
  assertValidPath(START, dest.path, dest.target)
  // River click near the bridge snaps to a bank/bridge tile, never water.
  const river = resolveDestination(START, { x: 15, y: 13 })
  assert.equal(river.kind, "path")
  assert.equal(river.redirected, true)
  assert.notEqual(tileAt(river.target.x, river.target.y), "~")
  assertValidPath(START, river.path, river.target)
})

test("clicking deep forest or out of bounds does not move", () => {
  assert.deepEqual(resolveDestination(START, { x: 1, y: 1 }), {
    kind: "blocked",
    reason: "no-nearby-tile",
  })
  assert.equal(nearestWalkable(1, 1), null)
  assert.deepEqual(resolveDestination(START, { x: 99, y: 99 }), {
    kind: "blocked",
    reason: "out-of-bounds",
  })
})

test("landmark click resolves to that landmark for the arrival panel", () => {
  for (const l of LANDMARKS) {
    const dest = resolveDestination(START, { x: l.x, y: l.y })
    assert.equal(dest.kind, "path")
    assert.equal(dest.redirected, false)
    assert.equal(dest.landmark?.id, l.id)
    assertValidPath(START, dest.path, { x: l.x, y: l.y })
  }
})

test("Motuan follows one tile behind the hero", () => {
  assert.deepEqual(companionPosition([START]), { x: START.x - 1, y: START.y })
  const history = [START, { x: 10, y: 10 }, { x: 11, y: 10 }]
  assert.deepEqual(companionPosition(history), { x: 10, y: 10 })
  assert.ok(isWalkable(companionPosition(history).x, companionPosition(history).y))
})

test("wiring: /map route renders the map; no save or storage access", () => {
  const page = read("sites-v23/app/map/page.tsx")
  assert.match(page, /NaritaMap/)
  const component = read("sites-v23/app/narita-map.tsx")
  assert.match(component, /resolveDestination/)
  assert.match(component, /companionPosition/)
  for (const src of [page, component, read("sites-v23/app/map-logic.ts")]) {
    assert.doesNotMatch(src, /SAVE SLOT|sessionStorage|fetch\(/)
    for (const k of [...src.matchAll(/localStorage\.getItem\("([^"]+)"\)/g)].map(m=>m[1])) assert.equal(k, "mou5")
  }
})

test("blocked click mid-walk resolves blocked from the intermediate tile", () => {
  // Hero is partway along station -> airport when the player clicks deep
  // forest: resolution must be blocked from where the hero actually is,
  // so the component cancels instead of finishing the old route.
  const route = resolveDestination(START, { x: 21, y: 10 })
  assert.equal(route.kind, "path")
  const midway = route.path[Math.floor(route.path.length / 2)]
  assert.deepEqual(resolveDestination(midway, { x: 1, y: 1 }), {
    kind: "blocked",
    reason: "no-nearby-tile",
  })
})

test("wiring: blocked click cancels path, pending and panel (no stale walk)", () => {
  const component = read("sites-v23/app/narita-map.tsx")
  const blockedBranch = component.match(
    /if \(dest\.kind === "blocked"\) \{([\s\S]*?)\n    \}/,
  )
  assert.ok(blockedBranch, "blocked branch exists")
  assert.match(blockedBranch[1], /setPath\(\[\]\)/)
  assert.match(blockedBranch[1], /setPending\(null\)/)
  assert.match(blockedBranch[1], /setPanel\(null\)/)
})

test("public map copy carries no private residence or pet names", () => {
  // /map is a public route: generic landmark copy only. Private naming
  // belongs to the owner presentation, not this prototype.
  for (const src of [
    read("sites-v23/app/map/page.tsx"),
    read("sites-v23/app/narita-map.tsx"),
    read("sites-v23/app/map-logic.ts"),
  ]) {
    assert.doesNotMatch(src, /肉肉|软软|的家|の家|自室|家里房间/)
  }
  for (const l of LANDMARKS) {
    assert.doesNotMatch(`${l.nameZh}${l.nameJa}${l.panelZh}${l.panelJa}`, /肉肉|软软|的家|の家|自室/)
  }
})

test("wiring: every landmark has a badge and home panel links back to the room", () => {
  const component = read("sites-v23/app/narita-map.tsx")
  for (const l of LANDMARKS) {
    assert.match(component, new RegExp(`"?${l.id}"?: "`), `badge for ${l.id}`)
  }
  assert.match(component, /panel\.href/)
  assert.match(component, /hrefLabelZh/)
})

test("linkage: home entry, landmark music, companion and weather", () => {
  const component = read("sites-v23/app/narita-map.tsx")
  const page = read("sites-v23/app/map/page.tsx")
  const home = read("sites-v23/app/page.tsx")
  assert.match(home, /<button type="button" className="mapKey" onClick=\{\(\)=>\{MapOpen\(true\)/)
  assert.doesNotMatch(page, /MusicPlayer/)
  assert.match(component, /<MusicPlayer ja=\{ja\} \/>/)
  assert.match(component, /landmarkTrack\(panel\.id, MUSIC_TRACKS\)/)
  assert.match(component, /PLAY_TRACK_EVENT/)
  assert.match(component, /播放此地曲目/)
  assert.match(component, /outdoorCompanion\(useCompanion\(\)\)/)
  assert.doesNotMatch(component, /fetchNaritaWeather|api\.open-meteo/)
  assert.match(component, /useSky\(prefsRaw !== null && prefs\.sky, now\)/)
  assert.match(component, /useSyncExternalStore<string \| null>/); assert.match(component, /\(\) => null\)/)
  assert.match(component, /天气暂不可用/)
  assert.match(component, /raw\.sky/); assert.match(component, /raw\.lang/); assert.match(component, /raw\.weather/)
  assert.match(component, /Asia\/Tokyo/)
  assert.match(component, /天气联动已关闭/); assert.match(component, /天気連動オフ/)
  assert.match(component, /この地の曲を再生/)
  assert.match(component, /seasonFor/)
  assert.doesNotMatch(component, /肉肉|软软/)
})

test("linkage: map entry is independent of garage key (sprites on/off, narrow)", () => {
  const home = read("sites-v23/app/page.tsx")
  const css = read("sites-v23/app/globals.css")
  assert.match(home, /<button type="button" className="mapKey" onClick=\{\(\)=>\{MapOpen\(true\)/)
  assert.ok(home.indexOf('className="garageKey"') < home.indexOf('className="mapKey"'), "garage key stays adjacent to Sprites, map key after it")
  assert.equal((home.match(/className="garageKey"/g) || []).length, 1)
  assert.ok(home.indexOf('className="mapKey"') > home.indexOf("opts.sprites&&"), "map entry outside sprites conditional")
  assert.match(css, /\.handheld \.mapKey\{left:0/)
  assert.match(css, /\.handheld \.garageKey\{right:0/)
  assert.match(css, /\.streetStage~\.mapKey/)
  assert.match(css, /\.mapKey\{[^}]*max-width:46vw/)
})

test("narrow screen: map scrolls in its own region, tiles keep 44px touch", () => {
  const component = read("sites-v23/app/narita-map.tsx")
  const page = read("sites-v23/app/map/page.tsx")
  // Shiyin review (#185): no page-level clip masking the problem and no
  // shrinking tiles below a tappable size. The grid keeps an explicit
  // minimum width (24x44px + gaps + padding) inside a horizontal scroll
  // region, so the page itself has no horizontal scroll.
  assert.match(component, /overflowX: "auto"/)
  assert.match(component, /repeat\(\$\{MAP_W\}, minmax\(44px, 1fr\)\)/)
  assert.match(component, /minWidth: MAP_W \* 44 \+ \(MAP_W - 1\) \+ 8/)
  assert.match(component, /minWidth: 44,\s+minHeight: 44,\s+width: "100%"/)
  assert.doesNotMatch(component, /overflowX: "clip"/)
  assert.doesNotMatch(page, /overflowX: "clip"/)
  // Landmark shortcut buttons stay reachable without scrolling the map.
  assert.match(component, /LANDMARKS\.map/)
})

test("map navigation stays inside the mounted game and reuses its music player", () => {
  const home = read("sites-v23/app/page.tsx")
  const component = read("sites-v23/app/narita-map.tsx")
  assert.match(home, /mapOpen\?<main className="deck mapDeck"/)
  assert.match(home, /<NaritaMap onReturnHome=\{\(\)=>MapOpen\(false\)\}/)
  assert.match(component, /onClick=\{onReturnHome\}/)
  assert.match(component, /<Link className="mapHudHome" href=\{panel.href\}/)
  assert.match(component, /!onReturnHome && <MusicPlayer/)
  assert.doesNotMatch(component, /<a\s+href=\{panel.href\}/)
})
