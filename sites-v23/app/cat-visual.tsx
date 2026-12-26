"use client"
import {useEffect,useState,type CSSProperties} from "react"
import {catFrame,catInterval,type ArtCat,type CatAction} from "./cat-atlas"
/* eslint-disable @next/next/no-img-element -- local reviewed sprite atlas */
export function CatVisual({id,action="idle",alt,motion,className="",style,onError,direction="right"}:{id:ArtCat;action?:CatAction;alt:string;motion:boolean;className?:string;style?:CSSProperties;onError?:()=>void;direction?:"left"|"right"}){
 const [clock,Clock]=useState({key:"",tick:0})
 const key=id+":"+action,tick=clock.key===key?clock.tick:0
 const [reduced,Reduce]=useState(false)
 useEffect(()=>{
  const query=window.matchMedia("(prefers-reduced-motion: reduce)")
  const update=()=>Reduce(query.matches)
  update();query.addEventListener("change",update)
  return()=>query.removeEventListener("change",update)
 },[])
 const frames=catFrame(id,action,0,true).count
 useEffect(()=>{
  if(!motion||reduced||frames<=1)return
  const timer=window.setInterval(()=>{if(!document.hidden)Clock(t=>({key,tick:t.key===key?t.tick+1:1}))},catInterval(id,action))
  return()=>window.clearInterval(timer)
 },[id,action,key,motion,reduced,frames])
 const frame=catFrame(id,action,tick,motion&&!reduced)
 return <span role="img" aria-label={alt} data-cat={id} data-action={action} data-facing={direction} data-frame={frame.frame} className={`catVisual ${className}`} style={style}>
  <span className="catCell"><img src={frame.src} alt="" draggable={false} onError={onError} style={{left:-frame.col*100+"%",top:-frame.row*100+"%",height:frame.rows*100+"%"}}/></span>
 </span>
}
