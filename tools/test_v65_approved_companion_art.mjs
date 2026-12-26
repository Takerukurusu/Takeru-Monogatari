import assert from "node:assert/strict"
import test from "node:test"
import {existsSync,readFileSync} from "node:fs"
import {companionSideArt,reviewedRoomArtwork as art} from "../sites-v23/app/room-art-config.ts"
import {CAT_ATLAS,catFrame} from "../sites-v23/app/cat-atlas.ts"
import {playBox,playFacing,playBeat,playRouteStep,validRoomArtwork} from "../sites-v23/app/room-art-logic.ts"
const src=n=>readFileSync(new URL("../sites-v23/app/"+n,import.meta.url),"utf8")
test("reviewed local derivative paths and padded atlases are available; no arbitrary paths",()=>{
 assert.equal(validRoomArtwork(art),true)
 for(const path of [...Object.values(CAT_ATLAS).map(x=>x.split("?")[0]),art.tabby,art.tabbyNap,art.tabbyCurled,companionSideArt.tabby,companionSideArt.angel]){
  assert.ok(path.startsWith("/companion/"));assert.ok(existsSync(new URL("../sites-v23/public"+path,import.meta.url)))
 }
 for(const path of ["/companion/private.webp","/companion/../original.webp","https://example.invalid/image.webp","/companion/rider-ride-right-nocat.webp"])assert.equal(validRoomArtwork({...art,tabby:path}),false)
 assert.equal(catFrame("rourou","ride",0,true).frame,10)
})
test("outdoors, room, gallery and riding all consume one atlas and explicit poses",()=>{
 const avatar=src("companion-avatar.tsx"),street=src("Street.tsx"),gallery=src("companion-gallery.tsx"),layer=src("room-art-layer.tsx")
 assert.match(avatar,/scene==="outside"/)
 assert.match(avatar,/<CatVisual id="rourou"/)
 assert.match(avatar,/<AngelVisual/)
 assert.match(street,/scene="outside" action="ride"/)
 assert.match(street,/action=\{pose===5\?"interact":walking\?"walk":companion==="ruanruan"\?"walk":"idle"\}/)
 assert.doesNotMatch(gallery,/scene="outside"/)
 assert.match(layer,/<CatVisual id="rourou" action=\{tabbyAction\}/)
 assert.match(layer,/<AngelVisual action=\{angelAction\}/)
 assert.match(layer,/pet==="tabby"\?"interact":playing\?roomPlayAction\(step,0,active\)/)
})
test("chase maintains calibrated body-proportional boxes, bounds, distinct positions",()=>{
 for(let step=0;step<12;step++){
  const sizes=[{w:.20,h:.11},art.angelBox,art.visitorBox]
  const boxes=sizes.map((size,i)=>playBox(step,i,size))
  assert.equal(new Set(boxes.map(b=>b.x+":"+b.y)).size,3)
  for(let i=0;i<boxes.length;i++){
   const b=boxes[i];assert.equal(b.w,sizes[i].w);assert.equal(b.h,sizes[i].h)
   assert.ok(b.x>=0&&b.y>=0&&b.x+b.w<=1&&b.y+b.h<=1)
  }
 }
})

test("chasing uses all three real movements and flips when turning",()=>{
 const layer=src("room-art-layer.tsx"),motuan=src("motuan.tsx")
 for(let cat=0;cat<3;cat++){const directions=new Set(Array.from({length:8},(_,step)=>playFacing(step,cat)));assert.deepEqual(directions,new Set(["left","right"]))}
 assert.match(layer,/direction=\{moving&&!paw\?playFacing\(step,0\)/)
 assert.match(layer,/direction=\{moving&&!paw\?playFacing\(step,1\)/)
 assert.match(layer,/action=\{visitorAction\} direction=\{moving\?playFacing\(step,2\)/)
 assert.match(motuan,/runDirection==="left"\?2:1/)
})

test("every chase loop pauses for a paw-play beat before resuming",()=>{
 assert.deepEqual(Array.from({length:10},(_,s)=>playBeat(s)),["chase","chase","chase","chase","paw","chase","chase","chase","chase","paw"])
 assert.equal(playRouteStep(3),playRouteStep(4));assert.equal(playRouteStep(5),4)
 const layer=src("room-art-layer.tsx"),motuan=src("motuan.tsx")
 assert.match(layer,/pet==="angel"\?"interact":playing\?roomPlayAction\(step,1,active\)/)
 assert.match(motuan,/wavePosition\?\?runPosition/)
})
