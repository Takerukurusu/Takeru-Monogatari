import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
const view=(path)=>readFileSync(new URL("../sites-v23/app/"+path,import.meta.url),"utf8")

test("room is an independent scene: opening it unmounts the outdoor layer",()=>{
 const page=view("page.tsx"),room=view("home-room.tsx")
 // Page owns the open state so it can swap scenes instead of overlaying a dialog.
 assert.match(page,/const \[roomOpen,RoomOpen\]=useState\(false\)/)
 assert.match(page,/<HomeRoomEntry ja=\{ja\} hour=\{hour\} today=\{today\} weather=\{skyFx\} motion=\{motion\} labels=\{roomLabels\} shown=\{roomOpen\} onShownChange=\{RoomOpen\} quick=\{\{/)
 // The room branch returns before NaritaHub / WorldScene, so no outdoor
 // actor, vehicle, garage key or ambience stays mounted while indoors.
 const roomBranch=page.indexOf("if(roomOpen&&room)return")
 assert.ok(roomBranch>0,"room scene branch exists")
 assert.ok(roomBranch<page.indexOf("return <NaritaHub"),"room branch precedes hub")
 assert.ok(roomBranch<page.indexOf("<WorldScene"),"room branch precedes outdoor scene")
 const branch=page.slice(roomBranch,page.indexOf("\n",roomBranch))
 assert.doesNotMatch(branch,/WorldScene|NaritaHub|Ambience|Sprites|garageKey/)
 // Entry is controlled by the page and hides its own button while open,
 // so the room scene does not show a second "back to room" entry.
 assert.match(room,/shown\?:boolean;onShownChange\?:\(shown:boolean\)=>void/)
 assert.match(room,/const \[ownShown,OwnShow\]=useState\(false\),shown=shownProp\?\?ownShown/)
 assert.match(room,/const Show=\(next:boolean\)=>\{OwnShow\(next\);onShownChange\?\.\(next\)\}/)
 assert.match(room,/\{!shown&&<button ref=\{entryRef\} type="button" className="roomEntry"/)
})

test("existing room interactions and root music player survive the scene swap",()=>{
 const page=view("page.tsx"),room=view("home-room.tsx")
 // Quick links still close the room first, then navigate / open music.
 assert.match(room,/const calendar=quick\?\(\)=>\{onClose\(\);quick\.calendar\(\)\}:undefined/)
 assert.match(room,/const music=quick\?\(\)=>\{onClose\(\);quick\.music\(\)\}:undefined/)
 assert.match(page,/calendar:\(\)=>\{go\(1\);More\(true\)\},music:\(\)=>dispatchEvent\(new Event\("mou:open-music"\)\)/)
 // MusicPlayer stays mounted at the root around home(), so entering or
 // leaving the room never interrupts playback (CD keeps priority).
 assert.match(page,/<MusicPlayer ja=\{ja\} sceneLocation=\{locationSlot\} sceneId=\{newId\}>/)
 assert.ok(page.indexOf("<MusicPlayer")<page.indexOf("!view?home()"),"music player wraps home")
 // Room stays private-only and never mutates task/save/reward state.
 assert.match(page,/const room=!entry\.publicFixture&&<HomeRoomEntry/)
 for(const source of [room])assert.doesNotMatch(source,/fetch\(|localStorage|sessionStorage|\.put\(|\bsave\(/)
})
