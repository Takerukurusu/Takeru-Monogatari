import {test} from "node:test"
import assert from "node:assert/strict"
import {existsSync, readFileSync, readdirSync} from "node:fs"
import {sceneryArtUrl,streetArtUrls} from "../sites-v23/app/street-visibility.ts"
import {MEMORY_OUTFIT,MEMORY_ART,MEMORY_WALK,MEMORY_PET_PAIR} from "../sites-v23/app/outfit-nine.ts"
import {regularPassingUrl,outfitEmoteUrl,HELMET_WALK_PAIR} from "../sites-v23/app/outfit-motion.ts"
import {independentCrouchUrl} from "../sites-v23/app/independent-crouch.ts"
import {sceneMapArt} from "../sites-v23/app/scene-map-art.ts"
import {SCENE_DESTINATIONS} from "../sites-v23/app/map-logic.ts"
const publicRoot=new URL("../sites-v23/public/",import.meta.url)
const appRoot=new URL("../sites-v23/app/",import.meta.url)
const removed=["narita.webp","sun.webp","touch.png","tunic.webp","outfit9/outfit9-v5-sheet.webp"]
function asset(url){
 const p=url.split("?")[0].replace(/^\//,"")
 assert.ok(!removed.includes(p), "retired path selected: "+p)
 assert.ok(existsSync(new URL(p,publicRoot)), "missing public asset: "+p)
}
test("retired art not in current literal app paths or PWA precache",()=>{
 for(const p of removed)assert.equal(existsSync(new URL(p,publicRoot)),false)
 for(const entry of readdirSync(appRoot,{recursive:true})){
  if(!/\.(ts|tsx|mts|js|jsx|mjs|css|json)$/.test(entry))continue
  const source=readFileSync(new URL(entry,appRoot),"utf8")
  for(const p of removed)assert.equal(source.includes("/"+p),false,entry+" still uses "+p)
 }
 const sw=readFileSync(new URL("mou-sw.js",publicRoot),"utf8")
 const list=sw.match(/files=\[([^\]]+)\]/)?.[1]
 assert.ok(list)
 for(const m of list.matchAll(/["'](\/[^"']+)["']/g))asset(m[1])
})
test("all outfit/scene/dynamic art and map selections resolve to retained files",()=>{
 for(const n of [0,1,2,3,4,5,6,7,9]){
  for(const m of [0,1,2,3,4,5,6,7,9])for(const legacy of [true,false])for(const space of [0,1]){
   for(const url of streetArtUrls({suit:m,wear:n,space,legacy,memoryOutfit:MEMORY_OUTFIT,memoryArt:MEMORY_ART}))asset(url)
  }
  for(const url of [regularPassingUrl(n),outfitEmoteUrl(n),independentCrouchUrl(n)])if(url)asset(url)
 }
 for(const url of [MEMORY_WALK,...Object.values(MEMORY_PET_PAIR),...Object.values(HELMET_WALK_PAIR)])asset(url)
 for(let i=0;i<6;i++)asset(sceneryArtUrl(i))
 for(const s of SCENE_DESTINATIONS)asset(s.image)
 asset(sceneMapArt.src)
})
test("Tiled lab and runtime compiler share one reviewed map source",()=>{
 const master=new URL("../sites-v23/scripts/map/narita.tmj",import.meta.url)
 assert.ok(existsSync(master))
 assert.equal(existsSync(new URL("../tools/tech-lab/narita.tmj",import.meta.url)),false)
 const text=readFileSync(new URL("../tools/tech-lab/check.cjs",import.meta.url),"utf8")
 assert.ok(text.includes("../../sites-v23/scripts/map/narita.tmj"))
})

test("dynamic footstep audio variants resolve to retained files",()=>{
 // walk-scene-runtime builds these names by concatenation
 // ("/walker-art/loafer-"+key+".mp3", "/walker-art/step-"+surface+"-v1.wav"),
 // so the literal asset-reference gate in tools/check.py cannot see them and
 // Surface is tile indoors, stone only
 // for the non-memory outfit at the park/main hall, asphalt otherwise; the
 // memory outfit therefore only reaches loafer asphalt/tile a/b (#257).
 const runtime=readFileSync(new URL("walk-scene-runtime.ts",appRoot),"utf8")
 assert.ok(runtime.includes('"/walker-art/loafer-"+key+".mp3"'))
 assert.ok(runtime.includes('"/walker-art/step-"+surface+"-v1.wav"'))
 for(const surface of ["asphalt","tile"])for(const phase of ["a","b"])
  asset("/walker-art/loafer-"+surface+"-"+phase+".mp3")
 for(const surface of ["asphalt","stone","tile"])
  asset("/walker-art/step-"+surface+"-v1.wav")
})
