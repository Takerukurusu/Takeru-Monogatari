import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {MEMORY_OUTFIT,MEMORY_ATLAS,memoryFrame,memoryStyle} from "../sites-v23/app/outfit-nine.ts"
const src=n=>readFileSync(new URL("../sites-v23/app/"+n,import.meta.url),"utf8")
test("existing automatic and riding choices are stable; ninth is distinct",()=>{
 assert.equal(MEMORY_OUTFIT,9)
 assert.match(src("World.tsx"),/return v===8\?m<3\|\|m===12\?5:m<6\?6:m<10\?7:1:v/)
 assert.match(src("World.tsx"),/RIDING_OUTFIT=4/)
 assert.match(src("World.tsx"),/onClick=\{\(\)=>set\(MEMORY_OUTFIT\)\}/)
 assert.match(src("World.tsx"),/onClick=\{\(\)=>set\(8\)\}/)
})
test("front and crouch fallback use the same front cell, two bounded walking cells",()=>{
 assert.deepEqual(memoryFrame(),{column:0,row:0,flip:false})
 assert.deepEqual(memoryFrame("crouch"),memoryFrame())
 assert.deepEqual(memoryFrame("stride",0),{column:2,row:1,flip:true})
 assert.deepEqual(memoryFrame("stride",1),{column:3,row:1,flip:true})
 for(const tick of [-200,NaN,Infinity,12345])assert.ok([2,3].includes(memoryFrame("stride",tick).column))
 assert.equal(memoryStyle().backgroundImage,"url("+MEMORY_ATLAS+")")
 assert.equal(memoryStyle("stride",1).backgroundPosition,"100% 100%")
 assert.equal(memoryStyle("stride").transform,"scaleX(-1)")
})
test("street keeps riding uniform and no false crouch or legacy cat picture",()=>{
 const s=src("Street.tsx")
 assert.match(s,/const wear=ride\|\|loading\?RIDING_OUTFIT:suit/)
 assert.match(s,/wear===MEMORY_OUTFIT\?dress\(wear,walking\?"stride":"closet",Math.floor\(tick\/2\)\)/)
 assert.match(s,/legacy&&pose===5&&suit!==MEMORY_OUTFIT/)
})

test("ninth outfit grounds the visible feet and retains existing return-leg mirror",()=>{
 const street=src("Street.tsx"),css=src("globals.css")
 assert.match(street,/walking\?" memoryPose memoryStride":" memoryPose"/)
 assert.match(css,/\.streetStage \.heroSprite\.memoryPose\{translate:0 6%;animation:none\}/)
 assert.match(css,/\.memoryPose\.memoryStride\{translate:0 3.6%\}/)
 assert.match(css,/\.streetStage \.actors\.pose4 \.walker\{transform:scaleX\(-1\)\}/)
})
