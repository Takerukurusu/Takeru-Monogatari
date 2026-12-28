"use client"
import {useEffect,useId,useRef,useState} from "react"
import {ART_WIDTH,ART_HEIGHT,maskFor,sceneCover,matrixForGrade,gradeForSeason,type Grade} from "./scene-climate"
import {SceneSurfaceAmbient,surfacePatches} from "./scene-surface-ambient"
import {TransportLayer,transportKind} from "./transport-layer"
import {seasonFor} from "./weather-logic"
import {sceneWindowLight,sceneLocalNightSky} from "./scene-window-light"
// A cropped mask is used as alpha only. The same base image is painted through it
// so old native-time backgrounds never acquire mismatched neutral-time foliage.
export function SceneArtPlane({id,source,month,time,renderBase,vertical=.53,motion=false,rain=false}:{id:string;source:string;month:number;time:Grade|null;renderBase:boolean;vertical?:number;motion?:boolean;rain?:boolean}){
 const host=useRef<HTMLDivElement>(null),[box,Box]=useState<ReturnType<typeof sceneCover>>(null),uid=useId().replace(/[^a-zA-Z0-9_-]/g,""),season=seasonFor(month),mask=season===2?null:maskFor(id)
 const visible=renderBase||!!mask||!!(motion&&(transportKind(id,source)||surfacePatches(id,source,rain).length))
 useEffect(()=>{
  if(!visible||!host.current)return
  const el=host.current,measure=()=>{const r=el.getBoundingClientRect();Box(sceneCover(r.width,r.height,vertical))}
  const tick=requestAnimationFrame(measure),ro=typeof ResizeObserver!=="undefined"?new ResizeObserver(measure):null
  ro?.observe(el);if(!ro)window.addEventListener("resize",measure)
  return ()=>{cancelAnimationFrame(tick);ro?.disconnect();if(!ro)window.removeEventListener("resize",measure)}
 },[visible,vertical])
 if(!visible)return null
 const mx="seasonmask-"+uid,tx="scenetime-"+uid,sx="seasoncolor-"+uid,lx="windowlight-"+uid,cx="windowclip-"+uid,skx="localsky-"+uid,scx="localskyclip-"+uid
 const windows=renderBase?sceneWindowLight(id,source,time):null
 const sky=renderBase?sceneLocalNightSky(id,source,time):null
 return <div ref={host} aria-hidden="true" data-climate-plane={id} data-foliage-mask={mask?mask.src:undefined} data-season={season} style={{position:"absolute",inset:0,overflow:"hidden",pointerEvents:"none"}}>
  {box&&<svg data-cover-plane="true" viewBox={`0 0 ${ART_WIDTH} ${ART_HEIGHT}`} preserveAspectRatio="none" width={box.width} height={box.height} style={{position:"absolute",left:box.left,top:box.top,width:box.width,height:box.height,maxWidth:"none",maxHeight:"none",pointerEvents:"none"}}>
   <defs>
    {time&&<filter id={tx} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values={matrixForGrade(time)}/></filter>}
    {mask&&<><mask id={mx} maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x={0} y={0} width={ART_WIDTH} height={ART_HEIGHT} style={{maskType:"alpha"}}><image href={mask.src} x={mask.offset[0]} y={mask.offset[1]} width={mask.dimensions[0]} height={mask.dimensions[1]} preserveAspectRatio="none"/></mask><filter id={sx} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values={matrixForGrade(gradeForSeason(season))}/></filter></>}
    {windows&&<><clipPath id={cx} clipPathUnits="userSpaceOnUse">{windows.panes.map(([x,y,w,h],i)=><rect key={i} x={x} y={y} width={w} height={h}/>)}</clipPath><filter id={lx} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values={windows.matrix}/></filter></>}
    {sky&&<><clipPath id={scx} clipPathUnits="userSpaceOnUse"><path d={sky.path}/></clipPath><filter id={skx} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values={sky.matrix}/></filter></>}
   </defs>
   <g filter={time?`url(#${tx})`:undefined}>
    {renderBase&&<image href={source} width={ART_WIDTH} height={ART_HEIGHT} preserveAspectRatio="none"/>}
    {motion&&<SceneSurfaceAmbient key={id+"-surface"} id={id} source={source} motion={motion} rain={rain}/>}
    {motion&&<TransportLayer key={id} id={id} source={source} motion={motion}/>}
    {mask&&<g mask={`url(#${mx})`}><image href={source} width={ART_WIDTH} height={ART_HEIGHT} preserveAspectRatio="none" filter={`url(#${sx})`}/></g>}
   </g>
   {sky&&<g aria-hidden="true" data-local-night-sky={id} clipPath={`url(#${scx})`} opacity={sky.opacity} pointerEvents="none"><image href={source} width={ART_WIDTH} height={ART_HEIGHT} preserveAspectRatio="none" filter={`url(#${skx})`}/></g>}
   {windows&&<g aria-hidden="true" data-existing-window-light={id} clipPath={`url(#${cx})`} opacity={windows.opacity} pointerEvents="none"><image href={source} width={ART_WIDTH} height={ART_HEIGHT} preserveAspectRatio="none" filter={`url(#${lx})`}/></g>}
  </svg>}
 </div>
}

// Optional neutral daytime variant cannot displace the original until decoded.
export function useOptionalSceneArt(preferred:string|null){
 const [decoded,Decoded]=useState<string|null>(null)
 useEffect(()=>{if(!preferred)return;let live=true
  const decode=()=>{const img=new Image();img.src=preferred;img.decode().then(()=>{if(live)Decoded(preferred)}).catch(()=>{})}
  decode();window.addEventListener("online",decode)
  return ()=>{live=false;window.removeEventListener("online",decode)}
 },[preferred])
 return preferred&&decoded===preferred?preferred:null
}
