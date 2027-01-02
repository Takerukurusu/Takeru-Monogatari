import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync,existsSync} from "node:fs"
import {roomPlayCount,roomPlayAction,playBox,roomMood,roomCalendar,calendarPixelDigits,validRoomArtwork} from "../sites-v23/app/room-art-logic.ts"
import {reviewedRoomArtwork as art} from "../sites-v23/app/room-art-config.ts"
const view=(path)=>readFileSync(new URL("../sites-v23/app/"+path,import.meta.url),"utf8")
test("day seated, midday nap, at night curled sleeping",()=>{
 assert.deepEqual([0,5,6,11,12,13,14,17,18,23].map(roomMood),["night","night","day","day","nap","nap","day","day","night","night"])
})
test("calendar uses valid incoming local day, handles month/year boundaries",()=>{
 assert.deepEqual(roomCalendar("2026-12-24"),{year:"2026",month:"12",day:"24"})
 assert.deepEqual(roomCalendar("2027-01-01"),{year:"2027",month:"01",day:"01"})
 for(const d of ["","2026-02-30","2026-13-01","2026-1-1","2026-12-24<script>"])assert.equal(roomCalendar(d),null)
})
test("reviewed art is complete, bounded, no arbitrary remote or private URLs",()=>{
 assert.equal(validRoomArtwork(art),true)
 for(const v of [art.day,art.night,art.tabby,art.tabbyNap,art.tabbyCurled,art.angel,art.memorial])assert.ok(existsSync(new URL("../sites-v23/public"+v,import.meta.url)),v)
 assert.equal(validRoomArtwork({...art,day:"https://example.com/p.webp"}),false)
 assert.equal(validRoomArtwork({...art,day:"/home/../personal.webp"}),false)
 assert.equal(validRoomArtwork({...art,calendarBox:{...art.calendarBox,x:1}}),false)
 assert.equal(validRoomArtwork({...art,aspect:Infinity}),false)
})
test("private entry, explicit user interactions, no task/save or reward mutation",()=>{
 const page=view("page.tsx"),room=view("home-room.tsx"),layer=view("room-art-layer.tsx")
 assert.match(page,/!entry\.publicFixture&&<HomeRoomEntry ja=\{ja\} hour=\{hour\} today=\{today\}/)
 assert.match(room,/\[corner,Corner\]=useState\(false\)/)
 assert.match(room,/toggleMemorial=\{toggleMemorial\}/)
 assert.match(layer,/angelVisible&&<AngelVisual/)
 assert.match(layer,/angelVisible&&<AngelVisual[^>]+motion=\{motion\}[^>]+angelManifestation[^>]+opacity:1/)
 assert.match(layer,/minWidth:44,minHeight:44/)
 assert.match(layer,/date&&<svg role="img" aria-label=\{\(ja\?"カレンダー ":"挂历 "\)\+today\}/)
 assert.match(room,/corner&&<section id="room-memorial">/)
 for(const source of [room,layer])assert.doesNotMatch(source,/fetch\(|localStorage|sessionStorage|\.put\(|\bsave\(/)
})

test("play uses only visible companions and foreground chase boxes are bounded",()=>{
 for(const a of [true,false])for(const b of [true,false])for(const c of [true,false])assert.equal(roomPlayCount(a,b,c),Number(a)+Number(b)+Number(c))
 for(let t=0;t<20;t++){const boxes=[0,1,2].map(i=>playBox(t,i));assert.equal(new Set(boxes.map(b=>b.x+":"+b.y)).size,3);for(const b of boxes){assert.ok(b.x>=0&&b.y>=0&&b.x+b.w<=1&&b.y+b.h<=1)}}
 const r=view("home-room.tsx"),layer=view("room-art-layer.tsx")
 assert.match(r,/clearInterval/);assert.match(r,/clearTimeout/);assert.match(r,/prefers-reduced-motion/);assert.match(r,/if\(!document.hidden&&!reduced.matches\)/);assert.match(layer,/prefers-reduced-motion:reduce/)
 assert.match(r,/visibleCount>=2/);assert.match(layer,/petCat\(cat\)/);assert.match(layer,/tabbyHome&&hit\(tabbyBox/);assert.match(layer,/angelVisible&&hit\(angelBox/);assert.match(layer,/visitor&&hit\(visitorBox/)
})

test("wall calendar prints dynamic date on the existing paper in room-art perspective",()=>{
 const layer=readFileSync(new URL("../sites-v23/app/room-art-layer.tsx",import.meta.url),"utf8")
 assert.match(layer,/svg role="img" aria-label=\{\(ja\?"カレンダー ":"挂历 "\)\+today\} viewBox="0 0 1152 2048"/)
 assert.match(layer,/matrix\(1 -.55 0 1 820 504\)/)
 assert.match(layer,/calendarPixelDigits\(date.month,26,3,4\)/)
 assert.match(layer,/calendarPixelDigits\(date.day,34,33,8\)/)
 assert.match(layer,/new Date\(today\+"T00:00:00Z"\).getUTCDay\(\)/)
 assert.match(layer,/onClick=\{onCalendar\}/)
})

test("calendar numbers are pixel paths for all valid days and months",()=>{
 for(let n=1;n<=31;n++){const digits=String(n).padStart(2,"0");const path=calendarPixelDigits(digits,34,33,8);assert.match(path,/^M/);assert.ok(path.endsWith("z"));assert.ok(!path.includes("NaN"))}
 assert.notEqual(calendarPixelDigits("24",34,33,8),calendarPixelDigits("25",34,33,8));assert.equal(calendarPixelDigits("xx",34,33,8),"");assert.equal(calendarPixelDigits("12",34,33,0),"");
})

test("paw beats rotate among the at-home cats without animating the absent cat",()=>{
 for(const active of [[0,1,2],[0,1],[0,2],[1,2]]){
  for(let loop=0;loop<6;loop++){
   const paw=loop*5+4
   assert.equal(active.filter(i=>roomPlayAction(paw,i,active)==="interact").length,1)
   assert.equal(roomPlayAction(paw,active[loop%active.length],active),"interact")
   for(const i of [0,1,2].filter(i=>!active.includes(i)))assert.equal(roomPlayAction(paw,i,active),"idle")
  }
  for(const i of active)assert.equal(roomPlayAction(1,i,active),"walk")
 }
 assert.match(view("home-room.tsx"),/11600/)
})

test("chase timer subscribes to changing motion and visibility, with separate expiry",()=>{
 const room=view("home-room.tsx")
 assert.match(room,/reduced\.addEventListener\("change",sync\)/)
 assert.match(room,/reduced\.removeEventListener\("change",sync\)/)
 assert.match(room,/document\.addEventListener\("visibilitychange",sync\)/)
 assert.match(room,/document\.removeEventListener\("visibilitychange",sync\)/)
 assert.match(room,/if\(document.hidden\|\|reduced.matches\)\{pause\(\);return\}/)
 assert.match(room,/if\(id===null\)id=window.setInterval/)
 assert.match(room,/clearTimeout\(end\);document.removeEventListener\("visibilitychange",checkDeadline.*?\n \},\[playing,canChase\]\)/s)
})
