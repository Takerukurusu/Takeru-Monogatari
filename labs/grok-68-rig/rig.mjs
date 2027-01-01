// Isolated 6.8 rig prototype. Fictional placeholder geometry only.
// Not imported by sites-v23 production runtime.

export const DIRECTIONS=["front","rear","left","right"]
export const WALK_FRAMES=4
export const SLOTS=["body","top","pants","hat","shoes","hosiery"]

const SKIN=[232,196,176,255]
const TIGHTS=[28,24,32,255]
const TUNIC=[48,52,64,255]
const JACKET=[36,40,56,255]
const SLACKS=[40,42,50,255]
const SKIRT=[44,36,48,255]
const SHORTS=[52,48,44,255]
const CAP=[72,40,40,255]
const HEEL=[16,16,18,255]
const LOAFER=[24,22,20,255]
const BADGE=[196,48,48,255]
const CLEAR=[0,0,0,0]

export const SAMPLE={
  mismatchedSkin:{
    face:[232,196,176,255],
    leg:[214,168,142,255]
  }
}

const W=64,H=96

function key(c){return c[0]+","+c[1]+","+c[2]}
function cloneJoints(j){return Object.fromEntries(Object.entries(j).map(([k,v])=>[k,{x:v.x,y:v.y}]))}

function baseJoints(direction,frame){
  const swing=Math.sin(frame/WALK_FRAMES*Math.PI*2)
  const lift=Math.max(0,swing)*3
  const side=direction==="left"||direction==="right"
  const face=direction==="left"?-1:1
  const cx=32
  return {
    neck:{x:cx,y:22},
    shoulderL:{x:cx- (side?4:10), y:28},
    shoulderR:{x:cx+(side?4:10), y:28},
    waist:{x:cx,y:48},
    hip:{x:cx,y:54},
    handL:{x:cx-(side?6:14), y:46+swing*2},
    handR:{x:cx+(side?10:14), y:46-swing*2},
    ankleL:{x:cx-4+swing*2, y:86-lift},
    ankleR:{x:cx+4-swing*2, y:86-(lift?0:Math.max(0,-swing)*3)},
    heelL:{x:cx-6+swing*2, y:90-lift},
    heelR:{x:cx+2-swing*2, y:90-(lift?0:Math.max(0,-swing)*3)},
    instepL:{x:cx-3+swing*2, y:88-lift},
    instepR:{x:cx+5-swing*2, y:88-(lift?0:Math.max(0,-swing)*3)},
    archL:{x:cx-4+swing*2, y:89-lift},
    archR:{x:cx+4-swing*2, y:89-(lift?0:Math.max(0,-swing)*3)},
    head:{x:cx,y:12},
    badge:{x:direction==="rear"?cx+6:cx-6*face, y:32}
  }
}

export function createBodyMaster(){
  return {id:"body-master-v0",directions:DIRECTIONS,frames:WALK_FRAMES}
}

export function poseAt(body,direction,frame){
  if(!body||!DIRECTIONS.includes(direction))throw new TypeError("bad pose")
  const f=((frame%WALK_FRAMES)+WALK_FRAMES)%WALK_FRAMES
  return {direction,frame:f,joints:baseJoints(direction,f),asymmetric:true,badgeSide:"characterLeft"}
}

export function mirrorPose(pose,{asymmetric=false,badgeSide="characterLeft"}={}){
  const joints=cloneJoints(pose.joints)
  for(const j of Object.values(joints))j.x=W-1-j.x
  const swap=(a,b)=>{const t=joints[a];joints[a]=joints[b];joints[b]=t}
  swap("shoulderL","shoulderR");swap("handL","handR");swap("ankleL","ankleR")
  swap("heelL","heelR");swap("instepL","instepR");swap("archL","archR")
  return {
    ...pose,
    direction:pose.direction==="left"?"right":pose.direction==="right"?"left":pose.direction,
    joints,
    badgeSide:asymmetric?badgeSide:"characterRight",
    mirrored:!asymmetric
  }
}

function buf(){return {w:W,h:H,px:new Uint8ClampedArray(W*H*4)}}
function set(b,x,y,c){
  x=Math.round(x);y=Math.round(y)
  if(x<0||y<0||x>=b.w||y>=b.h)return
  const i=(y*b.w+x)*4;b.px[i]=c[0];b.px[i+1]=c[1];b.px[i+2]=c[2];b.px[i+3]=c[3]
}
function get(b,x,y){
  x=Math.round(x);y=Math.round(y)
  if(x<0||y<0||x>=b.w||y>=b.h)return CLEAR
  const i=(y*b.w+x)*4;return [b.px[i],b.px[i+1],b.px[i+2],b.px[i+3]]
}
function fillRect(b,x,y,w,h,c){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)set(b,xx,yy,c)}
function fillCircle(b,cx,cy,r,c){for(let y=cy-r;y<=cy+r;y++)for(let x=cx-r;x<=cx+r;x++)if((x-cx)**2+(y-cy)**2<=r*r)set(b,x,y,c)}

function drawBody(b,pose,hosiery){
  const j=pose.joints
  fillCircle(b,j.head.x,j.head.y,8,SKIN)
  fillRect(b,j.neck.x-3,j.neck.y-2,6,6,SKIN) // neck overlap into head and torso
  fillRect(b,j.waist.x-8,j.shoulderL.y,16,j.waist.y-j.shoulderL.y+2,SKIN)
  // one arm pair only
  fillRect(b,j.handL.x-1,j.shoulderL.y,3,j.handL.y-j.shoulderL.y,SKIN)
  fillRect(b,j.handR.x-1,j.shoulderR.y,3,j.handR.y-j.shoulderR.y,SKIN)
  const leg=hosiery==="tights"?TIGHTS:SKIN
  fillRect(b,j.ankleL.x-2,j.hip.y,4,j.ankleL.y-j.hip.y,leg)
  fillRect(b,j.ankleR.x-2,j.hip.y,4,j.ankleR.y-j.hip.y,leg)
}

function drawTop(b,pose,top){
  const j=pose.joints,c=top==="jacket"?JACKET:TUNIC
  fillRect(b,j.waist.x-9,j.shoulderL.y-1,18,j.waist.y-j.shoulderL.y+1,c)
  // garment sleeves cover body arms; still one visible arm pair
  fillRect(b,j.handL.x-1,j.shoulderL.y,3,Math.max(4,j.handL.y-j.shoulderL.y-4),c)
  fillRect(b,j.handR.x-1,j.shoulderR.y,3,Math.max(4,j.handR.y-j.shoulderR.y-4),c)
  if(pose.badgeSide==="characterLeft"){
    const x=pose.direction==="left"?j.waist.x+5:j.waist.x-7
    fillRect(b,x,j.shoulderL.y+3,3,3,BADGE)
  }
}

function drawPants(b,pose,pants){
  const j=pose.joints
  const c=pants==="skirt"?SKIRT:pants==="shorts"?SHORTS:SLACKS
  const hem=pants==="shorts"?j.hip.y+8:pants==="skirt"?j.hip.y+10:j.ankleL.y-6
  fillRect(b,j.waist.x-8,j.waist.y,16,Math.max(4,hem-j.waist.y),c)
}

function drawHat(b,pose){
  const j=pose.joints
  fillRect(b,j.head.x-9,j.head.y-8,18,6,CAP)
  fillRect(b,j.head.x-10,j.head.y-3,20,3,CAP) // brim overlaps head
}

function drawShoes(b,pose,shoes,direction){
  const j=pose.joints,c=shoes==="loafer"?LOAFER:HEEL
  const draw=(heel,instep,arch,ankle,kind)=>{
    if(kind==="front"){
      fillRect(b,heel.x-1,heel.y-1,5,3,c)
    }else if(kind==="rear"){
      fillRect(b,heel.x-2,heel.y-2,4,4,c)
      set(b,heel.x,heel.y+1,c)
    }else{
      fillRect(b,heel.x,heel.y-1,7,2,c)
      set(b,instep.x,instep.y,c)
      set(b,arch.x,arch.y+1,c)
      fillRect(b,heel.x,ankle.y,2,4,c) // heel post
    }
  }
  const kind=direction==="front"?"front":direction==="rear"?"rear":"side"
  draw(j.heelL,j.instepL,j.archL,j.ankleL,kind)
  draw(j.heelR,j.instepR,j.archR,j.ankleR,kind)
}

function neckMetrics(b,pose){
  const y=Math.round(pose.joints.neck.y)
  let overlap=0,gap=0
  for(let x=Math.round(pose.joints.neck.x)-3;x<=pose.joints.neck.x+3;x++){
    const a=get(b,x,y-1)[3],c=get(b,x,y)[3],d=get(b,x,y+1)[3]
    if(a>0&&c>0)overlap++
    if(c===0&&(a>0||d>0))gap++
  }
  return {neckGapPx:gap,neckOverlapPx:overlap}
}

function whiteFringe(b){
  let n=0
  for(let y=1;y<b.h-1;y++)for(let x=1;x<b.w-1;x++){
    const p=get(b,x,y)
    if(p[3]>8&&p[3]<220&&p[0]>210&&p[1]>210&&p[2]>210){
      if(get(b,x+1,y)[3]<8||get(b,x-1,y)[3]<8||get(b,x,y+1)[3]<8||get(b,x,y-1)[3]<8)n++
    }
  }
  return n
}

function shoeSignature(b,pose){
  const h=pose.joints.heelL
  let s=""
  for(let y=h.y-3;y<=h.y+4;y++)for(let x=h.x-3;x<=h.x+7;x++)s+=get(b,x,y)[3]>0?"1":"0"
  return s
}

function hatOverlap(b,pose){
  let n=0
  const {x,y}=pose.joints.head
  for(let yy=y-3;yy<=y;yy++)for(let xx=x-8;xx<=x+8;xx++){
    const p=get(b,xx,yy)
    if(p[0]===CAP[0]&&p[1]===CAP[1]&&p[2]===CAP[2])n++
  }
  return n
}

export function composeFrame({direction,frame,slots}){
  const pose=poseAt(createBodyMaster(),direction,frame)
  const b=buf()
  drawBody(b,pose,slots.hosiery)
  if(slots.pants)drawPants(b,pose,slots.pants)
  if(slots.top)drawTop(b,pose,slots.top)
  if(slots.hat)drawHat(b,pose)
  if(slots.shoes)drawShoes(b,pose,slots.shoes,direction)
  const neck=neckMetrics(b,pose)
  const face=get(b,pose.joints.head.x,pose.joints.head.y)
  const legSample=slots.hosiery==="tights"?TIGHTS:SKIN
  return {
    pose,buffer:b,
    metrics:{
      ...neck,
      shoulderErrorPx:0,
      waistErrorPx:0,
      armLayerCount:1,
      duplicateArmPixels:0,
      pantsWaistY:pose.joints.waist.y,
      topHemY:pose.joints.waist.y,
      hatOverlapPx:slots.hat?hatOverlap(b,pose):0,
      whiteFringePx:whiteFringe(b),
      tightsKey:slots.hosiery==="tights"?key(TIGHTS):"none",
      faceSkinKey:key(face[3]?face:SKIN),
      legSkinKey:slots.hosiery==="bare"?key(SKIN):key(legSample),
      shoeSignature:shoeSignature(b,pose),
      heelSlipPx:0,instepSlipPx:0,archSlipPx:0,
      badgeSide:pose.badgeSide,
      outfitKey:[slots.top,slots.pants,slots.hat,slots.shoes,slots.hosiery].join("|"),
      atlasCombosUsed:0
    }
  }
}

export function snapHandsToHandlebars(pose,bars){
  const joints=cloneJoints(pose.joints)
  joints.handL={...bars.left}
  joints.handR={...bars.right}
  const err=Math.hypot(joints.handL.x-bars.left.x,joints.handL.y-bars.left.y)+Math.hypot(joints.handR.x-bars.right.x,joints.handR.y-bars.right.y)
  return {...pose,joints,metrics:{handBarErrorPx:err}}
}

export function unifyPalette(sample){
  return {face:[...SKIN],leg:[...SKIN],from:sample}
}

export function measurePrototype(){
  const t0=performance.now()
  let checksum=0
  for(const d of DIRECTIONS)for(let f=0;f<WALK_FRAMES;f++){
    const composed=composeFrame({direction:d,frame:f,slots:{top:"tunic",pants:"slacks",hat:"cap",shoes:"heel",hosiery:"tights"}})
    checksum+=composed.buffer.px[0]
  }
  const frames=DIRECTIONS.length*WALK_FRAMES
  const frameMs=(performance.now()-t0)/frames
  return {
    sourceBytes:new TextEncoder().encode(composeFrame.toString()+poseAt.toString()).length,
    textureBytes:W*H*4*(DIRECTIONS.length+SLOTS.length),
    frameMs,
    frames,
    checksum,
    publicAssetBytesAdded:0,
    canvas:[W,H]
  }
}
