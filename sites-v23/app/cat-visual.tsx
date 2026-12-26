"use client"
import {useEffect,useState,type CSSProperties} from "react"
import {catFrame,catInterval,type ArtCat,type CatAction} from "./cat-atlas"
import {catClockKey,resetCatClock,advanceCatClock} from "./cat-clock"
/* eslint-disable @next/next/no-img-element -- local reviewed sprite atlas */
export function CatVisual({id,action="idle",alt,motion,className="",style,onError,onLoad,direction="right"}:{id:ArtCat;action?:CatAction;alt:string;motion:boolean;className?:string;style?:CSSProperties;onError?:()=>void;onLoad?:()=>void;direction?:"left"|"right"}){
 const [reduced,Reduce]=useState(false)
 useEffect(()=>{
  const query=window.matchMedia("(prefers-reduced-motion: reduce)")
  const update=()=>Reduce(query.matches)
  update();query.addEventListener("change",update)
  return()=>query.removeEventListener("change",update)
 },[])
 const frames=catFrame(id,action,0,true).count
 const playing=motion&&!reduced&&frames>1
 const key=catClockKey(id,action,playing)
 const [clock,Clock]=useState(()=>resetCatClock(key))
 // Reset during the prop change's render, not after an animation frame has
 // painted. Conditional state adjustment keeps the existing image DOM and src.
 if(clock.key!==key)Clock(resetCatClock(key,clock))
 const tick=clock.key===key?clock.tick:0
 const generation=clock.generation
 useEffect(()=>{
  if(!playing)return
  const timer=window.setInterval(()=>{if(!document.hidden)Clock(t=>advanceCatClock(t,key,generation))},catInterval(id,action))
  return()=>window.clearInterval(timer)
 },[id,action,key,playing,generation])
 const frame=catFrame(id,action,tick,playing)
 return <span role="img" aria-label={alt} data-cat={id} data-action={action} data-facing={direction} data-frame={frame.frame} className={`catVisual ${className}`} style={style}>
  <span className="catCell"><img src={frame.src} alt="" draggable={false} onError={onError} onLoad={onLoad} style={{left:-frame.col*100+"%",top:-frame.row*100+"%",height:frame.rows*100+"%"}}/></span>
 </span>
}
