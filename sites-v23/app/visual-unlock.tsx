"use client"
import {useEffect,useRef,useState} from "react"
import type {L} from "./language"

// Only announce count increases attached to a confirmed local commit.
export function UnlockNotice({count,revision,local,l}:{count:number,revision:number,local:boolean,l:L}) {
 const previous=useRef({count,revision})
 const [newCount,show]=useState(0)
 useEffect(()=>{
   const old=previous.current
   previous.current={count,revision}
   if(local&&revision>old.revision&&count>old.count){
     const id=setTimeout(()=>show(count-old.count),0)
     const stop=setTimeout(()=>show(0),2600)
     return ()=>{clearTimeout(id);clearTimeout(stop)}
   }
   const reset=setTimeout(()=>show(0),0)
   return ()=>clearTimeout(reset)
 },[count,revision,local])
 return newCount>0&&local?<div className="vRising" role="status">✦ {l("新勋章","新しい勲章")} × {newCount}　{count}/9</div>:null
}
