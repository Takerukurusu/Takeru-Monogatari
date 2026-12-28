"use client"
import {useEffect,useId,useRef,useState} from "react"
import {PATCH,WINDOWS,prepareAirport,airportPose,observationPose,AmbientClock} from "./transport-ambient.mjs"
// Only these already approved source paintings match the original cutout geometry.
export function transportKind(id:string,source:string){
 const src=source.split("?")[0]
 return id==="airport"&&src==="/day.webp"?"airport":id==="narita-airport-t1-observation"&&src==="/narita-scenes/narita-airport-t1-observation-v1.webp"?"observation":id==="keisei-narita-platform"&&src==="/narita-scenes/keisei-narita-platform-v1.webp"?"train":null
}
async function image(src:string){const el=new Image();el.src=src;await el.decode();return el}
type Prepared={clean:string;sprite:string}
let cached:Promise<Prepared>|undefined
function prepare(){
 if(!cached)cached=(async()=>{
  const [original,patch]=await Promise.all([image("/day.webp"),image("/transport-ambient/airport-sky-clean-patch.webp")])
  const layers=prepareAirport(original,patch),clean=layers.clean.toDataURL("image/png"),sprite=layers.sprite.toDataURL("image/png")
  await Promise.all([image(clean),image(sprite)])
  return {clean,sprite}
 })().catch(error=>{cached=undefined;throw error})
 return cached
}
export function TransportLayer({id,source,motion}:{id:string;source:string;motion:boolean}){
 const kind=motion?transportKind(id,source):null,[enabled,Enabled]=useState(false),[art,Art]=useState<Prepared|null>(null)
 const g=useRef<SVGGElement>(null),plane=useRef<SVGImageElement>(null),windows=useRef<(SVGPolygonElement|null)[]>([]),clock=useRef(new AmbientClock()),uid=useId().replace(/[^a-zA-Z0-9_-]/g,"")
 useEffect(()=>{
  if(!kind)return
  const mq=matchMedia("(prefers-reduced-motion: reduce)"),sync=()=>Enabled(!document.hidden&&!mq.matches)
  sync();mq.addEventListener("change",sync);document.addEventListener("visibilitychange",sync)
  return()=>{mq.removeEventListener("change",sync);document.removeEventListener("visibilitychange",sync);Enabled(false)}
 },[kind])
 useEffect(()=>{
  if(!kind||kind==="train"||!enabled)return
  let live=true
  prepare().then(a=>{if(live)Art(a)}).catch(()=>{})
  return()=>{live=false}
 },[kind,enabled])
 useEffect(()=>{
  if(!kind||!enabled||kind!=="train"&&!art){clock.current.update(0,false);return}
  const c=clock.current;c.previous=null
  let frame=0,last=-Infinity
  const draw=(now:number)=>{
   if(now-last>=48){last=now;const t=c.update(now,true)
    if(kind==="train"){
     const phase=t%16,activity=Math.sin(Math.PI*Math.min(1,Math.max(0,phase/11)))**2
     windows.current.forEach((node,i)=>node?.setAttribute("opacity",(activity*((.5+.5*Math.sin(phase*1.6-i*.48))*.025+.016)).toFixed(4)))
     g.current?.setAttribute("data-transport-phase",phase.toFixed(2))
    }else{
     const p=kind==="airport"?airportPose(t):observationPose(t),el=plane.current
     if(el){el.setAttribute("x",String(Math.round(p.x)));el.setAttribute("y",String(Math.round(p.y)));el.setAttribute("width",String(Math.round(PATCH.w*p.scale)));el.setAttribute("height",String(Math.round(PATCH.h*p.scale)));el.setAttribute("visibility",p.visible?"visible":"hidden")}
     g.current?.setAttribute("data-transport-x",String(Math.round(p.x)))
    }
   }
   frame=requestAnimationFrame(draw)
  }
  frame=requestAnimationFrame(draw);return()=>{cancelAnimationFrame(frame);c.update(0,false)}
 },[kind,enabled,art])
 if(!kind||!enabled||(kind!=="train"&&!art))return null
 return <g aria-hidden="true" ref={g} data-transport-effect={kind} pointerEvents="none">
 {kind==="train"?<><defs>{WINDOWS.map((p,i)=>{
 const center=p.reduce((s,v)=>s+v[1],0)/p.length
 return <linearGradient key={i} id={uid+"-window-"+i} gradientUnits="userSpaceOnUse" x1={0} x2={0} y1={center-48} y2={center+42}><stop offset="0" stopColor="#ffda9a" stopOpacity="0"/><stop offset=".44" stopColor="#ffdea5"/><stop offset="1" stopColor="#ffda9a" stopOpacity="0"/></linearGradient>
 })}</defs>{WINDOWS.map((p,i)=><polygon key={i} ref={node=>{windows.current[i]=node}} points={p.map(v=>v.join(",")).join(" ")} fill={`url(#${uid}-window-${i})`} opacity={0} style={{mixBlendMode:"screen"}}/>)}</>:<>
 {kind==="airport"&&art&&<image href={art.clean} x={PATCH.x} y={PATCH.y} width={PATCH.w} height={PATCH.h}/>}
 {art&&<image ref={plane} href={art.sprite} x={kind==="airport"?584:956} y={kind==="airport"?463:228} width={PATCH.w*(kind==="airport"?1:.23)} height={PATCH.h*(kind==="airport"?1:.23)}/>}
 </>}
 </g>
}
