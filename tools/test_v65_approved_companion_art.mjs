import assert from "node:assert/strict"
import test from "node:test"
import {existsSync,readFileSync} from "node:fs"
import {companionSideArt,reviewedRoomArtwork as art} from "../sites-v23/app/room-art-config.ts"
import {playBox,validRoomArtwork} from "../sites-v23/app/room-art-logic.ts"
const src=n=>readFileSync(new URL("../sites-v23/app/"+n,import.meta.url),"utf8")
test("all five reviewed derivative assets are the one active art set; no arbitrary paths",()=>{
 assert.equal(validRoomArtwork(art),true)
 for(const path of [art.tabby,art.tabbyNap,art.tabbyCurled,companionSideArt.tabby,companionSideArt.angel]){assert.ok(path.startsWith("/companion/"));assert.ok(existsSync(new URL("../sites-v23/public"+path,import.meta.url)))}
 for(const path of ["/companion/private.webp","/companion/../original.webp","https://example.invalid/image.webp","/companion/rider-ride-right-nocat.webp"])assert.equal(validRoomArtwork({...art,tabby:path}),false)
})
test("outdoors use right-facing side art and intact angel fallback; home and gallery retain front pose",()=>{
 const avatar=src("companion-avatar.tsx"),street=src("Street.tsx"),gallery=src("companion-gallery.tsx"),layer=src("room-art-layer.tsx")
 assert.match(avatar,/scene==="outside"/)
 assert.match(avatar,/outside\?companionSideArt\.angel:reviewedRoomArtwork\.angel/)
 assert.match(avatar,/outside\?companionSideArt\.tabby:reviewedRoomArtwork\.tabby/)
 assert.match(avatar,/side=\{outside\}/)
 assert.match(street,/scene="outside"/)
 assert.doesNotMatch(gallery,/scene="outside"/)
 assert.match(layer,/playing&&motion\?companionSideArt\.tabby:awake\?art\.tabby/)
})
test("chase maintains calibrated body-proportional boxes, bounds, distinct positions",()=>{
 for(let step=0;step<12;step++){
  const sizes=[{w:.16,h:.072},art.angelBox,art.visitorBox]
  const boxes=sizes.map((size,i)=>playBox(step,i,size))
  assert.equal(new Set(boxes.map(b=>b.x+":"+b.y)).size,3)
  for(let i=0;i<boxes.length;i++){const b=boxes[i];assert.equal(b.w,sizes[i].w);assert.equal(b.h,sizes[i].h);assert.ok(b.x>=0&&b.y>=0&&b.x+b.w<=1&&b.y+b.h<=1)}
 }
})
