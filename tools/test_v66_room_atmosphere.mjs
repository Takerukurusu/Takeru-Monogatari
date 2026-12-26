import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {roomAtmosphere} from "../sites-v23/app/room-atmosphere-logic.ts"
const src=name=>readFileSync(new URL("../sites-v23/app/"+name,import.meta.url),"utf8")
test("light ramps bound and preserve night art",()=>{
 const dawn=[6,7,8,9,10].map(h=>roomAtmosphere(h,0).cool)
 assert.ok(dawn.every((v,i)=>i===0||v<=dawn[i-1]))
 assert.equal(dawn[0],.28);assert.equal(dawn.at(-1),0)
 const dusk=[14,15,16,17].map(h=>roomAtmosphere(h,0).warm)
 assert.ok(dusk.every((v,i)=>i===0||v>=dusk[i-1]))
 for(const h of [0,5,18,24,NaN,Infinity,-1]){const a=roomAtmosphere(h,2);assert.equal(a.cool,0);assert.equal(a.warm,0)}
})
test("only existing rainy/cloudy effect changes room glass",()=>{
 for(const n of [0,1,3,4,5,7,NaN,-1]){let a=roomAtmosphere(8,n);assert.equal(a.rain,false);assert.equal(a.tint,0)}
 assert.equal(roomAtmosphere(8,2).rain,true);assert.equal(roomAtmosphere(8,6).rain,false)
 assert.ok(roomAtmosphere(8,2).cool<roomAtmosphere(8,0).cool)
 assert.ok(roomAtmosphere(22,2).tint<roomAtmosphere(8,2).tint)
})
test("existing skyFx flows into reviewed room only; no new network writes",()=>{
 assert.match(src("page.tsx"),/<HomeRoomEntry ja=\{ja\} hour=\{hour\} today=\{today\} weather=\{skyFx\}/)
 assert.match(src("home-room.tsx"),/<RoomArtLayer [^>]+weather=\{weather\}/)
 const a=src("room-art-layer.tsx"),b=src("room-window-atmosphere.tsx")
 assert.match(a,/background==="\/home\/home-room-day\.webp"\|\|background==="\/home\/home-room-night\.webp"/)
 assert.match(a,/<RoomWindowAtmosphere hour=\{hour\} weather=\{weather\} motion=\{motion\}/)
 assert.match(b,/pointerEvents:"none"/);assert.match(b,/aria-hidden="true"/);assert.match(b,/clipPath id=\{clip\}/)
 assert.match(b,/document\.hidden/);assert.match(b,/removeEventListener\("visibilitychange"/)
 assert.match(b,/prefers-reduced-motion:reduce/);assert.match(b,/data-motion="true"/);assert.match(b,/animation-play-state:paused/)
 assert.doesNotMatch(b,/fetch\(|localStorage|sessionStorage|setInterval|\bsave\(/)
})
