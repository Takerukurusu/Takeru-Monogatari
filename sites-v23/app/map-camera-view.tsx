"use client"
import {useEffect,useRef,useState,type ReactNode,type PointerEvent,type MouseEvent,type FocusEvent} from "react"
import {clampMapCamera,zoomMapCamera,panMapCamera,distance,midpoint,MAP_CAMERA_HOME,type MapCamera,type MapPoint} from "./map-camera"

export function MapCameraView({width,height,children,ja}:{width:number;height:number;children:ReactNode;ja:boolean}){
 const box=useRef<HTMLDivElement>(null),camera=useRef<MapCamera>(MAP_CAMERA_HOME),frame=useRef(0)
 const [view,View]=useState<MapCamera>(MAP_CAMERA_HOME)
 const downPin=useRef<HTMLElement|null>(null),tapPin=useRef<{element:HTMLElement;point:MapPoint;time:number}|null>(null)
 const pointers=useRef(new Map<number,MapPoint>()),ignored=useRef(new Set<number>()),start=useRef<MapPoint|null>(null),dragged=useRef(false),blockedUntil=useRef(0),lastTap=useRef<{time:number;point:MapPoint}|null>(null)
 const point=(e:{clientX:number;clientY:number}):MapPoint=>{const b=box.current!.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top}}
 const apply=(next:MapCamera)=>{camera.current=next;cancelAnimationFrame(frame.current);frame.current=requestAnimationFrame(()=>View(next))}
 const size=()=>({width:box.current?.clientWidth??0,height:box.current?.clientHeight??0})
 const zoom=(scale:number,p?:MapPoint)=>{const s=size(),c=p??{x:s.width/2,y:s.height/2};apply(zoomMapCamera(camera.current,scale,c,c,s))}
 useEffect(()=>{
  const el=box.current;if(!el)return
  const wheel=(e:WheelEvent)=>{const b=el.getBoundingClientRect(),p={x:e.clientX-b.left,y:e.clientY-b.top};const v=camera.current
   const next=zoomMapCamera(v,v.scale*Math.exp(-e.deltaY*.002),p,p,{width:el.clientWidth,height:el.clientHeight})
   if(next.scale===v.scale)return // let the page scroll at the zoom boundary
   e.preventDefault();camera.current=next;cancelAnimationFrame(frame.current);frame.current=requestAnimationFrame(()=>View(next))}
  el.addEventListener("wheel",wheel,{passive:false})
  const observer=new ResizeObserver(()=>{const next=clampMapCamera(camera.current,{width:el.clientWidth,height:el.clientHeight});camera.current=next;View(next)})
  observer.observe(el)
  return()=>{el.removeEventListener("wheel",wheel);observer.disconnect();cancelAnimationFrame(frame.current)}
 },[])
 function down(e:PointerEvent<HTMLDivElement>){
  if(e.pointerType==="mouse"&&e.button!==0)return
  tapPin.current=null
  if(pointers.current.size>=2||ignored.current.size){
   // Ignore extra fingers without allowing release/click to activate a landmark.
   ignored.current.add(e.pointerId);blockedUntil.current=performance.now()+400;lastTap.current=null
   try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}
   return
  }
  const p=point(e);pointers.current.set(e.pointerId,p)
  if(pointers.current.size===1){start.current=p;dragged.current=false;blockedUntil.current=0;downPin.current=(e.target as Element).closest<HTMLElement>(".sceneMapPin")}
  else {dragged.current=true;downPin.current=null;lastTap.current=null;for(const id of pointers.current.keys())try{e.currentTarget.setPointerCapture(id)}catch{}}
 }
 function move(e:PointerEvent<HTMLDivElement>){
  const old=pointers.current.get(e.pointerId);if(!old)return
  const p=point(e);const before=[...pointers.current.values()];pointers.current.set(e.pointerId,p)
  if(before.length===2){
   const after=[...pointers.current.values()],prev=distance(before[0],before[1]),next=distance(after[0],after[1])
   dragged.current=true;if(prev>0)apply(zoomMapCamera(camera.current,camera.current.scale*next/prev,midpoint(before[0],before[1]),midpoint(after[0],after[1]),size()))
  }else{
   if(!dragged.current&&start.current&&distance(start.current,p)>8){dragged.current=true;lastTap.current=null;try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}}
   if(dragged.current)apply(panMapCamera(camera.current,{x:p.x-old.x,y:p.y-old.y},size()))
  }
 }
 function finish(e:PointerEvent<HTMLDivElement>,cancel=false){
  if(ignored.current.delete(e.pointerId)){
   blockedUntil.current=performance.now()+400
   if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)
   return
  }
  if(!pointers.current.has(e.pointerId))return
  const p=point(e);pointers.current.delete(e.pointerId)
  if(dragged.current||cancel){blockedUntil.current=performance.now()+400;lastTap.current=null;tapPin.current=null}
  else if(!pointers.current.size&&downPin.current&&downPin.current===(e.target as Element).closest(".sceneMapPin")&&start.current&&distance(p,start.current)<=8){tapPin.current={element:downPin.current,point:p,time:performance.now()}}
  else if(!pointers.current.size&&!(e.target as Element).closest("button,a")){
   const t=performance.now(),previous=lastTap.current
   if(previous&&t-previous.time<300&&distance(p,previous.point)<24){zoom(camera.current.scale>1.05?1:2,p);lastTap.current=null;blockedUntil.current=t+400}
   else lastTap.current={time:t,point:p}
  }
  if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)
  if(!pointers.current.size){start.current=null;downPin.current=null;dragged.current=false}
 }
 function focusPin(e:FocusEvent<HTMLDivElement>){
  if(pointers.current.size||!(e.target instanceof HTMLElement)||!e.target.matches(".sceneMapPin"))return
  const a=e.target.getBoundingClientRect(),b=e.currentTarget.getBoundingClientRect()
  const x=a.left<b.left?b.left-a.left:a.right>b.right?b.right-a.right:0
  const y=a.top<b.top?b.top-a.top:a.bottom>b.bottom?b.bottom-a.bottom:0
  if(x||y)apply(panMapCamera(camera.current,{x,y},size()))
 }
 function clickGuard(e:MouseEvent<HTMLDivElement>){
  if(e.detail!==0&&(dragged.current||ignored.current.size>0||performance.now()<blockedUntil.current)){tapPin.current=null;e.preventDefault();e.stopPropagation();return}
  if(e.detail===0)return // keyboard/assistive activation, and the one forwarded click
  const tap=tapPin.current;tapPin.current=null
  // WebKit can retarget a compatibility click on a transformed pin to its
  // camera wrapper, even though both native pointer events hit the pin.
  // Recover only a stationary single-pointer tap confirmed on the same pin;
  // ordinary clicks on the actual pin, zoom, pan and keyboard are unchanged.
  if(tap&&box.current?.contains(tap.element)&&performance.now()-tap.time<=400&&distance(point(e),tap.point)<=8&&!(e.target as Element).closest(".sceneMapPin")){
   e.preventDefault();e.stopPropagation();tap.element.click()
  }
 }
 return <>
  <div ref={box} className="sceneMapCanvas" style={{aspectRatio:width/height}} onPointerDown={down} onPointerMove={move} onPointerUp={e=>finish(e)} onPointerCancel={e=>finish(e,true)} onLostPointerCapture={e=>{if(e.target===e.currentTarget)finish(e,true)}} onPointerLeave={e=>{if(!e.currentTarget.hasPointerCapture(e.pointerId))finish(e,true)}} onFocusCapture={focusPin} onClickCapture={clickGuard}>
   <div className="sceneMapTransform" style={{transform:`translate(${view.x}px,${view.y}px) scale(${view.scale})`,["--map-inv" as string]:1/view.scale}}>
    {children}
   </div>
  </div>
  <div className="sceneMapZoom" role="group" aria-label={ja?"地図の拡大縮小":"地图缩放"}>
   <button type="button" aria-label={ja?"縮小":"缩小"} disabled={view.scale<=1} onClick={()=>zoom(view.scale/1.35)}>−</button>
   <output aria-label={(ja?"現在の拡大率 ":"当前缩放 ")+view.scale.toFixed(1)+(ja?"倍":"×")}>{view.scale.toFixed(1)}×</output>
   <button type="button" aria-label={ja?"拡大":"放大"} disabled={view.scale>=3.5} onClick={()=>zoom(view.scale*1.35)}>＋</button>
   <button type="button" onClick={()=>apply(MAP_CAMERA_HOME)}>{ja?"全体に戻す":"恢复全图"}</button>
  </div>
 </>
}
