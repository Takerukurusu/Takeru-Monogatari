// Isolated 6.8 rig prototype. Fictional placeholder geometry only.
// Not imported by sites-v23 production runtime.
import {readFileSync} from "node:fs"

export const DIRECTIONS=["front","rear","left","right"]
export const WALK_FRAMES=4
export const SLOTS=["body","top","pants","hat","shoes","hosiery"]
export const TOLERANCE=JSON.parse(readFileSync(new URL("./tolerances.json",import.meta.url),"utf8"))
export const SHOE_LANDMARKS={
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
const BAR=[230,190,80,255]
const CLEAR=[0,0,0,0]
const W=64,H=96,GROUND_Y=93

function key(c){return c[0]+","+c[1]+","+c[2]}
function same(a,b){return a[0]===b[0]&&a[1]===b[1]&&a[2]===b[2]&&a[3]>0&&b[3]>0}
function cloneJoints(j){return Object.fromEntries(Object.entries(j).map(([k,v])=>[k,{x:v.x,y:v.y}]))}

function baseJoints(direction,frame){
  const swing=Math.sin(frame/WALK_FRAMES*Math.PI*2)
  const lift=Math.round(Math.max(0,swing)*3)
  const side=direction==="left"||direction==="right"
  const face=direction==="left"?-1:1
  const cx=32
  return {
    neck:{x:cx,y:22},
    shoulderL:{x:cx-(side?4:10),y:28},
    shoulderR:{x:cx+(side?4:10),y:28},
    waist:{x:cx,y:48},
    hip:{x:cx,y:54},
    handL:{x:cx-(side?6:14),y:46+Math.round(swing*2)},
    handR:{x:cx+(side?10:14),y:46-Math.round(swing*2)},
    ankleL:{x:cx-4+Math.round(swing*2),y:86-lift},
    ankleR:{x:cx+4-Math.round(swing*2),y:86-(lift?0:Math.round(Math.max(0,-swing)*3))},
    heelL:{x:cx-6+Math.round(swing*2),y:90-lift},
    heelR:{x:cx+2-Math.round(swing*2),y:90-(lift?0:Math.round(Math.max(0,-swing)*3))},
    instepL:{x:cx-3+Math.round(swing*2),y:88-lift},
    instepR:{x:cx+5-Math.round(swing*2),y:88-(lift?0:Math.round(Math.max(0,-swing)*3))},
    archL:{x:cx-4+Math.round(swing*2),y:89-lift},
    archR:{x:cx+4-Math.round(swing*2),y:89-(lift?0:Math.round(Math.max(0,-swing)*3))},
    head:{x:cx,y:12},
    badge:{x:direction==="rear"?cx+6:cx-6*face,y:32}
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
function blit(dst,src,dx=0,dy=0){
  for(let y=0;y<src.h;y++)for(let x=0;x<src.w;x++){
    const p=get(src,x,y);if(p[3]>0)set(dst,x+dx,y+dy,p)
  }
}
function cloneBuf(src){return {w:src.w,h:src.h,px:new Uint8ClampedArray(src.px)}}
function shiftBuf(src,dx,dy){const out=buf();blit(out,src,dx,dy);return out}
function opaque(p){return p[3]>8}

function drawHead(b,pose){fillCircle(b,pose.joints.head.x,pose.joints.head.y,8,SKIN)}
function drawTorso(b,pose,hosiery){
  const j=pose.joints
  fillRect(b,j.neck.x-3,j.neck.y-2,6,8,SKIN)
  fillRect(b,j.waist.x-8,j.shoulderL.y,16,j.waist.y-j.shoulderL.y+2,SKIN)
  fillRect(b,j.handL.x-1,j.shoulderL.y,3,Math.max(4,j.handL.y-j.shoulderL.y),SKIN)
  fillRect(b,j.handR.x-1,j.shoulderR.y,3,Math.max(4,j.handR.y-j.shoulderR.y),SKIN)
  const leg=hosiery==="tights"?TIGHTS:SKIN
  fillRect(b,j.ankleL.x-2,j.hip.y,4,Math.max(2,GROUND_Y-j.hip.y-2),leg)
  fillRect(b,j.ankleR.x-2,j.hip.y,4,Math.max(2,GROUND_Y-j.hip.y-2),leg)
}
function drawTop(b,pose,top){
  const j=pose.joints,c=top==="jacket"?JACKET:TUNIC
  const left=Math.min(j.shoulderL.x,j.waist.x-9),right=Math.max(j.shoulderR.x,j.waist.x+8)
  fillRect(b,left,j.shoulderL.y-1,right-left+1,j.waist.y-j.shoulderL.y+1,c)
  fillRect(b,j.handL.x-1,j.shoulderL.y,3,Math.max(4,j.handL.y-j.shoulderL.y-4),c)
  fillRect(b,j.handR.x-1,j.shoulderR.y,3,Math.max(4,j.handR.y-j.shoulderR.y-4),c)
  if(pose.direction==="rear")return
  const badgeX=pose.direction==="front"?j.waist.x+4:pose.direction==="left"?j.waist.x+5:j.waist.x-7
  fillRect(b,badgeX,j.shoulderL.y+3,3,3,BADGE)
}
function drawPants(b,pose,pants){
  const j=pose.joints
  const c=pants==="skirt"?SKIRT:pants==="shorts"?SHORTS:SLACKS
  const hem=pants==="shorts"?j.hip.y+8:pants==="skirt"?j.hip.y+10:Math.min(j.ankleL.y,j.ankleR.y)-4
  fillRect(b,j.waist.x-8,j.waist.y,16,Math.max(4,hem-j.waist.y),c)
}
function drawHat(b,pose){
  const j=pose.joints
  fillRect(b,j.head.x-9,j.head.y-8,18,6,CAP)
  fillRect(b,j.head.x-10,j.head.y-3,20,3,CAP)
}
function shoePlantY(heel){return heel.y<90?heel.y:GROUND_Y-2}

function drawOneShoe(b,heel,shoes,facing,foot){
  const c=shoes==="loafer"?LOAFER:HEEL
  const y=shoePlantY(heel)
  const loafer=shoes==="loafer"
  if(facing==="shared"){
    fillRect(b,heel.x,y,7,3,c)
    fillRect(b,heel.x,y-3,2,3,c)
    return
  }
  if(facing==="front"){
    if(foot==="L")loafer?fillRect(b,heel.x-2,y+1,4,2,c):fillRect(b,heel.x-2,y,4,3,c)
    else loafer?fillRect(b,heel.x,y+1,4,2,c):fillRect(b,heel.x,y,4,3,c)
    return
  }
  if(facing==="rear"){
    if(foot==="L")loafer?fillRect(b,heel.x-2,y+1,3,3,c):fillRect(b,heel.x-2,y,3,4,c)
    else loafer?fillRect(b,heel.x,y+1,3,3,c):fillRect(b,heel.x,y,3,4,c)
    return
  }
  if(facing==="left"){
    if(loafer)fillRect(b,heel.x-5,y+1,7,2,c)
    else{
      fillRect(b,heel.x-6,y,8,3,c)
      fillRect(b,heel.x,y-3,1,3,c)
    }
    return
  }
  if(loafer)fillRect(b,heel.x,y+1,6,2,c)
  else{
    fillRect(b,heel.x,y,7,3,c)
    fillRect(b,heel.x,y-3,2,3,c)
  }
}

function drawShoes(layers,pose,shoes,facing){
  drawOneShoe(layers.shoeL,pose.joints.heelL,shoes,facing,"L")
  drawOneShoe(layers.shoeR,pose.joints.heelR,shoes,facing,"R")
  blit(layers.shoes,layers.shoeL)
  blit(layers.shoes,layers.shoeR)
}
function drawHands(b,pose){
  fillRect(b,pose.joints.handL.x-1,pose.joints.handL.y-1,3,3,SKIN)
  fillRect(b,pose.joints.handR.x-1,pose.joints.handR.y-1,3,3,SKIN)
}

function composite(layers){
  const out=buf()
  for(const layer of layers)if(layer)blit(out,layer)
  return out
}

export function composeFrame({direction,frame,slots}){
  const pose=poseAt(createBodyMaster(),direction,frame)
  const layers={
    head:buf(),torso:buf(),top:buf(),pants:buf(),hat:buf(),shoes:buf(),shoeL:buf(),shoeR:buf(),extraArm:buf(),hands:buf()
  }
  drawHead(layers.head,pose)
  drawTorso(layers.torso,pose,slots.hosiery)
  if(slots.pants)drawPants(layers.pants,pose,slots.pants)
  if(slots.top)drawTop(layers.top,pose,slots.top)
  if(slots.hat)drawHat(layers.hat,pose)
  if(slots.shoes)drawShoes(layers,pose,slots.shoes,direction)
  const buffer=composite([layers.torso,layers.pants,layers.top,layers.head,layers.hat,layers.shoes])
  return {kind:"walk",direction,frame,pose,slots,layers,buffer,bars:null}
}

export function renderRide({direction,frame,slots}){
  const pose=poseAt(createBodyMaster(),direction,frame)
  const bars=direction==="left"
    ?{left:{x:18,y:40},right:{x:26,y:40}}
    :{left:{x:40,y:40},right:{x:48,y:40}}
  pose.joints.handL={...bars.left}
  pose.joints.handR={...bars.right}
  const layers={
    head:buf(),torso:buf(),top:buf(),pants:buf(),hat:buf(),shoes:buf(),extraArm:buf(),hands:buf(),bars:buf()
  }
  drawHead(layers.head,pose)
  drawTorso(layers.torso,pose,slots.hosiery)
  if(slots.pants)drawPants(layers.pants,pose,slots.pants)
  if(slots.top)drawTop(layers.top,pose,slots.top)
  if(slots.hat)drawHat(layers.hat,pose)
  drawHands(layers.hands,pose)
  fillRect(layers.bars,bars.left.x-1,bars.left.y,3,2,BAR)
  fillRect(layers.bars,bars.right.x-1,bars.right.y,3,2,BAR)
  const buffer=composite([layers.torso,layers.pants,layers.top,layers.head,layers.hat,layers.hands,layers.bars])
  return {kind:"ride",direction,frame,pose,slots,layers,buffer,bars}
}

function bounds(layer,pred=opaque){
  let minX=W,minY=H,maxX=-1,maxY=-1,count=0,sx=0,sy=0
  for(let y=0;y<layer.h;y++)for(let x=0;x<layer.w;x++){
    const p=get(layer,x,y)
    if(!pred(p))continue
    count++;sx+=x;sy+=y
    if(x<minX)minX=x;if(y<minY)minY=y;if(x>maxX)maxX=x;if(y>maxY)maxY=y
  }
  return count?{minX,minY,maxX,maxY,count,cx:sx/count,cy:sy/count}:null
}

function sampleAvg(layer,pred){
  let n=0,r=0,g=0,b=0
  for(let y=0;y<layer.h;y++)for(let x=0;x<layer.w;x++){
    const p=get(layer,x,y)
    if(!pred(p,x,y))continue
    n++;r+=p[0];g+=p[1];b+=p[2]
  }
  return n?{n,rgb:[Math.round(r/n),Math.round(g/n),Math.round(b/n)]}:null
}

function channelDelta(a,b){
  if(!a||!b)return 255
  return Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]),Math.abs(a[2]-b[2]))
}

function neckMeasure(frame){
  const head=bounds(frame.layers.head)
  const torso=bounds(frame.layers.torso)
  if(!head||!torso)return {neckGapPx:99,neckOverlapPx:0}
  const x0=Math.round(frame.pose.joints.neck.x)-3
  const x1=Math.round(frame.pose.joints.neck.x)+3
  let gap=0,overlap=0
  const yStart=head.maxY
  const yEnd=Math.min(torso.minY+6,head.maxY+8)
  for(let y=yStart;y<=yEnd;y++){
    let rowOpaque=0
    for(let x=x0;x<=x1;x++)if(opaque(get(frame.buffer,x,y)))rowOpaque++
    if(rowOpaque===0)gap++
    else overlap+=rowOpaque
  }
  return {neckGapPx:gap,neckOverlapPx:overlap}
}

function nearestOpaque(layer,x,y,radius=8){
  let best=99
  for(let yy=y-radius;yy<=y+radius;yy++)for(let xx=x-radius;xx<=x+radius;xx++){
    if(opaque(get(layer,xx,yy)))best=Math.min(best,Math.hypot(xx-x,yy-y))
  }
  return best
}

function armComponents(frame){
  const seen=new Uint8Array(W*H)
  const torso=bounds(frame.layers.torso)
  if(!torso)return {armComponentCount:0,duplicateArmPx:0}
  const inArmBand=(x,y)=>y>=frame.pose.joints.shoulderL.y-1&&y<=frame.pose.joints.hip.y&& (x<torso.minX+2||x>torso.maxX-2)
  let components=0,mass=0
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const i=y*W+x
    if(seen[i]||!inArmBand(x,y)||!opaque(get(frame.buffer,x,y)))continue
    components++
    const stack=[[x,y]]
    seen[i]=1
    while(stack.length){
      const [cx,cy]=stack.pop()
      mass++
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const nx=cx+dx,ny=cy+dy
        if(nx<0||ny<0||nx>=W||ny>=H)continue
        const ni=ny*W+nx
        if(seen[ni]||!inArmBand(nx,ny)||!opaque(get(frame.buffer,nx,ny)))continue
        seen[ni]=1;stack.push([nx,ny])
      }
    }
  }
  const extra=bounds(frame.layers.extraArm)
  return {armComponentCount:components,duplicateArmPx:extra?extra.count:Math.max(0,components-2)*8}
}

function whiteFringe(buffer){
  let n=0
  for(let y=1;y<buffer.h-1;y++)for(let x=1;x<buffer.w-1;x++){
    const p=get(buffer,x,y)
    if(p[3]>8&&p[3]<250&&p[0]>210&&p[1]>210&&p[2]>210){
      if(!opaque(get(buffer,x+1,y))||!opaque(get(buffer,x-1,y))||!opaque(get(buffer,x,y+1))||!opaque(get(buffer,x,y-1)))n++
    }
  }
  return n
}

function shoeSignature(layer){
  const b=bounds(layer)
  if(!b)return "none"
  let s=b.maxX-b.minX+"x"+ (b.maxY-b.minY)+":"
  for(let y=b.minY;y<=b.maxY;y++)for(let x=b.minX;x<=b.maxX;x++)s+=opaque(get(layer,x,y))?"1":"0"
  return s
}

function collectOpaque(layer){
  const pts=[]
  if(!layer)return pts
  for(let y=0;y<layer.h;y++)for(let x=0;x<layer.w;x++)if(opaque(get(layer,x,y)))pts.push({x,y})
  return pts
}

function pickPoint(pts,score){
  let best=null,bestScore=-Infinity
  for(const p of pts){
    const s=score(p)
    if(s>bestScore){best=p;bestScore=s}
  }
  return best
}

function measureFootLandmarks(layer,direction,foot){
  const pts=collectOpaque(layer)
  if(!pts.length)return null
  const maxY=Math.max(...pts.map(p=>p.y))
  const sole=pts.filter(p=>p.y>=maxY-2)
  if(direction==="left"){
    const toeX=Math.min(...pts.map(p=>p.x))
    const heelX=Math.max(...sole.map(p=>p.x))
    return {
      toe:pickPoint(pts.filter(p=>p.x===toeX),p=>p.y),
      heel:pickPoint(sole.filter(p=>p.x===heelX),p=>-p.y)
    }
  }
  if(direction==="right"){
    const toeX=Math.max(...pts.map(p=>p.x))
    const heelX=Math.min(...sole.map(p=>p.x))
    return {
      toe:pickPoint(pts.filter(p=>p.x===toeX),p=>p.y),
      heel:pickPoint(sole.filter(p=>p.x===heelX),p=>-p.y)
    }
  }
  if(direction==="front"){
    if(foot==="L"){
      const toeX=Math.min(...pts.map(p=>p.x))
      const heelX=Math.max(...pts.map(p=>p.x))
      return {
        toe:pickPoint(pts.filter(p=>p.x===toeX),p=>p.y),
        heel:pickPoint(pts.filter(p=>p.x===heelX),p=>-p.y)
      }
    }
    const toeX=Math.max(...pts.map(p=>p.x))
    const heelX=Math.min(...pts.map(p=>p.x))
    return {
      toe:pickPoint(pts.filter(p=>p.x===toeX),p=>p.y),
      heel:pickPoint(pts.filter(p=>p.x===heelX),p=>-p.y)
    }
  }
  if(foot==="L"){
    const toeX=Math.min(...pts.map(p=>p.x))
    const heelX=Math.max(...pts.map(p=>p.x))
    return {
      toe:pickPoint(pts.filter(p=>p.x===toeX),p=>-p.y),
      heel:pickPoint(pts.filter(p=>p.x===heelX),p=>p.y)
    }
  }
  const toeX=Math.max(...pts.map(p=>p.x))
  const heelX=Math.min(...pts.map(p=>p.x))
  return {
    toe:pickPoint(pts.filter(p=>p.x===toeX),p=>-p.y),
    heel:pickPoint(pts.filter(p=>p.x===heelX),p=>p.y)
  }
}

function measureShoeLandmarks(frame){
  return {
    L:measureFootLandmarks(frame.layers.shoeL,frame.direction,"L"),
    R:measureFootLandmarks(frame.layers.shoeR,frame.direction,"R")
  }
}

function visibleBadgePx(buffer){
  let n=0
  for(let y=0;y<buffer.h;y++)for(let x=0;x<buffer.w;x++)if(same(get(buffer,x,y),BADGE))n++
  return n
}

function badgeSide(frame){
  const badge=sampleAvg(frame.buffer,(p)=>same(p,BADGE))
  const torso=bounds(frame.layers.torso)
  if(!badge||!torso)return {badgeSide:"unknown",badgeSampleSource:"pixels"}
  const box=bounds(frame.buffer,(p)=>same(p,BADGE))
  const mid=(torso.minX+torso.maxX)/2
  let side="characterRight"
  if(frame.direction==="front")side=box.cx>mid?"characterLeft":"characterRight"
  else if(frame.direction==="rear")side=box.cx<mid?"characterLeft":"characterRight"
  else side=frame.direction==="left"?(box.cx>mid?"characterLeft":"characterRight"):(box.cx<mid?"characterLeft":"characterRight")
  return {badgeSide:side,badgeSampleSource:"pixels",badgeCx:box.cx}
}

export function inspectFrame(frame){
  const neck=neckMeasure(frame)
  const top=bounds(frame.layers.top)
  const pants=bounds(frame.layers.pants)
  const shoes=bounds(frame.layers.shoes)
  const hat=bounds(frame.layers.hat)
  const head=bounds(frame.layers.head)
  const shoulderOffsetPx=Math.max(
    nearestOpaque(frame.layers.top,frame.pose.joints.shoulderL.x,frame.pose.joints.shoulderL.y),
    nearestOpaque(frame.layers.top,frame.pose.joints.shoulderR.x,frame.pose.joints.shoulderR.y)
  )
  const waistGapPx=top&&pants?Math.max(0,pants.minY-top.maxY-1):99
  const waistOffsetPx=top&&pants?Math.abs(pants.minY-frame.pose.joints.waist.y)+Math.abs(top.maxY-frame.pose.joints.waist.y):99
  const arms=armComponents(frame)
  let hatOverlapPx=0
  if(hat&&head){
    for(let y=hat.minY;y<=hat.maxY;y++)for(let x=hat.minX;x<=hat.maxX;x++){
      if(opaque(get(frame.layers.hat,x,y))&&opaque(get(frame.layers.head,x,y)))hatOverlapPx++
    }
  }
  const face=sampleAvg(frame.layers.head,p=>opaque(p))
  const legs=sampleAvg(frame.layers.torso,(p,x,y)=>opaque(p)&&y>=frame.pose.joints.hip.y+2)
  const tights=frame.slots.hosiery==="tights"?legs:null
  const badge=badgeSide(frame)
  const shoeLandmarks=measureShoeLandmarks(frame)
  const shoeBottom=shoes?shoes.maxY:-1
  const plantedHeel=Math.min(
    nearestOpaque(frame.layers.shoes,frame.pose.joints.heelL.x,Math.min(frame.pose.joints.heelL.y,GROUND_Y-1),6),
    nearestOpaque(frame.layers.shoes,frame.pose.joints.heelR.x,Math.min(frame.pose.joints.heelR.y,GROUND_Y-1),6)
  )
  return {
    ...neck,
    shoulderOffsetPx,
    waistGapPx,
    waistOffsetPx,
    topHemY:top?top.maxY:-1,
    pantsWaistY:pants?pants.minY:-1,
    topHemSource:"pixels",
    pantsWaistSource:"pixels",
    duplicateArmPx:arms.duplicateArmPx,
    armComponentCount:arms.armComponentCount,
    hatOverlapPx,
    whiteFringePx:whiteFringe(frame.buffer),
    tightsKey:tights?key(tights.rgb):"none",
    tightsSampleSource:"pixels",
    tightsChannelDelta:tights?channelDelta(tights.rgb,TIGHTS):0,
    faceSkinKey:face?key(face.rgb):"none",
    legSkinKey:legs?key(legs.rgb):"none",
    faceSkinSource:"pixels",
    legSkinSource:"pixels",
    skinChannelDelta:frame.slots.hosiery==="bare"?channelDelta(face?.rgb,legs?.rgb):0,
    shoeSignature:shoeSignature(frame.layers.shoes),
    shoeLandmarks,
    shoeLandmarkSource:"pixels",
    shoeGroundPx:shoes?Math.max(0,GROUND_Y-shoeBottom):99,
    heelAttachPx:plantedHeel,
    visibleBadgePx:visibleBadgePx(frame.buffer),
    outfitKey:[frame.slots.top,frame.slots.pants,frame.slots.hat,frame.slots.shoes,frame.slots.hosiery].join("|"),
    ...badge
  }
}

function handCentroid(layer,bar){
  const box=bounds(layer,(p)=>same(p,SKIN))
  if(!box)return 99
  // nearest skin pixel to the bar, then distance of that cluster is approximated by nearest hand pixel
  return nearestOpaque(layer,bar.x,bar.y,12)
}

export function inspectRide(frame){
  const left=handCentroid(frame.layers.hands,frame.bars.left)
  const right=handCentroid(frame.layers.hands,frame.bars.right)
  return {handBarPx:Math.max(left,right),handBarLeftPx:left,handBarRightPx:right}
}

function mirrorBuffer(src){
  const out=buf()
  for(let y=0;y<src.h;y++)for(let x=0;x<src.w;x++)set(out,src.w-1-x,y,get(src,x,y))
  return out
}

export function applyDefect(frame,defect){
  const next={
    ...frame,
    pose:{...frame.pose,joints:cloneJoints(frame.pose.joints)},
    layers:Object.fromEntries(Object.entries(frame.layers).map(([k,v])=>[k,cloneBuf(v)])),
    buffer:cloneBuf(frame.buffer)
  }
  if(defect.neckGapPx){
    const y=Math.round(next.pose.joints.neck.y)
    for(let i=0;i<defect.neckGapPx;i++){
      for(let x=next.pose.joints.neck.x-3;x<=next.pose.joints.neck.x+3;x++){
        set(next.layers.head,x,y+i,CLEAR)
        set(next.layers.torso,x,y+i,CLEAR)
      }
    }
  }
  if(defect.shiftHeadY)next.layers.head=shiftBuf(next.layers.head,0,defect.shiftHeadY)
  if(defect.shiftTopY)next.layers.top=shiftBuf(next.layers.top,0,defect.shiftTopY)
  if(defect.shiftPantsY)next.layers.pants=shiftBuf(next.layers.pants,0,defect.shiftPantsY)
  if(defect.duplicateArm){
    fillRect(next.layers.extraArm,8,30,3,16,SKIN)
  }
  if(defect.whiteFringe){
    set(next.buffer,2,2,[255,255,255,120])
    set(next.buffer,3,2,CLEAR)
  }
  if(defect.recolorTights||defect.recolorLegs){
    const color=defect.recolorTights||defect.recolorLegs
    for(let y=next.pose.joints.hip.y+2;y<H;y++)for(let x=0;x<W;x++){
      if(opaque(get(next.layers.torso,x,y)))set(next.layers.torso,x,y,color)
    }
  }
  if(defect.liftShoesPx)next.layers.shoes=shiftBuf(next.layers.shoes,0,-defect.liftShoesPx)
  if(defect.shiftHandX)next.layers.hands=shiftBuf(next.layers.hands,defect.shiftHandX,0)
  if(defect.naiveMirror){
    for(const k of Object.keys(next.layers))next.layers[k]=mirrorBuffer(next.layers[k])
  }
  if(defect.swapSideShoes||defect.sharedSideShoes){
    next.layers.shoeL=buf();next.layers.shoeR=buf();next.layers.shoes=buf()
    const facing=defect.sharedSideShoes?"shared":next.direction==="left"?"right":next.direction==="right"?"left":next.direction
    if(next.slots.shoes)drawShoes(next.layers,next.pose,next.slots.shoes,facing)
  }
  if(defect.insertRearBadge){
    set(next.layers.top,next.pose.joints.waist.x,next.pose.joints.shoulderL.y+3,BADGE)
  }
  next.buffer=composite([next.layers.torso,next.layers.pants,next.layers.top,next.layers.head,next.layers.hat,next.layers.shoes,next.layers.extraArm,next.layers.hands,next.layers.bars])
  if(defect.whiteFringe){
    set(next.buffer,2,2,[255,255,255,120])
    set(next.buffer,3,2,CLEAR)
  }
  return next
}

export function measurePrototype(){
  const t0=performance.now()
  let checksum=0
  for(const d of DIRECTIONS)for(let f=0;f<WALK_FRAMES;f++){
    const composed=composeFrame({direction:d,frame:f,slots:{top:"tunic",pants:"slacks",hat:"cap",shoes:"heel",hosiery:"tights"}})
    checksum+=composed.buffer.px[0]+inspectFrame(composed).neckGapPx
  }
  const frames=DIRECTIONS.length*WALK_FRAMES
  return {
    sourceBytes:new TextEncoder().encode(composeFrame.toString()+inspectFrame.toString()).length,
    textureBytes:W*H*4*(DIRECTIONS.length+SLOTS.length),
    frameMs:(performance.now()-t0)/frames,
    frames,
    checksum,
    publicAssetBytesAdded:0,
    canvas:[W,H]
  }
}
