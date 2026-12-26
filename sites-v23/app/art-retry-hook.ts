"use client"
// Shared React binding for the per-resource art retry coordinator
// (street-visibility.ts), for containers that render CSS var art but
// have no retry UI of their own: the home Scene (scenery) and the
// Workshop (workshop backdrop + legacy Motuan). Sprites keeps its own
// coordinator because it also drives ready/exhausted state for the
// trip gating. Returns committed attempts by URL; callers inject
// retryUrl(url,committed[url]??0) as a CSS variable so a retry URL is
// only rendered after it actually decodes. Exhausted rounds reopen on
// online/foreground return, exactly like Sprites.
import {useEffect,useRef,useState} from "react"
import {createArtRetryCoordinator,type ArtRetryCoordinator} from "./street-visibility"
export function useArtRetry(urls:string[]):Record<string,number>{
 const key=urls.join("|")
 const [committed,Committed]=useState<Record<string,number>>({})
 const coordinator=useRef<ArtRetryCoordinator|null>(null)
 const getCoordinator=()=>{
  if(!coordinator.current)coordinator.current=createArtRetryCoordinator({
   decode:url=>{const img=new Image();img.src=url;return img.decode()},
   schedule:(fn,ms)=>{window.setTimeout(fn,ms)},
   onCommit:(url,attempt)=>Committed(c=>({...c,[url]:attempt})),
  })
  return coordinator.current
 }
 useEffect(()=>{if(key)getCoordinator().ensure(key.split("|"))},[key])
 useEffect(()=>()=>{coordinator.current?.dispose();coordinator.current=null},[])
 useEffect(()=>{
  if(!key)return
  const retry=()=>{if(!document.hidden)getCoordinator().resetFailed(key.split("|"))}
  window.addEventListener("online",retry)
  document.addEventListener("visibilitychange",retry)
  return()=>{window.removeEventListener("online",retry);document.removeEventListener("visibilitychange",retry)}
 },[key])
 return committed
}
