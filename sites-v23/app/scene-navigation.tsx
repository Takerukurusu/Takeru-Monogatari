"use client"
import {useCallback,useEffect,useRef,useState} from "react"
import {SceneLoadCoordinator,TITLE_DURATION,titleForChoice,sceneChoice,type SceneChoice} from "./scene-routing"
export type SceneArrival={choice:Exclude<SceneChoice,null>;sequence:number}
async function decodeScene(src:string){
 const img=new Image(),timeoutMs=8000
 let timer:ReturnType<typeof setTimeout>|undefined
 try{img.src=src;await Promise.race([img.decode(),new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(Error("image timeout")),timeoutMs)})]);if(!img.naturalWidth)throw Error("empty image")}
 finally{if(timer!==undefined)clearTimeout(timer)}
}
export function useSceneNavigation(){
 const [choice,setChoice]=useState<SceneChoice>(null),[arrival,setArrival]=useState<SceneArrival|null>(null),[notice,setNotice]=useState<"idle"|"loading"|"failed">("idle")
 const coordinator=useRef(new SceneLoadCoordinator())
 useEffect(()=>{const current=coordinator.current;return ()=>current.cancel()},[])
 useEffect(()=>{if(!arrival)return;const timer=setTimeout(()=>setArrival(null),TITLE_DURATION);return ()=>clearTimeout(timer)},[arrival])
 const cancel=useCallback(()=>{coordinator.current.cancel();setNotice("idle")},[])
 const restore=useCallback((next:SceneChoice)=>{
  cancel();setArrival(null)
  if(next===null){setChoice(null);return}
  setNotice("loading")
  void coordinator.current.select(next,decodeScene).then(result=>{
   if(result.kind==="ready"){setChoice(result.choice);setNotice("idle")}
   else if(result.kind==="failed")setNotice("failed")
  })
 },[cancel])
 const restoreHash=useCallback(()=>{if(location.hash.startsWith("#scene-")){const next=sceneChoice(location.hash.slice(7));if(next!==null)restore(next);window.history.replaceState(null,"",location.pathname+location.search)}},[restore])
 async function select(next:Exclude<SceneChoice,null>,done?:()=>void){
  if(next===choice){cancel();done?.();return}
  setNotice("loading")
  const result=await coordinator.current.select(next,decodeScene)
  if(result.kind==="stale")return
  if(result.kind==="failed"){setNotice("failed");return}
  setChoice(result.choice);setArrival(result);setNotice("idle");done?.()
 }
 return {choice,arrival,notice,restore,restoreHash,select,cancel}
}
// Title is only created by a successful explicit user route, not a save reload.
export function SceneEntryTitle({arrival,ja,motion}:{arrival:SceneArrival|null;ja:boolean;motion:boolean}){
 if(!arrival)return null
 const t=titleForChoice(arrival.choice,typeof arrival.choice==="number"?arrival.choice:0)
 return <div key={arrival.sequence} data-scene-arrival={t.id} aria-live="polite" style={{position:"absolute",zIndex:20,left:0,right:0,top:"41%",padding:"15px 17px 18px",background:"linear-gradient(90deg,#07152e2e,#07152eeb 22%,#07152eeb 78%,#07152e2e)",textAlign:"center",pointerEvents:"none",animation:motion?"mouSceneArrival 1.55s ease both":"none",color:"#f5d78a"}}>
  <style>{`@keyframes mouSceneArrival{0%{opacity:0;transform:translateY(7px)}15%,76%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(-4px)}}@media(prefers-reduced-motion:reduce){[data-scene-arrival]{animation:none!important;transform:none!important}}`}</style>
  <div style={{fontSize:11,letterSpacing:4,color:"#e6bd62"}}>{ja?"到着":"抵达"}</div><div aria-hidden style={{height:1,width:"72%",margin:"8px auto",background:"linear-gradient(90deg,transparent,#e6bd62 30%,#e6bd62 70%,transparent)"}}/>
  <strong style={{display:"block",fontSize:"clamp(20px,6.5vw,32px)",lineHeight:1.24,fontWeight:900,margin:"6px auto",maxWidth:"90%",overflowWrap:"anywhere"}}>{ja?t.nameJa:t.nameZh}</strong>
  {!ja&&t.nameZh!==t.nameJa&&<small style={{display:"block",color:"#e0c781"}}>{t.nameJa}</small>}<small style={{display:"block",fontSize:10,letterSpacing:1.8,color:"#e6bd62",marginTop:8}}>{t.nameEn}</small>
 </div>
}
export function SceneLoadNotice({notice,ja}:{notice:"idle"|"loading"|"failed";ja:boolean}){return notice!=="idle"?<small role="status" style={{display:"block",color:"#f5d78a",margin:"6px 0"}}>{notice==="loading"?(ja?"風景を読込中…":"正在载入地点…"):(ja?"読込に失敗しました。元の場所を保持します。":"地点载入失败，保留原场景，可重试。")}</small>:null}
