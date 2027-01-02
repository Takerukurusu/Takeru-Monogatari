import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync,existsSync} from "node:fs"
import {MEMORY_OUTFIT,MEMORY_ART,memoryFrame,memoryStyle,MEMORY_WALK,memoryWalkFrame} from "../sites-v23/app/outfit-nine.ts"
import {regularOutfitPose,regularFootGap,regularPassingUrl,regularPassingStyle,HELMET_WALK_PAIR,helmetWalkingStyle} from "../sites-v23/app/outfit-motion.ts"
const src=n=>readFileSync(new URL("../sites-v23/app/"+n,import.meta.url),"utf8")
test("existing automatic and riding choices are stable; ninth is distinct",()=>{
 assert.equal(MEMORY_OUTFIT,9)
 assert.match(src("World.tsx"),/export function outfit\(v:number,m:number\)\{return resolveOutfit\(v,m\)\}/)
 assert.match(src("World.tsx"),/RIDING_OUTFIT=4/)
 assert.match(src("World.tsx"),/onClick=\{\(\)=>set\(MEMORY_OUTFIT\)\}/)
 assert.match(src("World.tsx"),/onClick=\{\(\)=>set\(SEASONAL_OUTFIT\)\}/)
})
test("v13 three separate right-facing frames, no alternating opposite facing cells",()=>{
 for(const pose of ["closet","stride","crouch"]){
  const frame=memoryFrame(pose)
  assert.equal(frame.src,MEMORY_ART[pose])
  assert.equal(frame.flip,false)
  assert.ok(existsSync(new URL("../sites-v23/public"+frame.src.split("?")[0],import.meta.url)))
  assert.equal(memoryStyle(pose).backgroundSize,"100% 100%")
  assert.equal(memoryStyle(pose).backgroundImage,"url("+frame.src+")")
 }
 assert.equal(new Set(Object.values(MEMORY_ART)).size,3)
})
test("street keeps riding uniform and uses separate crouch with independent companion",()=>{
 const s=src("Street.tsx")
 assert.match(s,/const wear=ride\|\|loading\?RIDING_OUTFIT:suit/)
 assert.match(s,/wear===MEMORY_OUTFIT\?\(walking&&ready\[MEMORY_WALK\]\?memoryWalkFrame\(tick\):dress\(wear,memoryPose\)\)/)
 assert.match(s,/pose===5&&!ride&&!loading\?"crouch"/)
 assert.match(s,/const compositePet=legacy&&pose===5&&!ride&&!loading&&!roam&&\(suit!==MEMORY_OUTFIT\|\|memoryPetReady\)/);assert.match(s,/Object.values\(MEMORY_PET_PAIR\).every\(src=>ready\[src\]\)/)
})
test("ninth outfit grounds visible feet and uses the original return-leg mirror",()=>{
 const street=src("Street.tsx"),css=src("globals.css")+src("map-wall.css")
 assert.match(street,/" memoryPose memory-"\+memoryPose/)
 assert.match(css,/translate:0 var\(--memory-gap,2.3%\);animation:none/)
 assert.match(css,/\.memory-stride\{--memory-gap:3.4%\}/)
 assert.match(css,/\.memory-crouch\{--memory-gap:6.4%\}/)
 assert.match(css,/\.streetStage \.actors\.pose4 \.walker\{transform:scaleX\(-1\)\}/)
})

test("six actual walking frames wrap and keep static wardrobe and riding separate",()=>{
 assert.ok(existsSync(new URL("../sites-v23/public"+MEMORY_WALK.split("?")[0],import.meta.url)))
 assert.deepEqual(Array.from({length:7},(_,i)=>memoryWalkFrame(i).backgroundPosition),["0% 0%","20% 0%","40% 0%","60% 0%","80% 0%","100% 0%","0% 0%"])
 assert.equal(memoryWalkFrame(0).backgroundSize,"600% 100%")
 assert.match(src("Street.tsx"),/MEMORY_WALK\]/)
 assert.match(src("globals.css")+src("map-wall.css"),/\.memory-walk\{--memory-gap:3.3%\}/)
})

test("all eight legacy outfits use real stride/stand/crouch poses and measured shoe baseline",()=>{
 for(let i=0;i<8;i++)for(const pose of ["closet","stride","crouch"]){
  assert.ok(parseFloat(regularFootGap(i,pose))>0)
  assert.ok(parseFloat(regularFootGap(i,pose))<8)
 }
 assert.deepEqual(Array.from({length:4},(_,i)=>regularOutfitPose(true,false,i)),["stride","closet","stride","closet"])
 assert.equal(regularOutfitPose(false,true,0),"crouch")
 assert.equal(regularOutfitPose(true,true,0),"crouch")
 assert.equal(regularOutfitPose(false,false,0),"closet")
 assert.match(src("Street.tsx"),/wear!==7\|\|regularPose==="crouch"/)
 assert.match(src("Street.tsx"),/regularFootGap\(wear,regularPose,helmetPairReady\)/)
 assert.match(src("globals.css")+src("map-wall.css"),/\.streetStage \.groundedOutfit\{translate:0 var\(--ground-gap,0%\)\}/)
})


test("six reviewed intermediate poses appear only during walking; keep floral action atlas",()=>{
 for(const i of [0,1,2,3,5,6]){
  const url=regularPassingUrl(i)
  assert.ok(existsSync(new URL("../sites-v23/public"+url.split("?")[0],import.meta.url)))
  assert.deepEqual(Array.from({length:4},(_,t)=>regularOutfitPose(true,false,t,i)),["stride","pass","stride","pass"])
  assert.equal(regularOutfitPose(false,false,1,i),"closet")
  assert.equal(regularOutfitPose(true,true,1,i),"crouch")
  assert.equal(regularPassingStyle(i).backgroundSize,"100% 100%")
  assert.ok(parseFloat(regularFootGap(i,"pass"))>1&&parseFloat(regularFootGap(i,"pass"))<2)
 }
 for(const i of [7,8,9,-1]){assert.equal(regularPassingUrl(i),null);assert.equal(regularOutfitPose(true,false,1,i),"closet")}
 assert.match(src("Street.tsx"),/regularOutfitPose\(walking,legacy&&pose===5&&!ride&&!loading,tick,passingReady\?wear:-1\)/)
 assert.match(src("Street.tsx"),/ready\[regularPassingUrl\(wear\)\?\?""\]/)
 assert.match(src("Street.tsx"),/regularPose==="pass"\?regularPassingStyle\(wear\):dress\(wear,regularPose\)/)
})

test("helmet walk pair requires both successful decodes and keeps the original pose fallback",()=>{
 for(const [pose,url] of Object.entries(HELMET_WALK_PAIR)){
  assert.ok(existsSync(new URL("../sites-v23/public"+url.split("?")[0],import.meta.url)))
  assert.equal(helmetWalkingStyle(pose,false),null)
  assert.equal(helmetWalkingStyle(pose,true).backgroundImage,"url("+url+")")
  assert.equal(regularFootGap(4,pose,true),"1.58%")
 }
 assert.deepEqual(Array.from({length:4},(_,t)=>regularOutfitPose(true,false,t,4)),["stride","pass","stride","pass"])
 assert.equal(regularFootGap(4,"stride",false),"3.39%")
 assert.equal(helmetWalkingStyle("crouch",true),null)
 assert.equal(helmetWalkingStyle("closet",true),null)
 const street=src("Street.tsx")
 assert.match(street,/Object.values\(HELMET_WALK_PAIR\).every\(src=>ready\[src\]\)/);assert.match(street,/onReady:url=>\{Ready\(r=>\(\{\.\.\.r,\[url\]:true\}\)\)/)
 assert.match(street,/wear===RIDING_OUTFIT\?helmetPairReady:/)
 assert.match(street,/wear===RIDING_OUTFIT\?helmetWalkingStyle/)
})
