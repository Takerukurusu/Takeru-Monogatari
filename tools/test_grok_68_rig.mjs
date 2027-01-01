import {test} from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {
  DIRECTIONS, WALK_FRAMES, SLOTS,
  createBodyMaster, poseAt, composeFrame, renderRide,
  inspectFrame, inspectRide, applyDefect, TOLERANCE, measurePrototype, SHOE_LANDMARKS
} from "../labs/grok-68-rig/rig.mjs"

const runtime=readFileSync(new URL("../sites-v23/app/walk-scene-runtime.ts",import.meta.url),"utf8")
const rideArt=readFileSync(new URL("../sites-v23/app/companion-ride-art.ts",import.meta.url),"utf8")
const streetCss=readFileSync(new URL("../sites-v23/app/globals.css",import.meta.url),"utf8")
const walkSlots={top:"tunic",pants:"slacks",hat:"cap",shoes:"heel",hosiery:"tights"}

function walkAll(fn){
  for(const direction of DIRECTIONS){
    for(let frame=0;frame<WALK_FRAMES;frame++) fn(direction,frame)
  }
}

test("audit: production walk runtime draws one flattened hero sprite and mirrors left",()=>{
  assert.match(runtime,/sprite\.scale\.set\(f==="left"\?-k:k,k\)/)
  assert.match(runtime,/hero\.visible=mode!=="ride"/)
  assert.match(runtime,/heroArt=art\.heroes\[String\(opt\.suit\)\]/)
})

test("audit: companion ride art already has left and right sources, then flips left again",()=>{
  assert.match(rideArt,/left:"\/companion\/rider-ride-left-nocat\.webp"/)
  assert.match(rideArt,/right:"\/companion\/rider-ride-right-nocat\.webp"/)
  assert.match(rideArt,/flip:side==="left"/)
  assert.match(streetCss,/\.rideRigBike\.rideRigFlip\{transform:scaleX\(-1\)\}/)
})

test("tolerances are documented and not implied by hardcoded metric returns",()=>{
  const raw=JSON.parse(readFileSync(new URL("../labs/grok-68-rig/tolerances.json",import.meta.url),"utf8"))
  assert.equal(TOLERANCE.neckGapMaxPx,raw.neckGapMaxPx)
  assert.equal(TOLERANCE.shoulderOffsetMaxPx,raw.shoulderOffsetMaxPx)
  assert.equal(TOLERANCE.handBarMaxPx,raw.handBarMaxPx)
  assert.ok(raw.comment.includes("measured"))
})

test("body master exposes joint anchors for every direction and walk frame",()=>{
  const body=createBodyMaster()
  walkAll((direction,frame)=>{
    const pose=poseAt(body,direction,frame)
    for(const joint of ["neck","shoulderL","shoulderR","waist","hip","handL","handR","heelL","heelR","instepL","instepR","ankleL","ankleR"]){
      assert.equal(typeof pose.joints[joint].x,"number",direction+" "+frame+" "+joint)
      assert.equal(typeof pose.joints[joint].y,"number",direction+" "+frame+" "+joint)
    }
  })
})

test("issue 1: neck seam is measured on rendered pixels for every direction and frame",()=>{
  walkAll((direction,frame)=>{
    const composed=composeFrame({direction,frame,slots:{...walkSlots,hat:null,hosiery:"bare"}})
    const m=inspectFrame(composed)
    assert.ok(m.neckGapPx<=TOLERANCE.neckGapMaxPx,direction+" f"+frame+" gap "+m.neckGapPx)
    assert.ok(m.neckOverlapPx>=TOLERANCE.neckOverlapMinPx,direction+" f"+frame+" overlap "+m.neckOverlapPx)
  })
})

test("issue 1 negative: a 1 px neck gap fails the detector",()=>{
  const broken=applyDefect(composeFrame({direction:"front",frame:0,slots:{...walkSlots,hat:null}}),{neckGapPx:1})
  const m=inspectFrame(broken)
  assert.ok(m.neckGapPx>TOLERANCE.neckGapMaxPx,"expected neck gap, got "+m.neckGapPx)
})

test("issue 1 negative: shifting the head by 3 px fails neck continuity",()=>{
  const broken=applyDefect(composeFrame({direction:"right",frame:1,slots:{...walkSlots,hat:null}}),{shiftHeadY:-3})
  const m=inspectFrame(broken)
  assert.ok(m.neckGapPx>TOLERANCE.neckGapMaxPx||m.neckOverlapPx<TOLERANCE.neckOverlapMinPx)
})

test("issue 2: shoulder and waist offsets are measured from rendered part anchors",()=>{
  walkAll((direction,frame)=>{
    const m=inspectFrame(composeFrame({direction,frame,slots:walkSlots}))
    assert.ok(m.shoulderOffsetPx<=TOLERANCE.shoulderOffsetMaxPx,direction+" shoulder "+m.shoulderOffsetPx)
    assert.ok(m.waistOffsetPx<=TOLERANCE.waistOffsetMaxPx,direction+" waist "+m.waistOffsetPx)
    assert.ok(m.waistGapPx<=TOLERANCE.waistGapMaxPx,direction+" waist gap "+m.waistGapPx)
  })
})

test("issue 2 negative: shifting the top by 3 px fails shoulder and waist alignment",()=>{
  const broken=applyDefect(composeFrame({direction:"front",frame:0,slots:walkSlots}),{shiftTopY:3})
  const m=inspectFrame(broken)
  assert.ok(m.shoulderOffsetPx>TOLERANCE.shoulderOffsetMaxPx||m.waistOffsetPx>TOLERANCE.waistOffsetMaxPx||m.waistGapPx>TOLERANCE.waistGapMaxPx)
})

test("issue 3: duplicate-arm mass is counted from rendered pixels",()=>{
  const m=inspectFrame(composeFrame({direction:"front",frame:1,slots:{...walkSlots,hat:null}}))
  assert.ok(m.duplicateArmPx<=TOLERANCE.duplicateArmMaxPx)
  assert.equal(m.armComponentCount,2)
})

test("issue 3 negative: an extra arm fails duplicate-limb detection",()=>{
  const broken=applyDefect(composeFrame({direction:"front",frame:1,slots:{...walkSlots,hat:null}}),{duplicateArm:true})
  const m=inspectFrame(broken)
  assert.ok(m.duplicateArmPx>TOLERANCE.duplicateArmMaxPx||m.armComponentCount>2)
})

test("issue 4: pants waist and top hem are independent pixel edges",()=>{
  walkAll((direction,frame)=>{
    const composed=composeFrame({direction,frame,slots:{...walkSlots,hat:null}})
    const m=inspectFrame(composed)
    assert.notEqual(m.topHemSource,"joint")
    assert.notEqual(m.pantsWaistSource,"joint")
    assert.ok(Math.abs(m.pantsWaistY-m.topHemY)<=TOLERANCE.waistOffsetMaxPx+TOLERANCE.waistGapMaxPx,direction+" f"+frame)
  })
})

test("issue 4 negative: dropping pants by 3 px opens a waist gap",()=>{
  const broken=applyDefect(composeFrame({direction:"rear",frame:2,slots:{...walkSlots,hat:null}}),{shiftPantsY:3})
  const m=inspectFrame(broken)
  assert.ok(m.waistGapPx>TOLERANCE.waistGapMaxPx,"expected waist gap, got "+m.waistGapPx)
})

test("issue 5: hat overlap and white fringe are counted on the composite",()=>{
  const m=inspectFrame(composeFrame({direction:"front",frame:0,slots:walkSlots}))
  assert.ok(m.hatOverlapPx>=TOLERANCE.hatOverlapMinPx)
  assert.ok(m.whiteFringePx<=TOLERANCE.whiteFringeMaxPx)
})

test("issue 5 negative: a white halo pixel fails the fringe detector",()=>{
  const broken=applyDefect(composeFrame({direction:"front",frame:0,slots:walkSlots}),{whiteFringe:true})
  const m=inspectFrame(broken)
  assert.ok(m.whiteFringePx>TOLERANCE.whiteFringeMaxPx)
})

test("issue 6: tights colour is sampled from rendered leg pixels",()=>{
  const keys=new Set()
  walkAll((direction,frame)=>{
    const m=inspectFrame(composeFrame({direction,frame,slots:{...walkSlots,pants:"skirt"}}))
    assert.equal(m.tightsSampleSource,"pixels")
    keys.add(m.tightsKey)
  })
  assert.equal(keys.size,1)
})

test("issue 6 negative: a recoloured tights patch fails palette unity",()=>{
  const broken=applyDefect(composeFrame({direction:"front",frame:0,slots:{...walkSlots,pants:"skirt"}}),{recolorTights:[90,40,40,255]})
  const m=inspectFrame(broken)
  assert.ok(m.tightsChannelDelta>TOLERANCE.tightsChannelMaxDelta)
})

test("issue 7: bare-leg and face skin are sampled from rendered pixels",()=>{
  const m=inspectFrame(composeFrame({direction:"front",frame:0,slots:{top:"tunic",pants:"shorts",hat:null,shoes:"heel",hosiery:"bare"}}))
  assert.equal(m.faceSkinSource,"pixels")
  assert.equal(m.legSkinSource,"pixels")
  assert.ok(m.skinChannelDelta<=TOLERANCE.skinChannelMaxDelta)
})

test("issue 7 negative: mismatched bare-leg paint fails skin unity",()=>{
  const broken=applyDefect(composeFrame({direction:"front",frame:0,slots:{top:"tunic",pants:"shorts",hat:null,shoes:"heel",hosiery:"bare"}}),{recolorLegs:[214,168,142,255]})
  const m=inspectFrame(broken)
  assert.ok(m.skinChannelDelta>TOLERANCE.skinChannelMaxDelta)
})

test("issue 8: shoe silhouettes are measured per direction from pixels",()=>{
  const front=inspectFrame(composeFrame({direction:"front",frame:0,slots:{...walkSlots,pants:"skirt"}}))
  const side=inspectFrame(composeFrame({direction:"right",frame:0,slots:{...walkSlots,pants:"skirt"}}))
  const rear=inspectFrame(composeFrame({direction:"rear",frame:0,slots:{...walkSlots,pants:"skirt"}}))
  assert.notEqual(front.shoeSignature,side.shoeSignature)
  assert.notEqual(side.shoeSignature,rear.shoeSignature)
  assert.notEqual(front.shoeSignature,rear.shoeSignature)
})

const RECORDED_SHOE_LANDMARKS={
  heel:{
    front:{L:{toe:{dx:-2,dy:2},heel:{dx:1,dy:0}},R:{toe:{dx:3,dy:2},heel:{dx:0,dy:0}}},
    rear:{L:{toe:{dx:-2,dy:0},heel:{dx:0,dy:3}},R:{toe:{dx:2,dy:0},heel:{dx:0,dy:3}}},
    left:{L:{toe:{dx:-6,dy:2},heel:{dx:1,dy:0}},R:{toe:{dx:-6,dy:2},heel:{dx:1,dy:0}}},
    right:{L:{toe:{dx:6,dy:2},heel:{dx:0,dy:0}},R:{toe:{dx:6,dy:2},heel:{dx:0,dy:0}}}
  },
  loafer:{
    front:{L:{toe:{dx:-2,dy:2},heel:{dx:1,dy:1}},R:{toe:{dx:3,dy:2},heel:{dx:0,dy:1}}},
    rear:{L:{toe:{dx:-2,dy:1},heel:{dx:0,dy:3}},R:{toe:{dx:2,dy:1},heel:{dx:0,dy:3}}},
    left:{L:{toe:{dx:-5,dy:2},heel:{dx:1,dy:1}},R:{toe:{dx:-5,dy:2},heel:{dx:1,dy:1}}},
    right:{L:{toe:{dx:5,dy:2},heel:{dx:0,dy:1}},R:{toe:{dx:5,dy:2},heel:{dx:0,dy:1}}}
  }
}

function shoeY(heel){return heel.y<90?heel.y:91}

function expectedLandmark(pose,direction,shoes,foot,kind){
  const rec=RECORDED_SHOE_LANDMARKS[shoes][direction][foot][kind]
  const joint=pose.joints[foot==="L"?"heelL":"heelR"]
  return {x:joint.x+rec.dx,y:shoeY(joint)+rec.dy}
}

function landmarkError(measured,expected){
  if(!measured||!expected)return 99
  return Math.max(Math.abs(measured.x-expected.x),Math.abs(measured.y-expected.y))
}

function assertDirectionLandmarks(direction,frame,shoes){
  const composed=composeFrame({direction,frame,slots:{...walkSlots,hat:null,hosiery:"bare",pants:"skirt",shoes}})
  const m=inspectFrame(composed)
  assert.equal(m.shoeLandmarkSource,"pixels",direction+" "+shoes+" f"+frame)
  for(const foot of ["L","R"]){
    for(const kind of ["toe","heel"]){
      const err=landmarkError(m.shoeLandmarks?.[foot]?.[kind],expectedLandmark(composed.pose,direction,shoes,foot,kind))
      assert.ok(err<=TOLERANCE.shoeLandmarkMaxPx,direction+" "+shoes+" f"+frame+" "+foot+" "+kind+" err "+err)
    }
  }
  return m
}

test("issue 8: recorded placeholder landmarks stay the prototype source of truth",()=>{
  assert.deepEqual(SHOE_LANDMARKS,RECORDED_SHOE_LANDMARKS)
})

test("issue 8: each direction matches its own recorded toe and heel landmarks",()=>{
  for(const shoes of ["heel","loafer"]){
    walkAll((direction,frame)=>assertDirectionLandmarks(direction,frame,shoes))
  }
})

test("issue 8: left and right side shoes point opposite ways from measured landmarks",()=>{
  for(const shoes of ["heel","loafer"]){
    for(let frame=0;frame<WALK_FRAMES;frame++){
      const left=assertDirectionLandmarks("left",frame,shoes)
      const right=assertDirectionLandmarks("right",frame,shoes)
      assert.ok(left.shoeLandmarks.L.toe.x<left.shoeLandmarks.L.heel.x,"left "+shoes+" f"+frame)
      assert.ok(right.shoeLandmarks.R.toe.x>right.shoeLandmarks.R.heel.x,"right "+shoes+" f"+frame)
    }
  }
})

test("issue 8 negative: a left frame drawn with right shoes fails its own landmarks",()=>{
  const broken=applyDefect(composeFrame({direction:"left",frame:0,slots:{...walkSlots,hat:null,hosiery:"bare",pants:"skirt"}}),{swapSideShoes:true})
  const m=inspectFrame(broken)
  assert.equal(m.shoeLandmarkSource,"pixels")
  const err=landmarkError(m.shoeLandmarks?.L?.toe,expectedLandmark(broken.pose,"left","heel","L","toe"))
  assert.ok(err>TOLERANCE.shoeLandmarkMaxPx,"expected swapped left shoes to miss left toe, got "+err)
})

test("issue 8 negative: a right frame drawn with left shoes fails its own landmarks",()=>{
  const broken=applyDefect(composeFrame({direction:"right",frame:0,slots:{...walkSlots,hat:null,hosiery:"bare",pants:"skirt"}}),{swapSideShoes:true})
  const m=inspectFrame(broken)
  assert.equal(m.shoeLandmarkSource,"pixels")
  const err=landmarkError(m.shoeLandmarks?.R?.toe,expectedLandmark(broken.pose,"right","heel","R","toe"))
  assert.ok(err>TOLERANCE.shoeLandmarkMaxPx,"expected swapped right shoes to miss right toe, got "+err)
})

test("issue 8 negative: one shared side placeholder fails left landmarks",()=>{
  const broken=applyDefect(composeFrame({direction:"left",frame:1,slots:{...walkSlots,hat:null,hosiery:"bare",pants:"skirt",shoes:"loafer"}}),{sharedSideShoes:true})
  const m=inspectFrame(broken)
  assert.equal(m.shoeLandmarkSource,"pixels")
  const err=landmarkError(m.shoeLandmarks?.L?.toe,expectedLandmark(broken.pose,"left","loafer","L","toe"))
  assert.ok(err>TOLERANCE.shoeLandmarkMaxPx,"expected shared placeholder to miss left loafer toe, got "+err)
})

test("issue 9: shoe-to-ground contact is measured for every walk frame",()=>{
  walkAll((direction,frame)=>{
    const m=inspectFrame(composeFrame({direction,frame,slots:{...walkSlots,hat:null,hosiery:"bare"}}))
    assert.ok(m.shoeGroundPx<=TOLERANCE.shoeGroundMaxPx,direction+" f"+frame+" shoe-ground "+m.shoeGroundPx)
    assert.ok(m.heelAttachPx<=TOLERANCE.shoeGroundMaxPx)
  })
})

test("issue 9 negative: lifting a shoe 3 px fails ground contact",()=>{
  const broken=applyDefect(composeFrame({direction:"left",frame:2,slots:{...walkSlots,hat:null}}),{liftShoesPx:3})
  const m=inspectFrame(broken)
  assert.ok(m.shoeGroundPx>TOLERANCE.shoeGroundMaxPx,"expected shoe lift, got "+m.shoeGroundPx)
})

test("issue 10: ride hands are measured against handlebar pixels",()=>{
  const ride=renderRide({direction:"right",frame:0,slots:walkSlots})
  const m=inspectRide(ride)
  assert.ok(m.handBarPx<=TOLERANCE.handBarMaxPx,"hand-bar "+m.handBarPx)
})

test("issue 10 negative: moving a hand 3 px off the grip fails",()=>{
  const ride=renderRide({direction:"right",frame:0,slots:walkSlots})
  const broken=applyDefect(ride,{shiftHandX:3})
  const m=inspectRide(broken)
  assert.ok(m.handBarPx>TOLERANCE.handBarMaxPx,"expected hand miss, got "+m.handBarPx)
})

test("issue 11: badge side is read from rendered badge pixels",()=>{
  for(const direction of ["left","right"]){
    const m=inspectFrame(composeFrame({direction,frame:0,slots:{...walkSlots,hat:null,hosiery:"bare"}}))
    assert.equal(m.badgeSampleSource,"pixels")
    assert.equal(m.badgeSide,"characterLeft",direction)
  }
})

test("issue 11 negative: a naive mirror moves the badge to the other chest",()=>{
  const mirrored=applyDefect(composeFrame({direction:"right",frame:0,slots:{...walkSlots,hat:null}}),{naiveMirror:true})
  const m=inspectFrame(mirrored)
  assert.equal(m.badgeSide,"characterRight")
})

test("rear walking frames have zero visible badge pixels for every top and frame",()=>{
  for(const top of ["tunic","jacket"]){
    for(let frame=0;frame<WALK_FRAMES;frame++){
      const m=inspectFrame(composeFrame({direction:"rear",frame,slots:{...walkSlots,top,hat:null,hosiery:"bare"}}))
      assert.equal(m.badgeSampleSource,"pixels")
      assert.equal(m.visibleBadgePx,0,top+" rear f"+frame+" badge px "+m.visibleBadgePx)
    }
  }
})

test("rear badge negative: one inserted red badge pixel fails the rear count",()=>{
  const broken=applyDefect(composeFrame({direction:"rear",frame:2,slots:{...walkSlots,hat:null,hosiery:"bare"}}),{insertRearBadge:true})
  const m=inspectFrame(broken)
  assert.ok(m.visibleBadgePx>TOLERANCE.rearBadgeMaxPx,"expected rear badge pixel, got "+m.visibleBadgePx)
})

test("slot list stays mix-and-match without baking every combination atlas",()=>{
  assert.deepEqual(SLOTS,["body","top","pants","hat","shoes","hosiery"])
  const a=composeFrame({direction:"front",frame:0,slots:{top:"tunic",pants:"slacks",hat:null,shoes:"loafer",hosiery:"bare"}})
  const b=composeFrame({direction:"front",frame:0,slots:{top:"jacket",pants:"skirt",hat:"cap",shoes:"heel",hosiery:"tights"}})
  assert.notEqual(inspectFrame(a).outfitKey,inspectFrame(b).outfitKey)
})

test("prototype measurement reports bytes, texture memory and frame time",()=>{
  const m=measurePrototype()
  assert.ok(m.sourceBytes>0)
  assert.ok(m.textureBytes>0)
  assert.ok(m.frameMs>=0)
  assert.equal(m.publicAssetBytesAdded,0)
})
