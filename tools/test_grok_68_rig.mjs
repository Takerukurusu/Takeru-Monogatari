import {test} from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {
  DIRECTIONS, WALK_FRAMES, SLOTS,
  createBodyMaster, poseAt, composeFrame, mirrorPose,
  snapHandsToHandlebars, unifyPalette, SAMPLE, measurePrototype
} from "../labs/grok-68-rig/rig.mjs"

const runtime=readFileSync(new URL("../sites-v23/app/walk-scene-runtime.ts",import.meta.url),"utf8")
const rideArt=readFileSync(new URL("../sites-v23/app/companion-ride-art.ts",import.meta.url),"utf8")
const streetCss=readFileSync(new URL("../sites-v23/app/globals.css",import.meta.url),"utf8")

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

test("body master exposes joint anchors for every direction and walk frame",()=>{
  const body=createBodyMaster()
  for(const direction of DIRECTIONS){
    for(let frame=0;frame<WALK_FRAMES;frame++){
      const pose=poseAt(body,direction,frame)
      for(const joint of ["neck","shoulderL","shoulderR","waist","hip","handL","handR","heelL","heelR","instepL","instepR","ankleL","ankleR"]){
        assert.equal(typeof pose.joints[joint].x,"number",direction+" "+frame+" "+joint)
        assert.equal(typeof pose.joints[joint].y,"number",direction+" "+frame+" "+joint)
      }
    }
  }
})

test("issue 1: neck joint stays continuous across walk frames",()=>{
  const body=createBodyMaster()
  for(const direction of DIRECTIONS){
    for(let frame=0;frame<WALK_FRAMES;frame++){
      const composed=composeFrame({direction,frame,slots:{top:"tunic",pants:"slacks",hat:null,shoes:"heel",hosiery:"bare"}})
      assert.equal(composed.metrics.neckGapPx,0,direction+" f"+frame)
      assert.ok(composed.metrics.neckOverlapPx>=2,direction+" f"+frame)
    }
  }
})

test("issue 2: shoulder and waist garment anchors stay on body joints",()=>{
  for(const direction of DIRECTIONS){
    for(let frame=0;frame<WALK_FRAMES;frame++){
      const composed=composeFrame({direction,frame,slots:{top:"tunic",pants:"slacks",hat:"cap",shoes:"heel",hosiery:"tights"}})
      assert.ok(composed.metrics.shoulderErrorPx<=0.01)
      assert.ok(composed.metrics.waistErrorPx<=0.01)
    }
  }
})

test("issue 3: composed frame has one arm pair, not duplicated body+garment arms",()=>{
  const composed=composeFrame({direction:"front",frame:1,slots:{top:"tunic",pants:"slacks",hat:null,shoes:"heel",hosiery:"bare"}})
  assert.equal(composed.metrics.armLayerCount,1)
  assert.equal(composed.metrics.duplicateArmPixels,0)
})

test("issue 4: pants waist stays locked to top hem on every frame",()=>{
  for(const direction of DIRECTIONS){
    for(let frame=0;frame<WALK_FRAMES;frame++){
      const composed=composeFrame({direction,frame,slots:{top:"tunic",pants:"slacks",hat:null,shoes:"heel",hosiery:"tights"}})
      assert.ok(Math.abs(composed.metrics.pantsWaistY-composed.metrics.topHemY)<=1,direction+" f"+frame)
    }
  }
})

test("issue 5: hat brim overlaps the head and garments have no white fringe",()=>{
  const composed=composeFrame({direction:"front",frame:0,slots:{top:"tunic",pants:"slacks",hat:"cap",shoes:"heel",hosiery:"bare"}})
  assert.ok(composed.metrics.hatOverlapPx>=3)
  assert.equal(composed.metrics.whiteFringePx,0)
})

test("issue 6: tights use one canonical palette across directions and frames",()=>{
  const seen=new Set()
  for(const direction of DIRECTIONS){
    for(let frame=0;frame<WALK_FRAMES;frame++){
      const composed=composeFrame({direction,frame,slots:{top:"tunic",pants:"skirt",hat:null,shoes:"heel",hosiery:"tights"}})
      seen.add(composed.metrics.tightsKey)
    }
  }
  assert.equal(seen.size,1)
})

test("issue 7: bare-leg skin matches face skin after palette unification",()=>{
  const composed=composeFrame({direction:"front",frame:0,slots:{top:"tunic",pants:"shorts",hat:null,shoes:"heel",hosiery:"bare"}})
  assert.equal(composed.metrics.faceSkinKey,composed.metrics.legSkinKey)
  const remapped=unifyPalette(SAMPLE.mismatchedSkin)
  assert.deepEqual(remapped.face,remapped.leg)
})

test("issue 8: heel shapes stay distinct per direction instead of one mirrored blob",()=>{
  const front=composeFrame({direction:"front",frame:0,slots:{top:"tunic",pants:"skirt",hat:null,shoes:"heel",hosiery:"tights"}})
  const side=composeFrame({direction:"right",frame:0,slots:{top:"tunic",pants:"skirt",hat:null,shoes:"heel",hosiery:"tights"}})
  const rear=composeFrame({direction:"rear",frame:0,slots:{top:"tunic",pants:"skirt",hat:null,shoes:"heel",hosiery:"tights"}})
  assert.notEqual(front.metrics.shoeSignature,side.metrics.shoeSignature)
  assert.notEqual(side.metrics.shoeSignature,rear.metrics.shoeSignature)
  assert.notEqual(front.metrics.shoeSignature,rear.metrics.shoeSignature)
})

test("issue 9: heel, instep and arch stay attached to the foot through the walk cycle",()=>{
  for(const direction of DIRECTIONS){
    const first=composeFrame({direction,frame:0,slots:{top:"tunic",pants:"slacks",hat:null,shoes:"heel",hosiery:"bare"}})
    for(let frame=1;frame<WALK_FRAMES;frame++){
      const composed=composeFrame({direction,frame,slots:{top:"tunic",pants:"slacks",hat:null,shoes:"heel",hosiery:"bare"}})
      assert.equal(composed.metrics.heelSlipPx,0,direction+" f"+frame)
      assert.equal(composed.metrics.instepSlipPx,0,direction+" f"+frame)
      assert.equal(composed.metrics.archSlipPx,0,direction+" f"+frame)
    }
    assert.ok(first.metrics.heelSlipPx===0)
  }
})

test("issue 10: riding snaps both hands onto handlebar anchors",()=>{
  const pose=poseAt(createBodyMaster(),"right",0)
  const bars={left:{x:40,y:22},right:{x:52,y:22}}
  const ridden=snapHandsToHandlebars(pose,bars)
  assert.deepEqual(ridden.joints.handL,bars.left)
  assert.deepEqual(ridden.joints.handR,bars.right)
  assert.equal(ridden.metrics.handBarErrorPx,0)
})

test("issue 11: mirroring keeps asymmetric badge on the character left chest",()=>{
  const right=composeFrame({direction:"right",frame:0,slots:{top:"tunic",pants:"slacks",hat:"cap",shoes:"heel",hosiery:"bare"}})
  const left=composeFrame({direction:"left",frame:0,slots:{top:"tunic",pants:"slacks",hat:"cap",shoes:"heel",hosiery:"bare"}})
  assert.equal(right.metrics.badgeSide,"characterLeft")
  assert.equal(left.metrics.badgeSide,"characterLeft")
  const naive=mirrorPose(poseAt(createBodyMaster(),"right",0),{asymmetric:false})
  const flagged=mirrorPose(poseAt(createBodyMaster(),"right",0),{asymmetric:true,badgeSide:"characterLeft"})
  assert.equal(naive.badgeSide,"characterRight")
  assert.equal(flagged.badgeSide,"characterLeft")
})

test("slot list stays mix-and-match without baking every combination atlas",()=>{
  assert.deepEqual(SLOTS,["body","top","pants","hat","shoes","hosiery"])
  const a=composeFrame({direction:"front",frame:0,slots:{top:"tunic",pants:"slacks",hat:null,shoes:"loafer",hosiery:"bare"}})
  const b=composeFrame({direction:"front",frame:0,slots:{top:"jacket",pants:"skirt",hat:"cap",shoes:"heel",hosiery:"tights"}})
  assert.notEqual(a.metrics.outfitKey,b.metrics.outfitKey)
  assert.equal(a.metrics.atlasCombosUsed,0)
})

test("prototype measurement reports bytes, texture memory and frame time",()=>{
  const m=measurePrototype()
  assert.ok(m.sourceBytes>0)
  assert.ok(m.textureBytes>0)
  assert.ok(m.frameMs>=0)
  assert.equal(m.publicAssetBytesAdded,0)
})
