"use client"
import {useEffect,useRef,useState} from "react"
import type {WalkerOptions} from "./walk-scene-runtime"
import {driveAllowed} from "./drive-zone"
import {walkPortals,portalTitle} from "./walk-portals"
import {sceneCover} from "./scene-climate"
import type {LocationId} from "./scene-routing"
export function SceneWalker({enabled,onGarage,onPortal,...options}:WalkerOptions&{enabled:boolean;onGarage?:()=>void;onPortal?:(id:LocationId)=>void}){
 const host=useRef<HTMLDivElement>(null),vehicleButton=useRef<HTMLButtonElement>(null),live=useRef(options),[failure,Failure]=useState(""),[menu,Menu]=useState(false),[vehicleMode,VehicleMode]=useState("walk"),[ready,Ready]=useState(false)
 const {id,suit,cat,ja,vertical}=options,key=id+":"+suit+":"+cat,drive=driveAllowed(id)&&!!onGarage
 const riding=vehicleMode==="ride",busy=["approach","mount","dismount"].includes(vehicleMode)
 const portalCallback=useRef(onPortal)
 useEffect(()=>{portalCallback.current=onPortal},[onPortal])
 const [portalCover,PortalCover]=useState<ReturnType<typeof sceneCover>>(null)
 useEffect(()=>{const node=host.current;if(!enabled||!node)return;const resize=()=>PortalCover(sceneCover(node.clientWidth,node.clientHeight,vertical));const observer=new ResizeObserver(resize);observer.observe(node);resize();return()=>observer.disconnect()},[enabled,id,vertical])
 const portals=walkPortals(id)
 function requestPortal(target:LocationId){host.current?.dispatchEvent(new CustomEvent("walker-portal-command",{detail:target}))}

 function command(detail:string){host.current?.dispatchEvent(new CustomEvent("walker-vehicle-command",{detail}))}
 useEffect(()=>{live.current=options;host.current?.dispatchEvent(new Event("walker-options"))},[options])
 useEffect(()=>{if(!enabled||!host.current)return;const node=host.current,abort=new AbortController();let release:(()=>void)|undefined;Menu(false);VehicleMode("walk");Ready(false)
  const arrived=()=>Menu(true),mode=(e:Event)=>VehicleMode(String((e as CustomEvent).detail||"walk"))
  const reachPortal=(e:Event)=>{const target=(e as CustomEvent<LocationId>).detail;if(!abort.signal.aborted&&walkPortals(id).some(p=>p.target===target))portalCallback.current?.(target)}
  node.addEventListener("walker-vehicle-ready",arrived);node.addEventListener("walker-vehicle-mode",mode);node.addEventListener("walker-portal-arrive",reachPortal)
  void import("./walk-scene-runtime").then(m=>m.createSceneWalker(node,()=>live.current,abort.signal)).then(fn=>{release=fn;if(abort.signal.aborted)fn();else{Failure("");Ready(true)}}).catch(()=>{if(!abort.signal.aborted)Failure(key)})
  return ()=>{abort.abort();release?.();node.removeEventListener("walker-vehicle-ready",arrived);node.removeEventListener("walker-vehicle-mode",mode);node.removeEventListener("walker-portal-arrive",reachPortal);node.replaceChildren()}
 },[id,suit,cat,key,enabled])
 if(!enabled)return null
 return <><div ref={host} data-scene-walker={id} role="img" aria-label={ja?"徒歩の人物と仲間":"步行人物与伙伴"} style={{position:"absolute",inset:0,zIndex:0,pointerEvents:"none",overflow:"hidden"}}/>
 {ready&&!menu&&vehicleMode==="walk"&&onPortal&&portalCover&&portals.map(({target,point})=>{
 const x=portalCover.left+point.x*portalCover.scale,y=portalCover.top+point.y*portalCover.scale
 const width=portalCover.width+portalCover.left*2
 if(x<18||x>width-18||y<45)return null
 return <button key={target} type="button" className="walkerPortal" style={{left:x,top:y}} data-walk-portal={target} aria-label={(ja?"徒歩で移動：":"走到出口：")+portalTitle(target,ja)} onClick={()=>requestPortal(target)}><span>{portalTitle(target,ja)} ›</span><i aria-hidden="true"/></button>
 })}
 {drive&&ready&&<button ref={vehicleButton} type="button" className="walkerVehicleTarget" tabIndex={menu?-1:undefined} style={menu?{pointerEvents:"none"}:undefined} aria-haspopup={riding||busy?undefined:"dialog"} aria-expanded={riding||busy?undefined:menu} aria-controls={riding||busy?undefined:`walker-vehicle-menu-${id}`} aria-disabled={busy||undefined} onClick={()=>{if(menu||busy)return;command(riding?"park":"approach")}} aria-label={riding?(ja?"停車して降りる":"停车下车"):(ja?"バイクに近づく":"靠近摩托车")}>{riding?(ja?"停車・降車":"停车下车"):(ja?"バイク":"摩托车")}</button>}
 {drive&&menu&&<div className="walkerVehicleMenu" id={`walker-vehicle-menu-${id}`} role="dialog" aria-modal="true" onKeyDown={e=>{if(e.key==="Escape"){Menu(false);command("cancel");vehicleButton.current?.focus()}else if(e.key==="Tab"){const items=[...e.currentTarget.querySelectorAll("button")];if(!items.length)return;const first=items[0],last=items[items.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}}} aria-label={ja?"バイク操作":"摩托车操作"}><strong>{ja?"バイク":"摩托车"}</strong><button type="button" autoFocus onClick={()=>{Menu(false);command("ride");vehicleButton.current?.focus()}}>{ja?"乗る（無料）":"上车骑行 · 免费"}</button><button type="button" onClick={()=>{Menu(false);command("cancel");onGarage?.()}}>{ja?"ガレージへ":"去车库"}</button><button type="button" onClick={()=>{Menu(false);command("cancel");vehicleButton.current?.focus()}}>{ja?"戻る":"取消"}</button></div>}
 {failure===key&&<small role="status" style={{position:"absolute",left:14,top:"35%",color:"#f5d78a",zIndex:2,pointerEvents:"none"}}>{ja?"歩行素材を読み込めませんでした":"步行素材暂未载入"}</small>}</>
}
