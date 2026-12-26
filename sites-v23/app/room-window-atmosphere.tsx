"use client"
import {useEffect,useId,useRef} from "react"
import {roomAtmosphere} from "./room-atmosphere-logic"
export function RoomWindowAtmosphere({hour,weather,motion}:{hour:number;weather:number;motion:boolean}){
 const clip=useId(),host=useRef<HTMLDivElement>(null)
 const light=roomAtmosphere(hour,weather)
 useEffect(()=>{
  const el=host.current;if(!el)return
  const sync=()=>el.toggleAttribute("data-atmosphere-paused",document.hidden)
  sync();document.addEventListener("visibilitychange",sync)
  return()=>document.removeEventListener("visibilitychange",sync)
 },[])
 // Glass panes only, aligned to the existing 1152×2048 day/night painting.
 // Avoid the curtains, window frame, furniture, pet areas and HUD.
 const panes="M0 356L18 348L20 414L0 421Z M48 332L103 308L104 392L49 412Z M0 464L22 454L30 716L0 733Z M50 449L106 425L110 677L52 705Z"
 return <div ref={host} aria-hidden="true" className="roomWindowAtmosphere" data-room-weather={light.condition} data-motion={motion?"true":"false"} style={{position:"absolute",inset:0,pointerEvents:"none"}}>
  <style>{`
.roomWindowAtmosphere .roomWindowGlow{position:absolute;inset:0;pointer-events:none}
.roomWindowAtmosphere[data-motion="true"]:not([data-atmosphere-paused]) .roomWindowGlow{transition:opacity 1.6s ease-in-out}
.roomWindowAtmosphere .roomWindowGlass{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.roomWindowAtmosphere[data-motion="true"] .roomRainStreaks{animation:roomRainGlass 2.8s linear infinite}
.roomWindowAtmosphere[data-atmosphere-paused] .roomRainStreaks{animation-play-state:paused}
@keyframes roomRainGlass{0%{transform:translateY(-12px)}100%{transform:translateY(12px)}}
@media(prefers-reduced-motion:reduce){.roomWindowAtmosphere .roomWindowGlow{transition:none!important}.roomWindowAtmosphere .roomRainStreaks{animation:none!important}}
`}</style>
  <div className="roomWindowGlow" style={{opacity:light.cool,background:"radial-gradient(ellipse 44% 38% at 0 39%,#aadfff,transparent)"}}/>
  <div className="roomWindowGlow" style={{opacity:light.warm,background:"radial-gradient(ellipse 47% 39% at 0 39%,#ff9e34,transparent)"}}/>
  {light.tint>0&&<svg className="roomWindowGlass" viewBox="0 0 1152 2048" preserveAspectRatio="none" aria-hidden="true">
   <defs><clipPath id={clip}><path d={panes}/></clipPath></defs>
   <g clipPath={`url(#${clip})`}>
    <path d={panes} fill={light.rain?"#294b72":"#465a70"} opacity={light.tint}/>
    {light.rain&&<g shapeRendering="crispEdges" fill="none" stroke="#d1e9ff" strokeLinecap="square" opacity=".68">
      <path className="roomRainStreaks" strokeWidth="3" d="M8 347v30m6 127v34m-6 89v24m52-270v24m20-33v25m15 40v29m-40 40v34m28 10v32m-11 57v29m30-95v25m-83-32v26m-7 100v28"/>
      <path strokeWidth="3" opacity=".75" d="M67 342v12m26 39v17m-31 83v15m35 70v19m-40 46v23M11 643v17"/>
    </g>}
   </g>
  </svg>}
 </div>
}
