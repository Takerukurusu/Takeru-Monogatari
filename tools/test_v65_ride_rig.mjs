import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {companionRideRig,rigIsReady} from "../sites-v23/app/companion-ride-art.ts"
test("one cat-free shared rig per side, legacy Motuan untouched",()=>{
 for(const side of ["left","right"]){
  assert.equal(companionRideRig("motuan",side),null)
  const none=companionRideRig(null,side)
  assert.equal(none.passenger,null);assert.equal(none.passengerPose,null)
  for(const id of ["rourou","ruanruan"]){
   const rig=companionRideRig(id,side)
   assert.equal(rig.src,none.src);assert.equal(rig.passenger,id)
   assert.equal(rig.flip,side==="left")
   assert.equal(rig.passengerPose,id==="ruanruan"?"fly":"basket")
   assert.ok(rig.src.endsWith(side+"-nocat.webp"))
  }
 }
})
test("a failed or stale decode never activates the alternate full rig",()=>{
 const left=companionRideRig("ruanruan","left").src
 const right=companionRideRig("ruanruan","right").src
 assert.equal(rigIsReady(left,left),true)
 for(const [e,d] of [[left,right],[left,null],[null,left],[null,null]])assert.equal(rigIsReady(e,d),false)
})
test("full rig and default fallback exclusive, wing stays independently animated, no old baked cat",()=>{
 const street=readFileSync(new URL("../sites-v23/app/Street.tsx",import.meta.url),"utf8")
 const css=readFileSync(new URL("../sites-v23/app/globals.css",import.meta.url),"utf8")
 assert.match(street,/rigReady&&rideRig\?<i className="alternateRideRig"/)
 assert.match(street,/scene="outside" action="ride"/)
 assert.match(street,/<\/i>:<><i className="alternateRider" style=\{withRetry\(\{\},artUrl\("rider"\)\)\}/);assert.match(street,/const withRetry=.*retryUrl\(url,committed\[url\]\?\?0\)/)
 assert.match(street,/Promise.race\(\[optional,optionalLimit\]\)/)
 assert.match(street,/DecodedRig\(null\)/)
 assert.match(css,/fullRideRig:is\(\.trip2,\.trip3\) \.scooter>span/)
 assert.match(css,/\.rideRigBike\.rideRigFlip\{transform:scaleX\(-1\)\}/)
 assert.match(css,/\.rigPassenger\.fly-mount\{animation:companionFlyMount/)
 assert.match(css,/prefers-reduced-motion:reduce\)\{\.rigPassenger,\.alternateRideRig\{animation:none!important/)
})

test("decoded full rig does not expose animated duplicate supports; legacy fold is retained",()=>{
 const css=readFileSync(new URL("../sites-v23/app/globals.css",import.meta.url),"utf8")
 assert.match(css,/\.streetStage\.fullRideRig:is\(\.trip2,\.trip3\) \.scooter>\.standArm,\s*\.streetStage\.fullRideRig:is\(\.trip2,\.trip3\) \.scooter>\.kickArm\{display:none\}/)
 assert.match(css,/\.trip2 \.standArm\{[^}]*animation:foldStand 1560ms linear both/)
 assert.match(css,/\.trip3 \.standArm\{display:none;visibility:hidden\}/)
 assert.match(css,/\.shopScene\.ignition>span\{animation:none\}/)
})
