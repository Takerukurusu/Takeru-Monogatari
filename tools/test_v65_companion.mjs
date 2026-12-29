import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {COMPANIONS,DEFAULT_COMPANION,parseCompanion,changeCompanion,homeCompanions,outdoorCompanion,companionMotion} from "../sites-v23/app/companion-logic.ts"
test("one companion outside, exactly the other two home, exhaustive switch and return",()=>{
 let s=DEFAULT_COMPANION
 for(const first of COMPANIONS)for(const second of COMPANIONS){
  s=changeCompanion(s,{kind:"take",id:first})
  assert.equal(outdoorCompanion(s),first)
  assert.equal(homeCompanions(s).length,2)
  assert.ok(!homeCompanions(s).includes(first))
  s=changeCompanion(s,{kind:"take",id:second})
  assert.deepEqual([...homeCompanions(s),outdoorCompanion(s)].sort(),[...COMPANIONS].sort())
  s=changeCompanion(s,{kind:"return"})
  assert.equal(outdoorCompanion(s),null)
  assert.deepEqual(homeCompanions(s),COMPANIONS)
 }
})
test("only known IDs and boolean away accepted; malformed saved UI state recovered",()=>{
 for(const bad of [undefined,null,[],{}, {selected:"other",away:true},{selected:"motuan",away:"yes"}])assert.deepEqual(parseCompanion(bad),DEFAULT_COMPANION)
 assert.deepEqual(parseCompanion({selected:"ruanruan",away:false}),{selected:"ruanruan",away:false})
 assert.equal(changeCompanion(DEFAULT_COMPANION,{kind:"take",id:"other"}),DEFAULT_COMPANION)
})
test("angel flies both on foot and boarding, but same rider destination",()=>{
 assert.equal(companionMotion("ruanruan","walk"),"float")
 assert.equal(companionMotion("ruanruan","mount"),"fly-mount")
 assert.equal(companionMotion("rourou","walk"),"walk")
 assert.equal(companionMotion("motuan","mount"),"mount")
 assert.equal(companionMotion("ruanruan","ride"),"ride")
})
import {parseCompanionProfiles} from "../sites-v23/app/companion-profiles.ts"
test("owner presentation validates exactly three unique profiles and drops unknown fields",()=>{
 const fixture=COMPANIONS.map(id=>({id,name:["example","例"],identity:["fixture","例"],intro:["example","例"],traits:["fixture","例"],milestones:[["event","例"]],ignored:"not projected"}))
 const parsed=parseCompanionProfiles(fixture)
 assert.equal(parsed.length,3);assert.ok(parsed.every(p=>!Object.hasOwn(p,"ignored")))
 assert.equal(parseCompanionProfiles([fixture[0],fixture[0],fixture[2]]),null)
 assert.equal(parseCompanionProfiles(fixture.map((p,i)=>i===1?{...p,intro:["x"]}:p)),null)
})

test("only room picker can dispatch selection, no duplicated home and outdoor cats",()=>{
 const read=(p)=>readFileSync(new URL("../sites-v23/app/"+p,import.meta.url),"utf8")
 const room=read("home-room.tsx"),street=read("Street.tsx"),page=read("page.tsx"),gallery=read("companion-gallery.tsx"),layer=read("room-art-layer.tsx")
 assert.match(room,/伙伴跟随/);assert.match(room,/picker&&/);assert.match(room,/outside!=="rourou"/);assert.match(room,/outside!=="ruanruan"/);assert.match(room,/outside!=="motuan"/)
 assert.match(layer,/tabbyHome&&<CatVisual id="rourou"/);assert.match(room,/angelVisible=angelHome/);assert.doesNotMatch(room,/angelVisible=corner/);assert.match(room,/memorialOpen=\{corner\}/);assert.match(layer,/aria-expanded=\{memorialOpen\}/);assert.match(room,/visitorVisible=visitorHome/)
 assert.match(page,/<Sprites companionName=\{companionName\} companion=\{outside\}/);assert.match(page,/<GaragePanel companion=\{outside\}/);assert.match(page,/<MotuanAdvisor tasks=\{live\} companionName=\{companionName\} companion=\{companion.selected\}/)
 assert.match(street,/legacy&&<b style=\{withRetry\(\{\},boardUrl\)\}/);assert.match(street,/boardUrl=artUrl\(space%2\?"board-l":"board"\)/);assert.match(street,/const withRetry=.*retryUrl\(url,committed\[url\]\?\?0\)/);assert.doesNotMatch(street,/!legacy&&<b/);assert.match(street,/legacy&&pose===5/);assert.match(street,/companionMotion\(companion,ride===2/);assert.doesNotMatch(gallery,/dispatchCompanion/)
})

test("only digital companion has one periodically masked cat body, reduced motion supported",()=>{
 const read=(p)=>readFileSync(new URL("../sites-v23/app/"+p,import.meta.url),"utf8")
 const avatar=read("companion-avatar.tsx"),street=read("Street.tsx"),room=read("room-art-layer.tsx"),css=read("globals.css")
 assert.match(avatar,/id==="motuan"\)return <DigitalMotuan/);assert.match(street,/legacy\?\(<DigitalMotuan/);assert.match(room,/<CompanionAvatar id="motuan"/);assert.match(css,/motuanCodeBody 18s/);assert.match(css,/mask-image:var\(--motuan-art,url\(\/motuan\.webp\?v=23\)\)/);assert.match(css,/prefers-reduced-motion:reduce[^}]+digitalNormal/)
})

test("angel manifests once over three seconds, then stays opaque inside and outside",()=>{
 const read=(p)=>readFileSync(new URL("../sites-v23/app/"+p,import.meta.url),"utf8")
 const css=read("globals.css"),layer=read("room-art-layer.tsx"),avatar=read("companion-avatar.tsx")
 assert.match(layer,/angelVisible&&<AngelVisual[^>]+motion=\{motion\}[^>]+angelManifestation[^>]+opacity:1/)
 assert.match(css,/angelManifest 3s ease-out both/);assert.match(css,/100%\{opacity:1\}/);assert.match(css,/prefers-reduced-motion:reduce[^}]+angelManifestation/)
 assert.match(avatar,/opacity:1/);assert.doesNotMatch(avatar,/ruanruan"\?\.85/)
 assert.match(css,/\.roomVisitor>\.digitalAvatar/);assert.match(css,/\.actors \.motuan\{height:49%/);assert.match(css,/data-companion="rourou"\]\{width:max\(44px,14cqw\)/);assert.match(css,/data-companion="ruanruan"\]\{width:max\(44px,15cqw\)/)
})

test("gallery caption renders once per companion: memorial corner owns ruanruan caption",()=>{
 const gallery=readFileSync(new URL("../sites-v23/app/companion-gallery.tsx",import.meta.url),"utf8")
 // Profile area must not repeat the caption that the memorial corner shows for ruanruan.
 assert.doesNotMatch(gallery,/\{p\.caption&&<p>\{p\.caption\[j\]\}<\/p>\}/)
 assert.match(gallery,/\{id!=="ruanruan"&&p\.caption&&<p>\{p\.caption\[j\]\}<\/p>\}/)
 // Memorial corner keeps the ruanruan caption next to the memorial image.
 assert.match(gallery,/data-memorial-detail="true"[\s\S]*?\{p\?\.caption&&<p>\{p\.caption\[j\]\}<\/p>\}/)
 // Exactly two caption render sites: non-ruanruan profile, ruanruan memorial corner.
 assert.equal(gallery.match(/p\??\.caption\[j\]/g)?.length,2)
})
