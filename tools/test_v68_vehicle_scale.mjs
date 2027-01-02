import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {nextVehicleBlend,vehicleFrontScale,vehicleSideScale,VEHICLE_BLEND_MS} from "../sites-v23/app/vehicle-scale.mjs"

test("vehicle blend moves toward its target without overshoot",()=>{
 assert.ok(VEHICLE_BLEND_MS>0)
 assert.equal(nextVehicleBlend(0,1,0),0)
 const half=nextVehicleBlend(0,1,VEHICLE_BLEND_MS/2)
 assert.ok(half>0&&half<1)
 assert.equal(nextVehicleBlend(0,1,VEHICLE_BLEND_MS*10),1)
 assert.equal(nextVehicleBlend(1,0,VEHICLE_BLEND_MS*10),0)
 // Invalid timing never teleports or NaNs the vehicle.
 assert.equal(nextVehicleBlend(0.4,1,Number.NaN),0.4)
 assert.equal(nextVehicleBlend(0.4,1,-50),0.4)
 assert.ok(Math.abs(nextVehicleBlend(Number.NaN,1,16)-16/VEHICLE_BLEND_MS)<1e-12)
})

test("front/rear vehicle scale is continuous between parked and riding",()=>{
 assert.equal(vehicleFrontScale(0),154/593)
 assert.equal(vehicleFrontScale(1),200/593)
 let previous=vehicleFrontScale(0)
 for(let blend=0.1;blend<=1.0001;blend+=0.1){
  const scale=vehicleFrontScale(blend)
  assert.ok(scale>previous,"scale grows smoothly, never jumps back")
  previous=scale
 }
 assert.equal(vehicleFrontScale(-1),154/593)
 assert.equal(vehicleFrontScale(2),200/593)
 assert.equal(vehicleFrontScale(Number.NaN),154/593)
})

test("walk runtime blends the vehicle instead of swapping scale at mount",()=>{
 const runtime=readFileSync(new URL("../sites-v23/app/walk-scene-runtime.ts",import.meta.url),"utf8")
 assert.match(runtime,/from "\.\/vehicle-scale\.mjs"/)
 assert.match(runtime,/vehicle\.scale\.set\(vehicleFrontScale\(vehicleBlend\)\*scale\)/)
 assert.doesNotMatch(runtime,/\(riding\?200:154\)\/593/)
 // Reduced motion snaps to the final size instead of animating.
 assert.match(runtime,/vehicleBlend=animate\(\)\?nextVehicleBlend\(vehicleBlend,mode==="ride"\?1:0,t\.deltaMS\):\(mode==="ride"\?1:0\)/)
})

test("side vehicle scale blends parked width into riding width",()=>{
 // Side art body is 430 wide in its canvas; accepted displayed widths are
 // parked 154 (same as front/rear parked) and riding 185.
 assert.equal(vehicleSideScale(0),154/430)
 assert.equal(vehicleSideScale(1),185/430)
 let previous=vehicleSideScale(0)
 for(let blend=0.1;blend<=1.0001;blend+=0.1){
  const scale=vehicleSideScale(blend)
  assert.ok(scale>previous,"side scale grows smoothly, never jumps back")
  // One 16ms frame at mount must move far less than the old instant jump.
  assert.ok(vehicleSideScale(16/VEHICLE_BLEND_MS)-vehicleSideScale(0)<(185-154)/430/4)
  previous=scale
 }
 assert.equal(vehicleSideScale(-1),154/430)
 assert.equal(vehicleSideScale(2),185/430)
 assert.equal(vehicleSideScale(Number.NaN),154/430)
})

test("walk runtime blends the side vehicle instead of fixed 185/430",()=>{
 const runtime=readFileSync(new URL("../sites-v23/app/walk-scene-runtime.ts",import.meta.url),"utf8")
 assert.match(runtime,/vehicle\.scale\.set\(vehicleSideScale\(vehicleBlend\)\*scale\)/)
 assert.doesNotMatch(runtime,/185\/430/)
})
