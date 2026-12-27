"use client"
import {useEffect,useRef,useState} from "react"
import {AmbientClock} from "./transport-ambient.mjs"
import {ART_WIDTH as W,ART_HEIGHT as H} from "./scene-climate"
type Point=[number,number]
type Kind="water"|"leaf"|"reflection"|"wet"|"sign"
type Patch={kind:Kind;points:Point[]}
const park:Patch[]=[{kind:"water",points:[[0,.534],[.66,.534],[.66,.598],[.49,.614],[.35,.597],[.19,.578],[0,.568]]},{kind:"leaf",points:[[0,.128],[.10,.121],[.24,.137],[.30,.157],[.21,.176],[.06,.165],[0,.16]]}]
const store:Patch[]=[{kind:"reflection",points:[[.055,.584],[.25,.581],[.31,.67],[.11,.72],[.055,.679]]},{kind:"reflection",points:[[.63,.565],[.96,.565],[.96,.70],[.74,.71],[.60,.66]]},{kind:"wet",points:[[.07,.65],[.91,.65],[.94,.96],[.055,.96]]},{kind:"sign",points:[[.51,.382],[.99,.376],[.99,.428],[.52,.428]]}]
// Bounded deterministic local oscillation: no extra dependency, no network.
const noise=(x:number,t:number)=>.62*Math.sin(x*.79+t*1.16)+.38*Math.sin(x*1.43-t*.86+1.4)
export function surfacePatches(id:string,source:string,rain:boolean){
 const src=source.split("?")[0]
 return id==="naritasan-park"&&src==="/narita-scenes/naritasan-park-ukimido-v1.webp"?park:id==="convenience"&&src==="/dusk.webp"?store.filter(p=>rain||p.kind==="sign"):[]
}
function rect(p:Patch){const xs=p.points.map(v=>v[0]*W),ys=p.points.map(v=>v[1]*H),x=Math.floor(Math.min(...xs)),y=Math.floor(Math.min(...ys));return{x,y,w:Math.ceil(Math.max(...xs))-x,h:Math.ceil(Math.max(...ys))-y}}
function draw(canvas:HTMLCanvasElement,patch:Patch,source:HTMLImageElement,t:number){
 const b=rect(patch),ctx=canvas.getContext("2d");if(!ctx)return
 ctx.clearRect(0,0,b.w,b.h);ctx.save();ctx.translate(-b.x,-b.y)
 ctx.beginPath();patch.points.forEach(([x,y],i)=>i?ctx.lineTo(x*W,y*H):ctx.moveTo(x*W,y*H));ctx.closePath();ctx.clip()
 if(patch.kind==="sign"){ctx.fillStyle=`rgba(255,226,162,${0.016+0.012*(noise(t*.25,1)+1)})`;ctx.fillRect(b.x,b.y,b.w,b.h)}
 else if(patch.kind==="wet"){
  for(let n=0;n<24;n++){const x=(.10+((n*73)%80)/100)*W,y=(.67+((n*31)%27)/100)*H,phase=((t*.58+n*.21)%1+1)%1,depth=(y/H-.65)/.31,w=(4+depth*12)*(.35+phase);ctx.strokeStyle=`rgba(191,215,232,${.13*(1-phase)})`;ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(x,y,w,w*.19,0,0,Math.PI*2);ctx.stroke()}
 }else{
  const leaf=patch.kind==="leaf",reflection=patch.kind==="reflection",step=leaf?4:3,f=leaf?.018:reflection?.037:.027,speed=leaf?.32:reflection?.55:.4,amplitude=leaf?1.5:reflection?2:3
  // Only the authored patch is repainted, not a full texture or the world.
  for(let y=b.y;y<b.y+b.h;y+=step){
   const offset=Math.round(noise(y*f,t*speed)*amplitude),sx=Math.max(0,b.x-4),ex=Math.min(W,b.x+b.w+4),h=Math.min(step,H-y)
   ctx.drawImage(source,sx,y,ex-sx,h,sx+offset,y,ex-sx,h)
  }
 }
 ctx.restore()
}
export function SceneSurfaceAmbient({id,source,motion,rain}:{id:string;source:string;motion:boolean;rain:boolean}){
 const patches=surfacePatches(id,source,rain),key=patches.map(p=>p.kind).join(","),[active,Active]=useState(false),[image,ImageReady]=useState<HTMLImageElement|null>(null),canvases=useRef<(HTMLCanvasElement|null)[]>([]),clock=useRef(new AmbientClock())
 useEffect(()=>{
  if(!key||!motion)return
  const mq=matchMedia("(prefers-reduced-motion: reduce)"),sync=()=>Active(!document.hidden&&!mq.matches)
  sync();mq.addEventListener("change",sync);document.addEventListener("visibilitychange",sync)
  return()=>{mq.removeEventListener("change",sync);document.removeEventListener("visibilitychange",sync);Active(false)}
 },[key,motion])
 useEffect(()=>{
  if(!active||!key||!motion)return;let live=true
  const img=new Image();img.src=source;img.decode().then(()=>{if(live&&img.naturalWidth===W&&img.naturalHeight===H)ImageReady(img)}).catch(()=>{})
  return()=>{live=false;ImageReady(null)}
 },[source,key,active,motion])
 useEffect(()=>{
  if(!active||!image||!motion||!key){clock.current.update(0,false);return}
  const c=clock.current;c.previous=null;const current=surfacePatches(id,source,rain);let last=-Infinity,raf=0
  const frame=(now:number)=>{if(now-last>=80){last=now;const t=c.update(now,true);current.forEach((p,i)=>{const canvas=canvases.current[i];if(canvas)draw(canvas,p,image,t)})}raf=requestAnimationFrame(frame)}
  raf=requestAnimationFrame(frame);return()=>{cancelAnimationFrame(raf);c.update(0,false)}
 },[id,source,rain,key,motion,image,active])
 if(!active||!image||!motion||!key)return null
 return <g aria-hidden="true" pointerEvents="none" data-surface-ambient={id}>{patches.map((p,i)=>{const b=rect(p);return <foreignObject key={p.kind+i} x={b.x} y={b.y} width={b.w} height={b.h}><canvas ref={node=>{canvases.current[i]=node}} width={b.w} height={b.h} style={{display:"block",width:b.w,height:b.h,pointerEvents:"none"}}/></foreignObject>})}</g>
}
