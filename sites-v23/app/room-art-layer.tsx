"use client"
import {useEffect,useState,type CSSProperties} from "react"
import {CatVisual} from "./cat-visual"
import {AngelVisual} from "./angel-visual"
import {CompanionAvatar} from "./companion-avatar"
import {calendarPixelDigits,playBox,playFacing,playBeat,roomPlayAction,roomCalendar,roomMood,validRoomArtwork,type ArtBox,type RoomArtwork} from "./room-art-logic"
const pos=(b:ArtBox):CSSProperties=>({position:"absolute",left:b.x*100+"%",top:b.y*100+"%",width:b.w*100+"%",height:b.h*100+"%"})
/* eslint-disable @next/next/no-img-element -- static local WebP artwork, no paid image service */
export function RoomArtLayer({art,hour,today,tabbyHome,angelVisible,visitor,ja,toggleMemorial,petCat,pet,playing,step,motion,onCalendar,onMusic,onRest}:{onCalendar?:()=>void;onMusic?:()=>void;onRest?:()=>void;art:RoomArtwork;hour:number;today:string;tabbyHome:boolean;angelVisible:boolean;visitor:boolean;ja:boolean;toggleMemorial:()=>void;petCat:(cat:"tabby"|"angel"|"visitor")=>void;pet:"tabby"|"angel"|"visitor"|null;playing:boolean;step:number;motion:boolean}){
 const [failed,Fail]=useState(false)
 const [angelRest,AngelRest]=useState(false)
 useEffect(()=>{const reset=window.setTimeout(()=>AngelRest(false),0);if(!angelVisible||!motion||roomMood(hour)!=="night"||playing||pet==="angel")return()=>clearTimeout(reset);const timer=window.setTimeout(()=>AngelRest(true),12000);return()=>{clearTimeout(reset);clearTimeout(timer)}},[angelVisible,motion,hour,playing,pet])
 const fail=()=>Fail(true)
 if(!validRoomArtwork(art)||failed)return <p role="status">{ja?"部屋の美術素材を読み込めません。再度お試しください。":"房间美术素材暂未加载；请稍后再试。"}</p>
 const mood=roomMood(hour),night=mood==="night",date=roomCalendar(today)
 const background=night?art.night:art.day
 const awake=pet==="tabby"||playing
 const active=[...(tabbyHome?[0]:[]),...(angelVisible?[1]:[]),...(visitor?[2]:[])]
 const paw=playing&&playBeat(step)==="paw"
 const tabbyAction=pet==="tabby"?"interact":playing?roomPlayAction(step,0,active):mood==="day"?"idle":"rest"
 const angelAction=pet==="angel"?"interact":playing?roomPlayAction(step,1,active):angelRest?"rest":"idle"
 const visitorAction=pet==="visitor"?"interact":playing?roomPlayAction(step,2,active):night?"rest":"idle"
 const moving=playing&&motion
 // Keep visual box size constant throughout each chase, including paw beats.
 const tabbyBox=playing?playBox(step,0,{w:.20,h:.11}):awake||mood==="day"?art.tabbyBox:art.napBox,angelBox=playing?playBox(step,1,art.angelBox):art.angelBox,visitorBox=playing?playBox(step,2,art.visitorBox):art.visitorBox
 const hit=(box:ArtBox,cat:"tabby"|"angel"|"visitor",label:string)=> <button aria-label={label} type="button" className={moving?"roomCatMove":""} onClick={()=>petCat(cat)} style={{...pos(box),minWidth:44,minHeight:44,zIndex:3,border:0,background:"transparent",padding:0,boxShadow:"none",cursor:"pointer"}}/>
 return <div style={{position:"relative",width:`min(100%, ${art.aspect*58}dvh)`,margin:"0 auto",aspectRatio:art.aspect,background:"#07152e",overflow:"hidden",isolation:"isolate",border:"1px solid #806337"}} aria-label={ja?"自室":"我的房间"}>
  <style>{`.roomCatMove{transition:left .62s ease,top .62s ease,width .28s ease,height .28s ease}
@keyframes roomCatPet{0%,100%{transform:translateY(0)}45%{transform:translateY(-5%) rotate(-2deg)}}
.roomVisitor[data-ground]::before{content:"";position:absolute;inset:80% 2% -4% 6%;background:radial-gradient(ellipse closest-side,#20101cdc 8%,#28131a91 54%,transparent)}
.roomVisitor[data-ground="rest"]::before{inset:71% -6% -5% -4%}
.roomCatPet{animation:roomCatPet .65s ease 2}
@media(prefers-reduced-motion:reduce){.roomCatMove{transition:none!important}.roomCatPet{animation:none!important}}`}</style>
  <img src={background} alt={ja?"和室の背景":"和室场景"} onError={fail} draggable={false} style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"fill",margin:0,maxWidth:"none"}}/>
  {date&&<svg role="img" aria-label={today} viewBox="0 0 1152 2048" preserveAspectRatio="none" className="roomCalendarInk">
   {/* The blank paper is part of the existing room art. Transform the ink
       to the same right-wall plane; never place an opaque rectangle on it. */}
   <g transform="matrix(1 -.55 0 1 820 504)" fill={night?"#4a322c":"#674732"} fontFamily="monospace" textAnchor="middle" fontWeight="700">
    <rect x="2" y="0" width="64" height="26" fill={night?"#59382e":"#a1533a"}/>
    <path d={calendarPixelDigits(date.month,26,3,4)} fill={night?"#f6d49f":"#fff0c7"}/>
    <text x="53" y="20" fontSize="16" fill={night?"#f6d49f":"#fff0c7"}>月</text>
    <path d={calendarPixelDigits(date.day,34,33,8)} fill={night?"#36251f":"#422c22"}/>
    <path d="M6 79H62" stroke={night?"#594034":"#916342"} strokeWidth="3"/>
    <text x="34" y="101" fontSize="19">{(ja?["日","月","火","水","木","金","土"]:["日","一","二","三","四","五","六"])[new Date(today+"T00:00:00Z").getUTCDay()]}</text>
    <path d="M12 110H56 M12 117H56" opacity=".5" stroke={night?"#594034":"#916342"} strokeWidth="2"/>
   </g>
  </svg>}
  {tabbyHome&&<CatVisual id="rourou" action={tabbyAction} direction={moving&&!paw?playFacing(step,0):"right"} motion={motion} className={moving?"roomCatMove":""} style={{...pos(tabbyBox),pointerEvents:"none"}} alt={ja?"茶トラ猫":"棕虎斑猫"} onError={fail}/>}
  {angelVisible&&<AngelVisual action={angelAction} direction={moving&&!paw?playFacing(step,1):"right"} motion={motion} className={`${moving?"roomCatMove":""} ${motion?"angelManifestation":""}`} style={{...pos(angelBox),opacity:1,pointerEvents:"none"}} alt={ja?"天使の猫":"天使猫"} onError={fail}/>}
  {visitor&&<div data-ground={playing?undefined:visitorAction} className={`roomVisitor ${moving?"roomCatMove":motion&&pet==="visitor"?"roomCatPet":""}`} style={{...pos(visitorBox),filter:night?"brightness(.84) sepia(.22)":undefined,display:"grid",placeItems:"center",pointerEvents:"none"}}><CompanionAvatar id="motuan" state="idle" action={visitorAction} direction={moving?playFacing(step,2):"right"} motion={motion} ja={ja}/></div>}
  {tabbyHome&&hit(tabbyBox,"tabby",ja?"茶トラ猫をなでる":"摸摸棕虎斑猫")}
  {angelVisible&&hit(angelBox,"angel",ja?"天使の猫に触れる":"摸摸天使猫")}
  {visitor&&hit(visitorBox,"visitor",ja?"墨団をなでる":"摸摸墨团")}
  {onCalendar&&<button aria-label={ja?"壁のカレンダーで予定を見る":"点击挂历查看日程"} type="button" onClick={onCalendar} style={{...pos(art.calendarBox),zIndex:1,minWidth:44,minHeight:44,border:0,background:"transparent"}}/>}
  {onMusic&&<button aria-label={ja?"音楽コーナー":"点击音乐角"} type="button" onClick={onMusic} style={{...pos({x:.69,y:.35,w:.29,h:.16}),zIndex:1,minWidth:44,minHeight:44,border:0,background:"transparent"}}/>}
  {onRest&&<button aria-label={ja?"休息コーナー":"点击休息区"} type="button" onClick={onRest} style={{...pos({x:.54,y:.72,w:.44,h:.22}),zIndex:1,minWidth:44,minHeight:44,border:0,background:"transparent"}}/>}
  {/* The room art already depicts the urn. The separate large memorial art appears in the detail panel, not on top of it. */}
  <button aria-label={ja?"骨壺に触れる":"点击骨灰盒，呼唤天使猫"} aria-pressed={angelVisible} type="button" onClick={toggleMemorial} style={{...pos(art.memorialBox),minWidth:44,minHeight:44,zIndex:4,border:0,background:"transparent",padding:0,boxShadow:"none",cursor:"pointer"}}/>
 </div>
}

