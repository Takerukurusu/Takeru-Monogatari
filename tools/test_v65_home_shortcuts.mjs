import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
const file=n=>readFileSync(new URL("../sites-v23/app/"+n,import.meta.url),"utf8")
test("home links close modal and reuse calendar and existing music player without starting playback",()=>{
 const home=file("home-room.tsx"),page=file("page.tsx"),music=file("music-player.tsx")
 assert.match(home,/onClose\(\);quick\.calendar\(\)/)
 assert.match(home,/onClose\(\);quick\.music\(\)/)
 assert.match(page,/calendar:\(\)=>\{go\(1\);More\(true\)\}/)
 assert.match(page,/music:\(\)=>dispatchEvent\(new Event\("mou:open-music"\)\)/)
 assert.match(music,/const openFromRoom=\(\)=>setOpen\(true\)/)
 assert.match(music,/removeEventListener\("mou:open-music",openFromRoom\)/)
})
test("rest uses low-energy real record summary and closes room before task editor opens",()=>{
 const home=file("home-room.tsx"),page=file("page.tsx"),layer=file("room-art-layer.tsx")
 assert.match(home,/rest&&<div id="room-rest">\{quick\.evening\(onClose\)\}<\/div>/)
 assert.match(page,/evening:close=><EveningSummaryPanel log=\{log\} baseline=\{baseline\} tasks=\{live\} all=\{all\} today=\{today\} capacity="low".*?open=\{t=>\{close\(\);open\(t\)\}\}/)
 assert.match(layer,/onClick=\{onCalendar\}/)
 assert.match(layer,/onClick=\{onMusic\}/)
 assert.match(layer,/onClick=\{onRest\}/)
 assert.match(layer,/zIndex:3/)
})
