"use client"
import {useState,type CSSProperties} from "react"
import {companionSideArt} from "./room-art-config"
import {AngelVisual} from "./angel-visual"
import {CompanionAvatar} from "./companion-avatar"
import {playBox,roomCalendar,roomMood,validRoomArtwork,type ArtBox,type RoomArtwork} from "./room-art-logic"
const pos=(b:ArtBox):CSSProperties=>({position:"absolute",left:b.x*100+"%",top:b.y*100+"%",width:b.w*100+"%",height:b.h*100+"%"})
/* eslint-disable @next/next/no-img-element -- static local WebP artwork, no paid image service */
function Sprite({src,box,alt,opacity=1,onError,playing=false,pet=false}:{src:string;box:ArtBox;alt:string;opacity?:number;onError:()=>void;playing?:boolean;pet?:boolean}){
 return <img className={playing?"roomCatMove":pet?"roomCatPet":undefined} src={src} alt={alt} onError={onError} draggable={false} style={{...pos(box),opacity,objectFit:"contain",pointerEvents:"none",margin:0,maxWidth:"none",filter:"none"}}/>
}
export function RoomArtLayer({art,hour,today,tabbyHome,angelVisible,visitor,ja,toggleMemorial,petCat,pet,playing,step,motion,onCalendar,onMusic,onRest}:{onCalendar?:()=>void;onMusic?:()=>void;onRest?:()=>void;art:RoomArtwork;hour:number;today:string;tabbyHome:boolean;angelVisible:boolean;visitor:boolean;ja:boolean;toggleMemorial:()=>void;petCat:(cat:"tabby"|"angel"|"visitor")=>void;pet:"tabby"|"angel"|"visitor"|null;playing:boolean;step:number;motion:boolean}){
 const [failed,Fail]=useState(false)
 const fail=()=>Fail(true)
 if(!validRoomArtwork(art)||failed)return <p role="status">{ja?"部屋の美術素材を読み込めません。再度お試しください。":"房间美术素材暂未加载；请稍后再试。"}</p>
 const mood=roomMood(hour),night=mood==="night",date=roomCalendar(today)
 const background=night?art.night:art.day
 const awake=pet==="tabby"||playing,tabby=playing&&motion?companionSideArt.tabby:awake?art.tabby:mood==="night"?art.tabbyCurled:mood==="nap"?art.tabbyNap:art.tabby
 const moving=playing&&motion
 const tabbyBox=playing?playBox(step,0,motion?{w:.16,h:.072}:art.tabbyBox):awake||mood==="day"?art.tabbyBox:art.napBox,angelBox=playing?playBox(step,1,art.angelBox):art.angelBox,visitorBox=playing?playBox(step,2,art.visitorBox):art.visitorBox
 const hit=(box:ArtBox,cat:"tabby"|"angel"|"visitor",label:string)=> <button aria-label={label} type="button" onClick={()=>petCat(cat)} style={{...pos(box),minWidth:44,minHeight:44,zIndex:3,border:0,background:"transparent",padding:0,boxShadow:"none",cursor:"pointer"}}/>
 return <div style={{position:"relative",width:`min(100%, ${art.aspect*58}dvh)`,margin:"0 auto",aspectRatio:art.aspect,background:"#07152e",overflow:"hidden",isolation:"isolate",border:"1px solid #806337"}} aria-label={ja?"自室":"我的房间"}>
  <style>{`.roomCatMove{transition:left .62s ease,top .62s ease}
@keyframes roomCatPet{0%,100%{transform:translateY(0)}45%{transform:translateY(-5%) rotate(-2deg)}}
.roomCatPet{animation:roomCatPet .65s ease 2}
@media(prefers-reduced-motion:reduce){.roomCatMove{transition:none!important}.roomCatPet{animation:none!important}}`}</style>
  <img src={background} alt={ja?"和室の背景":"和室场景"} onError={fail} draggable={false} style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"fill",margin:0,maxWidth:"none"}}/>
  {date&&<div aria-label={today} style={{...pos(art.calendarBox),transform:"skewY(-29deg)",display:"flex",flexDirection:"column",justifyContent:"center",alignItems:"center",gap:0,color:night?"#c9ae84":"#725638",fontFamily:"monospace",fontWeight:700,fontSize:"clamp(7px,1.4vw,10px)",lineHeight:1.1,pointerEvents:"none"}}><span>{date.month}</span><strong style={{fontSize:"1.6em",color:"inherit"}}>{date.day}</strong></div>}
  {tabbyHome&&<Sprite src={tabby} box={tabbyBox} alt={ja?"茶トラ猫":"棕虎斑猫"} onError={fail} playing={moving} pet={motion&&pet==="tabby"}/>}
  {angelVisible&&<AngelVisual src={art.angel} motion={motion} className={`${moving?"roomCatMove":motion&&pet==="angel"?"roomCatPet":""} ${motion?"angelManifestation":""}`} style={{...pos(angelBox),opacity:1,pointerEvents:"none"}} alt={ja?"天使の猫":"天使猫"} onError={fail}/>}
  {visitor&&<div className={`roomVisitor ${moving?"roomCatMove":motion&&pet==="visitor"?"roomCatPet":""}`} style={{...pos(visitorBox),display:"grid",placeItems:"center",pointerEvents:"none"}}><CompanionAvatar id="motuan" state="idle" motion={motion} ja={ja}/></div>}
  {!playing&&tabbyHome&&hit(tabbyBox,"tabby",ja?"茶トラ猫をなでる":"摸摸棕虎斑猫")}
  {!playing&&angelVisible&&hit(angelBox,"angel",ja?"天使の猫に触れる":"摸摸天使猫")}
  {!playing&&visitor&&hit(visitorBox,"visitor",ja?"墨団をなでる":"摸摸墨团")}
  {onCalendar&&<button aria-label={ja?"壁のカレンダーで予定を見る":"点击挂历查看日程"} type="button" onClick={onCalendar} style={{...pos(art.calendarBox),zIndex:1,minWidth:44,minHeight:44,border:0,background:"transparent"}}/>}
  {onMusic&&<button aria-label={ja?"音楽コーナー":"点击音乐角"} type="button" onClick={onMusic} style={{...pos({x:.69,y:.35,w:.29,h:.16}),zIndex:1,minWidth:44,minHeight:44,border:0,background:"transparent"}}/>}
  {onRest&&<button aria-label={ja?"休息コーナー":"点击休息区"} type="button" onClick={onRest} style={{...pos({x:.54,y:.72,w:.44,h:.22}),zIndex:1,minWidth:44,minHeight:44,border:0,background:"transparent"}}/>}
  {/* The room art already depicts the urn. The separate large memorial art appears in the detail panel, not on top of it. */}
  <button aria-label={ja?"骨壺に触れる":"点击骨灰盒，呼唤天使猫"} aria-pressed={angelVisible} type="button" onClick={toggleMemorial} style={{...pos(art.memorialBox),minWidth:44,minHeight:44,zIndex:4,border:0,background:"transparent",padding:0,boxShadow:"none",cursor:"pointer"}}/>
 </div>
}
