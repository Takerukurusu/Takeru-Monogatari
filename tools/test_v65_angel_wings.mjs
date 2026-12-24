import assert from "node:assert/strict"
import test from "node:test"
import {readFileSync} from "node:fs"
const read=n=>readFileSync(new URL("../sites-v23/app/"+n,import.meta.url),"utf8")
test("angel fallback is one labelled intact companion; flattened art is never sliced",()=>{
 const component=read("angel-visual.tsx"),avatar=read("companion-avatar.tsx"),room=read("room-art-layer.tsx")
 assert.match(component,/role="img" aria-label=\{alt\}/)
 assert.equal((component.match(/<img /g)||[]).length,1)
 assert.match(component,/src=\{src\} className="angelBody"/)
 assert.doesNotMatch(component,/angelWingLeft|angelWingRight/)
 assert.match(avatar,/id==="ruanruan"\)return <AngelVisual/)
 assert.match(room,/angelVisible&&<AngelVisual/)
})
test("old clipping and partial-flap layers are removed, independently sized artwork retains full tap target",()=>{
 const css=read("globals.css")
 assert.doesNotMatch(css,/angelWingMotion|angelLeftWing|angelRightWing/)
 assert.match(css,/\.angelVisual img\{[^}]*object-fit:contain/)
 assert.match(css,/data-companion="ruanruan"\] \.companionAvatar\{[^}]*width:min\(100%,8.5cqw\)/)
 assert.match(css,/data-companion="rourou"\] \.companionAvatar\{[^}]*width:min\(100%,10cqw\)/)
 assert.match(css,/\.actors button\{[^}]*min-width:44px;min-height:44px/)
})
