"use client"
// Room day/night painting recovery. Reuse the existing bounded per-image
// decode coordinator instead of inventing a separate timer/retry engine.
import {useCallback,useEffect,useLayoutEffect,useRef,useState} from "react"
import {createArtRetryCoordinator,retryUrl,type ArtRetryCoordinator} from "./street-visibility"
type Picture={url:string;attempt:number}
type RoomBackdropState={ready:Record<string,number>;exhausted:Record<string,boolean>;last:Picture|null}
const empty=():RoomBackdropState=>({ready:{},exhausted:{},last:null})
function pictureFor(s:RoomBackdropState,url:string|null):Picture|null{
 return url&&s.ready[url]!==undefined?{url,attempt:s.ready[url]}:s.last
}
export function useRoomBackdrop(requested:string|null){
 const [state,State]=useState<RoomBackdropState>(empty)
 const desired=useRef(requested)
 const coordinator=useRef<ArtRetryCoordinator|null>(null)
 const getCoordinator=useCallback(()=>{
  if(!coordinator.current)coordinator.current=createArtRetryCoordinator({
   decode:url=>{const img=new Image();img.src=url;return img.decode()},
   schedule:(fn,ms)=>{window.setTimeout(fn,ms)},
   onCommit:()=>{},
   onReady:(url,attempt)=>State(s=>({
    ready:{...s.ready,[url]:attempt},exhausted:{...s.exhausted,[url]:false},
    last:desired.current===url?{url,attempt}:s.last
   })),
   onExhausted:url=>State(s=>({...s,exhausted:{...s.exhausted,[url]:true}}))
  })
  return coordinator.current
 },[])
 useEffect(()=>{
  desired.current=requested
  if(!requested)return
  getCoordinator().ensure([requested])
  // A previously decoded target can be displayed without loading a new
  // image. Remember it as the fallback if the next destination fails.
  const remember=window.setTimeout(()=>State(s=>{
   const attempt=s.ready[requested]
   if(desired.current!==requested||attempt===undefined||s.last?.url===requested&&s.last.attempt===attempt)return s
   return {...s,last:{url:requested,attempt}}
  }),0)
  return()=>window.clearTimeout(remember)
 },[requested,getCoordinator])
 useEffect(()=>()=>{coordinator.current?.dispose();coordinator.current=null},[])
 const retry=useCallback(()=>{
  if(!requested)return
  const c=getCoordinator()
  c.ensure([requested]);c.resetFailed([requested])
 },[requested,getCoordinator])
 useEffect(()=>{
  if(!requested)return
  const resume=()=>{if(!document.hidden)retry()}
  window.addEventListener("online",resume);document.addEventListener("visibilitychange",resume)
  return()=>{window.removeEventListener("online",resume);document.removeEventListener("visibilitychange",resume)}
 },[requested,retry])
 const picture=pictureFor(state,requested)
 const src=picture?retryUrl(picture.url,picture.attempt):null
 const activeSrc=useRef(src)
 useLayoutEffect(()=>{activeSrc.current=src},[src])
 // Usually the browser serves the exact successfully decoded URL from
 // cache. If the actual <img> still fails, invalidate it and wait for an
 // explicit recovery event; never spin a render-triggered retry loop.
 const actualError=(failedSrc:string|null)=>{
  if(!failedSrc||activeSrc.current!==failedSrc)return
  coordinator.current?.dispose();coordinator.current=null
  State({...empty(),exhausted:requested?{[requested]:true}:{}})
 }
 return {picture,src,
  waiting:!!requested&&picture?.url!==requested,exhausted:!!requested&&!!state.exhausted[requested],
  retry,actualError}
}
