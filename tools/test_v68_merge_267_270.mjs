import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {advanceCompanion} from "../sites-v23/app/walk-kernel.ts"
import {nextVehicleBlend,vehicleFrontScale} from "../sites-v23/app/vehicle-scale.mjs"

// Reference merge of #267 (companion walk-up) and #270 (vehicle scale).
// Both features share walk-scene-runtime.ts; the ticker must keep both.
const runtime=readFileSync(new URL("../sites-v23/app/walk-scene-runtime.ts",import.meta.url),"utf8")

test("merged modules still walk the companion and blend vehicle scale",()=>{
 const step=advanceCompanion({x:0,y:0},{x:200,y:0},"rear",16,()=>true)
 assert.equal(step.moving,true)
 assert.ok(step.point.x>0&&step.point.x<200)
 assert.equal(vehicleFrontScale(0),154/593)
 assert.equal(vehicleFrontScale(1),200/593)
 const mid=nextVehicleBlend(0,1,150)
 assert.ok(mid>0&&mid<1)
})

test("merged runtime keeps companion walk-up and vehicle scale blend",()=>{
 assert.match(runtime,/advanceCompanion/)
 assert.match(runtime,/from "\.\/vehicle-scale\.mjs"/)
 assert.match(runtime,/function follow\(dt=16,instant=false\)/)
 assert.match(runtime,/follow\(t\.deltaMS\)/)
 assert.match(runtime,/else follow\(t\.deltaMS\)/)
 assert.match(runtime,/follow\(0,true\)/)
 assert.match(runtime,/vehicle\.scale\.set\(vehicleFrontScale\(vehicleBlend\)\*scale\)/)
 assert.match(runtime,/vehicleBlend=animate\(\)\?nextVehicleBlend\(vehicleBlend,mode==="ride"\?1:0,t\.deltaMS\):\(mode==="ride"\?1:0\)/)
 assert.match(runtime,/setPace\(path\.length>0\|\|catMoving\)/)
 assert.match(runtime,/idleMs=path\.length\|\|catMoving\?0:idleMs\+dt/)
 assert.doesNotMatch(runtime,/<<<<<<<|>>>>>>>/)
 assert.doesNotMatch(runtime,/\(riding\?200:154\)\/593/)
})
