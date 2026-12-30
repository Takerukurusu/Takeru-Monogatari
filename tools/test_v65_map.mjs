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
  SCENE_DESTINATIONS,sceneDestination,sceneForTheme,validSceneMapArt,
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

test("the live map has precisely the five implemented scenes and assets",()=>{
 assert.deepEqual(SCENE_DESTINATIONS.map(s=>[s.id,s.theme,s.image]),[
  ["residential",1,"/dawn.webp"],["airport",2,"/day.webp"],["station",3,"/sunset.webp"],["convenience",4,"/dusk.webp"],["omotesando",5,"/midnight.webp"]])
 for(const item of SCENE_DESTINATIONS){assert.equal(sceneDestination(item.id),item);assert.equal(sceneForTheme(item.theme),item);assert.ok(readFileSync(new URL("../sites-v23/public"+item.image,import.meta.url)).length>0)}
 for(const id of [null,"aeon-town","kozu-no-mori","naritasan-park","../../secret"])assert.equal(sceneDestination(id),null)
 assert.equal(sceneForTheme(0),null);assert.equal(sceneForTheme(9),null)
})
test("map artwork requires a reviewed local image and five bounded anchors",()=>{
 const anchors=Object.fromEntries(SCENE_DESTINATIONS.map((s,i)=>[s.id,{x:.1+i*.18,y:.5}]))
 const art={src:"/map-art/narita.webp",width:1000,height:1400,anchors}
 assert.equal(validSceneMapArt(art),true)
 assert.equal(validSceneMapArt(null),false)
 assert.equal(validSceneMapArt({...art,src:"https://example.com/map.webp"}),false)
 assert.equal(validSceneMapArt({...art,anchors:{...anchors,station:{x:1.2,y:.2}}}),false)
 assert.equal(validSceneMapArt({...art,anchors:{}}),false)
})
test("navigation selects the existing scene in the mounted game and keeps the player's preferences",()=>{
 const page=read("sites-v23/app/page.tsx"),map=read("sites-v23/app/narita-map.tsx")
 assert.match(page,/const sceneTheme=legacyTheme\(sceneOverride,opts.theme\)/)
 assert.match(page,/<WorldScene id=\{newId\} theme=\{sceneTheme\}/)
 assert.match(page,/timeSlot\(sceneTheme,hour\)/)
 assert.match(page,/onSelectScene=\{choice=>void route.select\(choice,\(\)=>MapOpen\(false\)\)\}/)
 assert.match(page,/onResetScene=\{\(\)=>\{SceneOverride\(null\);MapOpen\(false\)\}\}/)
 assert.match(page,/if\(v.theme!==undefined\)SceneOverride\(null\)/)
 assert.match(map,/onClick=\{\(\)=>onSelectScene\(scene.theme\)\}/)
 assert.match(map,/<Link key=\{scene.id\} href=\{"\/#scene-"\+scene.id\}/)
 assert.match(page,/RestoreHash\(\)/);assert.match(read("sites-v23/app/scene-navigation.tsx"),/sceneChoice\(location.hash.slice\(7\)\)/)
 assert.doesNotMatch(map,/window.location|location.reload|setPath|MAP_ROWS/)
})
test("local map has no save access and shares existing companion, weather and player",()=>{
 const map=read("sites-v23/app/narita-map.tsx"),route=read("sites-v23/app/map/page.tsx")
 assert.match(route,/NaritaMap/)
 assert.match(map,/outdoorCompanion\(useCompanion\(\)\)/)
 assert.match(map,/useSky\(prefsRaw !== null && prefs.sky, now\)/)
 assert.match(map,/Asia\/Tokyo/)
 assert.match(map,/天气暂不可用/);assert.match(map,/天气联动已关闭/)
 assert.match(map,/!onReturnHome&&<MusicPlayer ja=\{ja\}/)
 for(const src of [route,map]){assert.doesNotMatch(src,/SAVE SLOT|sessionStorage|fetch\(|肉肉|软软|的家/);for(const k of [...src.matchAll(/localStorage\.getItem\("([^"]+)"\)/g)].map(m=>m[1]))assert.equal(k,"mou5")}
 assert.doesNotMatch(route,/MusicPlayer/)
})
test("mobile map preserves five actionable cards or artwork markers and adds twelve reviewed destinations",()=>{
 const map=read("sites-v23/app/narita-map.tsx"),css=read("sites-v23/app/globals.css")+read("sites-v23/app/map-wall.css"),page=read("sites-v23/app/page.tsx")
 assert.match(map,/SCENE_DESTINATIONS.map\(scene=>destination\(scene,true\)\)/);assert.match(map,/NEW_SCENES.map\(scene=>/);assert.match(map,/onClick=\{\(\)=>onSelectScene\(scene.id\)\}/)
 assert.match(map,/!art&&<div className="sceneMapCards">\{SCENE_DESTINATIONS.map\(scene=>destination\(scene\)\)/)
 assert.match(map,/onError=\{\(\)=>\{if\(artFailed\)setBroken\(true\);else ArtFailed\(true\)\}\}/)
 assert.match(css,/\.sceneMapPin\{[^}]*min-width:44px;min-height:44px/)
 assert.match(css,/\.sceneMapCard\{min-height:44px/)
 assert.match(map,/className="sceneMapStatus"/);assert.match(css,/\.sceneMapStatus\{[^}]*color:var\(--l\)/)
 assert.match(page,/<button type="button" className="mapKey" onClick=\{\(\)=>\{MapOpen\(true\)/)
 assert.ok(page.indexOf('className="garageKey"')<page.indexOf('className="mapKey"'))
 assert.match(css,/\.handheld \.mapKey\{left:0/);assert.match(css,/\.handheld \.garageKey\{right:0/)
})

import {sceneMapArt} from "../sites-v23/app/scene-map-art.ts"
import {MAP_CAMERA_HOME,clampMapCamera,zoomMapCamera,panMapCamera,distance,midpoint} from "../sites-v23/app/map-camera.ts"
test("reviewed map publishes only the five real scene anchors",()=>{
 assert.equal(validSceneMapArt(sceneMapArt),true)
 assert.equal(Object.keys(sceneMapArt.anchors).length,5)
 assert.equal(sceneMapArt.width,1600);assert.equal(sceneMapArt.height,1200)
 assert.ok(readFileSync(new URL("../sites-v23/public"+sceneMapArt.src,import.meta.url)).length>0)
})
test("zoom retains gesture midpoint, clamps scale and pan, resets to full map",()=>{
 const size={width:320,height:240},p={x:160,y:120}
 assert.deepEqual(zoomMapCamera(MAP_CAMERA_HOME,2,p,p,size),{scale:2,x:-160,y:-120})
 assert.deepEqual(zoomMapCamera({scale:2,x:-160,y:-120},1,p,p,size),MAP_CAMERA_HOME)
 assert.deepEqual(zoomMapCamera(MAP_CAMERA_HOME,50,p,p,size),{scale:3.5,x:-400,y:-300})
 assert.deepEqual(clampMapCamera({scale:2,x:-1000,y:400},size),{scale:2,x:-320,y:0})
 assert.deepEqual(panMapCamera({scale:2,x:-160,y:-120},{x:-500,y:500},size),{scale:2,x:-320,y:0})
 assert.deepEqual(panMapCamera(MAP_CAMERA_HOME,{x:-500,y:500},size),MAP_CAMERA_HOME)
 assert.equal(distance({x:0,y:0},{x:3,y:4}),5)
 assert.deepEqual(midpoint({x:0,y:0},{x:4,y:8}),{x:2,y:4})
})
test("map gesture view captures movement and provides a non-gesture zoom path",()=>{
 const view=read("sites-v23/app/map-camera-view.tsx"),css=read("sites-v23/app/globals.css")+read("sites-v23/app/map-wall.css")
 assert.match(view,/setPointerCapture/);assert.match(view,/onPointerCancel/);assert.match(view,/distance\(start.current,p\)>8/)
 assert.match(view,/onClickCapture=\{clickGuard\}/);assert.match(view,/wheel.*passive:false/)
 assert.match(view,/恢复全图/);assert.match(css,/\.sceneMapCanvas\{touch-action:none/)
 assert.match(css,/--map-inv/)
})

test("layout keeps the #95 CSS split in cascade order",()=>{
 const layout=read("sites-v23/app/layout.tsx")
 assert.ok(layout.indexOf('import "./globals.css"')>=0)
 assert.ok(layout.indexOf('import "./globals.css"')<layout.indexOf('import "./map-wall.css"'))
})
test("pin center remains at the map anchor plus the fixed screen-space offset",()=>{
 const css=read("sites-v23/app/globals.css")+read("sites-v23/app/map-wall.css")
 assert.match(css,/transform:translate\(-50%,-50%\) scale\(var\(--map-inv,1\)\) translate\(var\(--pin-x,0px\),var\(--pin-y,0px\)\);transform-origin:center/)
 // CSS origin is the center (22px); unscaled translation cancels it before the parent scale.
 for(const scale of [1,1.8,2,3.5])for(const offset of [-28,0,18]){
  const relativeCenter=scale*(22-22+offset/scale)
  assert.ok(Math.abs(relativeCenter-offset)<1e-9)
  assert.ok(Math.abs(scale*(44/scale)-44)<1e-9)
 }
})
test("extra pointers are tracked through release; wheel at the scale boundary passes through",()=>{
 const view=read("sites-v23/app/map-camera-view.tsx")
 assert.match(view,/pointers.current.size>=2\|\|ignored.current.size/)
 assert.match(view,/ignored.current.add\(e.pointerId\)/)
 assert.match(view,/ignored.current.delete\(e.pointerId\)/)
 assert.match(view,/e.detail!==0&&\(dragged.current\|\|ignored.current.size>0\|\|performance.now\(\)<blockedUntil.current\)/)
 assert.ok(view.indexOf("if(next.scale===v.scale)return")<view.indexOf("e.preventDefault()"))
})
