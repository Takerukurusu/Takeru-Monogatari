"use client"
import {useEffect,useId,useState,type CSSProperties} from "react"
import {useRoomBackdrop} from "./room-backdrop-hook"
import {CatVisual} from "./cat-visual"
import {AngelVisual} from "./angel-visual"
import {RoomMusicScreen} from "./music-player"
import {RoomWindowAtmosphere} from "./room-window-atmosphere"
import {CompanionAvatar} from "./companion-avatar"
import {calendarPixelDigits,playBox,playFacing,playBeat,roomPlayAction,roomCalendar,roomMood,validRoomArtwork,type ArtBox,type RoomArtwork} from "./room-art-logic"
const pos=(b:ArtBox):CSSProperties=>({position:"absolute",left:b.x*100+"%",top:b.y*100+"%",width:b.w*100+"%",height:b.h*100+"%"})
/* eslint-disable @next/next/no-img-element -- static local WebP artwork, no paid image service */
export function RoomArtLayer({art,hour,today,weather=0,tabbyHome,angelVisible,visitor,ja,toggleMemorial,memorialOpen=false,petCat,pet,playing,step,motion,onCalendar,onMusic,onRest}:{onCalendar?:()=>void;onMusic?:()=>void;onRest?:()=>void;art:RoomArtwork;hour:number;today:string;weather?:number;tabbyHome:boolean;angelVisible:boolean;visitor:boolean;ja:boolean;toggleMemorial:()=>void;memorialOpen?:boolean;petCat:(cat:"tabby"|"angel"|"visitor")=>void;pet:"tabby"|"angel"|"visitor"|null;playing:boolean;step:number;motion:boolean}){
 const paper=useId()
 const [angelRest,AngelRest]=useState(false)
 const [catFailures,CatFailures]=useState({tabby:false,angel:false})
 const spriteStatus=(cat:"tabby"|"angel",bad:boolean)=>CatFailures(s=>s[cat]===bad?s:{...s,[cat]:bad})
 useEffect(()=>{const reset=window.setTimeout(()=>AngelRest(false),0);if(!angelVisible||!motion||roomMood(hour)!=="night"||playing||pet==="angel")return()=>clearTimeout(reset);const timer=window.setTimeout(()=>AngelRest(true),12000);return()=>{clearTimeout(reset);clearTimeout(timer)}},[angelVisible,motion,hour,playing,pet])
 const valid=validRoomArtwork(art),mood=roomMood(hour),date=roomCalendar(today)
 const requested=valid?(mood==="night"?art.night:art.day):null
 const backdrop=useRoomBackdrop(requested)
 if(!valid)return <p role="status">{ja?"部屋の美術素材を読み込めません。再度お試しください。":"房间美术素材暂未加载；请稍后再试。"}</p>
 const status=backdrop.waiting?<div role="status" style={{margin:"4px 0"}}>
  <small>{backdrop.exhausted?(ja?"部屋の背景を読み込めませんでした。":"房间素材暂未加载。"):(ja?"部屋の背景を読み込んでいます…":"正在加载房间素材…")}</small>
  {backdrop.exhausted&&<button type="button" className="line" onClick={backdrop.retry}>{ja?"背景を再試行":"重试房间素材"}</button>}
 </div>:null
 if(!backdrop.picture||!backdrop.src)return status
 const background=backdrop.picture.url,night=background===art.night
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
 return <>{status}<div style={{position:"relative",width:`min(100%, ${art.aspect*58}dvh)`,margin:"0 auto",aspectRatio:art.aspect,background:"#07152e",overflow:"hidden",isolation:"isolate",border:"1px solid #806337"}} role="group" aria-label={ja?"自室":"我的房间"}>
  <style>{`.roomCatMove{transition:left .62s ease,top .62s ease,width .28s ease,height .28s ease}
.vShell:has(.mouMusic[data-playing="true"]) .roomAmbience::after{content:"";position:absolute;left:74.2%;top:38.9%;width:.8%;aspect-ratio:1;background:#ffe594;box-shadow:0 0 4px #ffa631}
.roomAmbience .roomSteam{height:auto;stroke-width:2.3;position:absolute;left:53.7%;bottom:43%;width:4%;opacity:0}
@media(prefers-reduced-motion:no-preference){
 .roomSteam{animation:roomSteamRise 10s ease-out infinite}
 @keyframes roomSteamRise{0%{opacity:0;transform:translateY(18%)}10%{opacity:.40}32%,100%{opacity:0;transform:translate(14%,-54%)}}
}
@keyframes roomCatPet{0%,100%{transform:translateY(0)}45%{transform:translateY(-5%) rotate(-2deg)}}
.roomVisitor[data-ground]::before{content:"";position:absolute;inset:80% 2% -4% 6%;background:radial-gradient(ellipse closest-side,#20101cdc 8%,#28131a91 54%,transparent)}
.roomVisitor[data-ground="rest"]::before{inset:71% -6% -5% -4%}
.roomCatPet{animation:roomCatPet .65s ease 2}
@media(prefers-reduced-motion:reduce){.roomCatMove{transition:none!important}.roomCatPet{animation:none!important}}`}</style>
  <img key={backdrop.src} src={backdrop.src} alt={ja?"和室の背景":"和室场景"} onError={()=>backdrop.actualError(backdrop.src)} draggable={false} style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"fill",margin:0,maxWidth:"none"}}/>
  {/* Same desk plane as the pink 初級 book in both original backgrounds. */}
  {(background==="/home/home-room-day.webp"||background==="/home/home-room-night.webp")&&
   <svg viewBox="0 0 160 128" aria-hidden="true" style={{...pos({x:445/1152,y:1103/2048,w:160/1152,h:128/2048}),pointerEvents:"none",textShadow:"none"}} preserveAspectRatio="none">
    <defs><filter id={paper}><feGaussianBlur stdDeviation=".63"/></filter></defs>
    <g shapeRendering="crispEdges" filter={`url(#${paper})`} transform="rotate(2 80 60)">
     <g strokeLinejoin="round" stroke="#251324" strokeWidth="2">
      <path fill="#10091c" opacity=".55" d="M2 69l70-54 85 53-70 51z"/>
      <path fill={night?"#ac7653":"#f6d8af"} d="M85 99l69-47v11l-69 51z"/>
      <path fill={night?"#a4541b":"#d58818"} d="M4 53l81 49v12L4 65z"/>
      <path fill={night?"#deb02e":"#f5bb2d"} d="M4 53L73 2l81 50-69 51z"/>
     </g>
     <path stroke="#6e3825" opacity=".6" strokeWidth="1.6" d="M87 107l66-49M8 62l75 47"/>
     <g transform="matrix(.69 -.51 .6 .37 4 53)" fill="#42262a" fontFamily="sans-serif" fontWeight="900" lang="ja">
      <path fill="#eed49c" d="M2 2h96v3H2zM2 5h2v109H2z"/>
      <text x="8" y="29" fontSize="14">できる日本語</text>
      <text x="8" y="49" fontSize="14">初中級</text>
      <text x="54" y="49" fontSize="11">A2–B1</text>
      <text x="9" y="65" fontSize="10">本冊　第２版</text>
      <path d="M2 114Q73 116 99 21V134H2Z"/>
      <path stroke={night?"#e4b663":"#f5dfb0"} strokeWidth="4" fill="none" d="M15 132l15-15 15 15m-9-20 18 18 19-19 20 20m-44-28 9 9 29-29-10-10m-5 23 24 24M84 65l11 11m-8-24 10 10M65 132l9-9 9 9"/>
     </g>
    </g>
   </svg>}
  {date&&<svg role="img" aria-label={(ja?"カレンダー ":"挂历 ")+today} viewBox="0 0 1152 2048" preserveAspectRatio="none" className="roomCalendarInk">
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
  {/* Coordinates belong to the two original room paintings only. */}
  {(background==="/home/home-room-day.webp"||background==="/home/home-room-night.webp")&&
   <div aria-hidden="true" className="roomAmbience" style={{position:"absolute",inset:0,pointerEvents:"none"}}>
    <RoomWindowAtmosphere hour={hour} weather={weather} motion={motion}/>
    {motion&&date&&["12","01","02"].includes(date.month)&&
     <svg className="roomSteam" viewBox="0 0 24 36" fill="none" stroke="#fff4de" strokeLinecap="round">
      <path d="M10 34C17 24 2 21 10 9M16 27C21 20 10 14 17 3"/>
     </svg>}
   </div>}
  {tabbyHome&&<CatVisual id="rourou" action={tabbyAction} direction={moving&&!paw?playFacing(step,0):"right"} motion={motion} className={moving?"roomCatMove":""} style={{...pos(tabbyBox),pointerEvents:"none"}} alt={ja?"茶トラ猫":"棕虎斑猫"} onError={()=>spriteStatus("tabby",true)} onLoad={()=>spriteStatus("tabby",false)}/>}
  {angelVisible&&<AngelVisual action={angelAction} direction={moving&&!paw?playFacing(step,1):"right"} motion={motion} className={`${moving?"roomCatMove":""} ${motion?"angelManifestation":""}`} style={{...pos(angelBox),opacity:1,pointerEvents:"none"}} alt={ja?"天使の猫":"天使猫"} onError={()=>spriteStatus("angel",true)} onLoad={()=>spriteStatus("angel",false)}/>}
  {visitor&&<div data-ground={playing?undefined:visitorAction} className={`roomVisitor ${moving?"roomCatMove":motion&&pet==="visitor"?"roomCatPet":""}`} style={{...pos(visitorBox),filter:night?"brightness(.84) sepia(.22)":undefined,display:"grid",placeItems:"center",pointerEvents:"none"}}><CompanionAvatar id="motuan" state="idle" action={visitorAction} direction={moving?playFacing(step,2):"right"} motion={motion} ja={ja}/></div>}
  {tabbyHome&&hit(tabbyBox,"tabby",ja?"茶トラ猫をなでる":"摸摸棕虎斑猫")}
  {angelVisible&&hit(angelBox,"angel",ja?"天使の猫に触れる":"摸摸天使猫")}
  {visitor&&hit(visitorBox,"visitor",ja?"墨団をなでる":"摸摸墨团")}
  {onCalendar&&<button aria-label={ja?"壁のカレンダーで予定を見る":"点击挂历查看日程"} type="button" onClick={onCalendar} style={{...pos(art.calendarBox),zIndex:1,minWidth:44,minHeight:44,border:0,background:"transparent"}}/>}
  {onMusic&&<button aria-label={ja?"音楽コーナー":"点击音乐角"} type="button" onClick={onMusic} style={{...pos({x:.69,y:.35,w:.29,h:.16}),zIndex:1,minWidth:44,minHeight:44,border:0,background:"transparent"}}/>}
  {(background==="/home/home-room-day.webp"||background==="/home/home-room-night.webp")&&<RoomMusicScreen/>}
  {onRest&&<button aria-label={ja?"休息コーナー":"点击休息区"} type="button" onClick={onRest} style={{...pos({x:.54,y:.72,w:.44,h:.22}),zIndex:1,minWidth:44,minHeight:44,border:0,background:"transparent"}}/>}
  {/* The room art already depicts the urn. The separate large memorial art appears in the detail panel, not on top of it. */}
  <button aria-label={ja?"骨壺に触れる":"点击骨灰盒，查看纪念角"} aria-expanded={memorialOpen} type="button" onClick={toggleMemorial} style={{...pos(art.memorialBox),minWidth:44,minHeight:44,zIndex:4,border:0,background:"transparent",padding:0,boxShadow:"none",cursor:"pointer"}}/>
 </div>{(tabbyHome&&catFailures.tabby||angelVisible&&catFailures.angel)&&<small role="status">{ja?"仲間の画像の一部を読み込めません。室内の操作は可能です。":"部分伙伴素材暂未加载，房间设施仍可用。"}</small>}</>
}
