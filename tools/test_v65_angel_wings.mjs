import assert from "node:assert/strict"
import test from "node:test"
import {readFileSync} from "node:fs"
const read=n=>readFileSync(new URL("../sites-v23/app/"+n,import.meta.url),"utf8")
test("angel is one labelled companion, separate body and wing layers using same local image",()=>{
 const component=read("angel-visual.tsx"),avatar=read("companion-avatar.tsx"),room=read("room-art-layer.tsx")
 assert.match(component,/role="img" aria-label=\{alt\}/)
 for(const layer of ["angelBody","angelWingLeft","angelWingRight"])assert.match(component,new RegExp('src=\\{src\\} className="'+layer+'" alt=""'))
 assert.match(component,/motion&&<>/)
 assert.match(avatar,/id==="ruanruan"\)return <AngelVisual/)
 assert.match(room,/angelVisible&&<AngelVisual/)
})
test("only wings flap with independent keyframes, static body and reduced motion",()=>{
 const css=read("globals.css")
 assert.match(css,/\.angelWingMotion \.angelWingLeft\{animation:angelLeftWing \.32s ease-in-out infinite alternate/)
 assert.match(css,/\.angelWingMotion \.angelWingRight\{animation:angelRightWing \.32s ease-in-out infinite alternate/)
 assert.doesNotMatch(css,/\.angelBody\{[^}]*animation:/)
 assert.match(css,/prefers-reduced-motion:reduce\)\{\.angelWingMotion \.angelBody\{clip-path:none!important/)
 assert.match(css,/\.angelWingRight\{display:none!important;animation:none!important/)
 assert.match(css,/data-companion="ruanruan"\]\{height:40%/)
})
