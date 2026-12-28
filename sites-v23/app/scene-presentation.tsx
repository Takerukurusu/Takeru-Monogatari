"use client"
import "./walk-scene.css"
import {useLayoutEffect,useRef} from "react"
import {MapPin} from "./hud-tool-icons"
import {PlaneIcon,TrainIcon} from "./object-icons"
import {Scene,timeSlot} from "./widgets"
import {sceneClockPhase} from "./scene-lighting"
import {gradeForHour} from "./scene-climate"
import {SceneArtPlane} from "./scene-season-art"
import {SceneWalker} from "./scene-walker"
import type {CompanionId} from "./companion-logic"
import {useArtRetry} from "./art-retry-hook"
import {retryUrl} from "./street-visibility"
import {MapWeather} from "./map-weather"
import {walkPortals,portalTitle} from "./walk-portals"
import {newScene,sceneChoice,railTargets,allowsOutdoorWeather,titleForChoice,type NewSceneId,type SceneChoice,type LocationId} from "./scene-routing"
import {SceneLoadNotice,SceneEntryTitle,type SceneArrival} from "./scene-navigation"
/* eslint-disable @next/next/no-img-element -- reviewed local SVG sprites */
export function LocationLine({id,legacy,ja,today}:{id?:NewSceneId;legacy:number;ja:boolean;today:string}){
 const scene=newScene(id),t=titleForChoice(id??null,legacy),Mark=legacy===2?PlaneIcon:legacy===3?TrainIcon:MapPin
 return <small data-scene-location={t.id}>{scene?<img src={scene.icon} alt="" width={20} height={20} style={{verticalAlign:"middle",objectFit:"contain",imageRendering:"pixelated"}}/>:<Mark/>}{ja?t.nameJa:t.nameZh}{scene&&<span style={{color:"#e6bd62"}}> · {ja?"徒歩":"步行"}</span>}　{today.replaceAll("-",".")}</small>
}
export function WorldScene({id,theme,weather,month,hour,motion,arrival,ja,actor,wide,legacyWalker,onGarage,onSelect}:{id?:NewSceneId;theme:number;weather:number;month:number;hour:number;motion:boolean;arrival:SceneArrival|null;ja:boolean;wide:boolean;legacyWalker:boolean;onGarage:()=>void;onSelect?:(choice:Exclude<SceneChoice,null>)=>void;actor:{suit:number;cat:CompanionId|null;enabled:boolean;sound:boolean;volume:number}}){
 const scene=newScene(id), legacy=titleForChoice(null,timeSlot(theme,hour)).id
 const viewport=useRef<HTMLDivElement>(null)
 const onPortal=(target:LocationId)=>{const choice=sceneChoice(target);if(choice!==null)onSelect?.(choice)}
 useLayoutEffect(()=>{
  const node=viewport.current,home=node?.closest(".home") as HTMLElement|null
  if(!node||!home||wide)return
  const controls=home.querySelector<HTMLElement>(":scope > .controls")
  if(!controls)return
  const update=()=>{
   const frame=home.getBoundingClientRect(),hud=controls.getBoundingClientRect()
   // The art and Pixi use exactly the same viewport; let the landscape meet the actual HUD edge.
   const bottom=Math.max(0,Math.min(frame.height-180,frame.bottom-hud.top-8))
   node.style.setProperty("--walk-scene-bottom",bottom+"px")
  }
  const observer=new ResizeObserver(update)
  observer.observe(home);observer.observe(controls);update()
  return ()=>observer.disconnect()
 },[wide,id,legacy,legacyWalker])

 return <>{scene?<div ref={viewport} className="walkViewport" data-walk-wide={wide?"true":"false"}><NewSceneBackdrop id={scene.id} hour={hour} month={month} weather={weather} motion={motion} vertical={wide?.53:1}/><SceneWalker key={scene.id} id={scene.id} motion={motion} hour={hour} weather={weather} ja={ja} vertical={wide?.53:1} onPortal={onSelect?onPortal:undefined} {...actor}/></div>:legacyWalker?<div ref={viewport} className="walkViewport legacyWalkViewport" data-walk-wide={wide?"true":"false"}><Scene theme={theme} weather={weather} month={month} hour={hour} motion={motion} vertical={wide?.53:1}/><SceneWalker key={legacy} id={legacy} motion={motion} hour={hour} weather={weather} ja={ja} vertical={wide?.53:1} onGarage={onGarage} onPortal={onSelect?onPortal:undefined} {...actor}/></div>:<Scene theme={theme} weather={weather} month={month} hour={hour} motion={motion}/>}<SceneEntryTitle arrival={arrival} ja={ja} motion={motion}/></>
}
function NewSceneBackdrop({id,hour,month,weather,motion,vertical}:{id:NewSceneId;hour:number;month:number;weather:number;motion:boolean;vertical:number}){
 const scene=newScene(id)!,urls=[scene.image],retry=useArtRetry(urls),phase=sceneClockPhase(hour),outdoor=allowsOutdoorWeather(id)
 // Approved scene painting in native coordinate plane; no indoor rain/sun/sky overlay.
 const time=gradeForHour(phase,scene.weather),source=retryUrl(scene.image,retry[scene.image]??0)
 const precip=outdoor&&motion&&(weather===2||weather===4)
 return <div className="art walkArt" data-new-scene={id} data-light-phase={phase} data-weather-cover={scene.weather} data-precip={precip?"true":"false"}>
  <div style={{position:"absolute",inset:0,backgroundImage:`url(${source})`,backgroundPosition:`50% ${vertical*100}%`,backgroundSize:"cover",backgroundRepeat:"no-repeat"}}/>
  <SceneArtPlane id={id} source={source} month={month} time={time} renderBase vertical={vertical} motion={motion} rain={weather===2}/>
  {precip&&<MapWeather snow={weather===4}/>}
 </div>
}
export function SceneConnections({id,ja,onSelect,notice}:{id?:LocationId;ja:boolean;onSelect:(choice:Exclude<SceneChoice,null>)=>void;notice:"idle"|"loading"|"failed"}){
 if(!id)return null
 const walk=walkPortals(id),rail=newScene(id)?railTargets(id as NewSceneId):[],label=(target:LocationId)=>portalTitle(target,ja)
 function walkTo(target:LocationId,event:React.MouseEvent<HTMLButtonElement>){
  const home=event.currentTarget.closest(".home"),walker=home?.querySelector<HTMLElement>("[data-scene-walker]")
  if(walker){if(walker.dataset.walkerReady!=="true")return;event.currentTarget.closest("details")?.removeAttribute("open");walker.dispatchEvent(new CustomEvent("walker-portal-command",{detail:target}));return}
  const choice=sceneChoice(target);if(choice!==null)onSelect(choice)
 }
 if(!walk.length&&!rail.length&&notice==="idle")return null
 return <details key={id} data-scene-connections={id} style={{display:"block",background:"#07152edb",border:"1px solid #806337",padding:"2px 7px",margin:0,borderRadius:8}}>
  <summary style={{minHeight:44,fontSize:13,color:"#f5d78a"}}>{ja?"移動できる場所":"可到达地点"} · {walk.length+rail.length}　›</summary>
  <div style={{display:"grid",gap:5,paddingBottom:6}}>
  {walk.map(({target})=><button key={target} type="button" onClick={event=>walkTo(target,event)} style={{minHeight:44,fontSize:12,justifyContent:"flex-start",padding:"5px 8px",color:"#f5d78a",border:"1px solid #806337",borderRadius:6}} aria-label={(ja?"徒歩：":"步行：")+label(target)}>{ja?"徒歩":"步行"} · {label(target)}</button>)}
  {rail.length>0&&<small style={{color:"#e6bd62"}}>{ja?"京成線（ゲーム内・無料）":"京成铁路（游戏内 · 免费）"}</small>}
  {rail.map(({target,via})=><button key={target} type="button" onClick={()=>onSelect(target)} style={{minHeight:44,fontSize:12,justifyContent:"flex-start",padding:"5px 8px",color:"#f5d78a",border:"1px solid #806337",borderRadius:6,flexWrap:"wrap"}} aria-label={(ja?"京成で移動：":"乘京成：")+label(target)}>{label(target)}{via.length>0&&<small style={{color:"#c5b98f"}}>{ja?"経由":"经"} {via.map(label).join(" → ")}</small>}</button>)}
  <SceneLoadNotice notice={notice} ja={ja}/>
  </div>
 </details>
}
