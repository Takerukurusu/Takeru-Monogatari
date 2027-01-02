"use client"
import {useEffect,useRef,useState,type ReactNode} from "react"
import {HouseIcon,PawIcon,HeadphonesIcon} from "./object-icons"
import {RoomArtLayer} from "./room-art-layer"
import {reviewedRoomArtwork} from "./room-art-config"
import {roomPlayCount,validRoomArtwork,type RoomArtwork} from "./room-art-logic"
import {COMPANIONS,companionLabel,outdoorCompanion,type CompanionId} from "./companion-logic"
import {dispatchCompanion,useCompanion} from "./companion-store"
/* eslint-disable @next/next/no-img-element -- local static WebP assets, no paid image service */

type RoomQuickLinks={calendar:()=>void;music:()=>void;evening:(close:()=>void)=>ReactNode}
type RoomLabels={tabby?:string;angel?:string;caption?:string}
export function HomeRoom({ja,hour,today,weather=0,motion=true,onClose,labels,quick,art=reviewedRoomArtwork}:{ja:boolean;hour:number;today:string;weather?:number;motion?:boolean;onClose:()=>void;labels?:RoomLabels;quick?:RoomQuickLinks;art?:RoomArtwork}){
 const l=(cn:string,jp:string)=>ja?jp:cn
 const tabbyName=labels?.tabby||l("棕虎斑猫","茶トラ猫"),angelName=labels?.angel||l("天使猫","天使の猫")
 const name=(id:CompanionId)=>id==="rourou"?tabbyName:id==="ruanruan"?angelName:companionLabel(id,ja)
 const ref=useRef<HTMLDialogElement>(null)
 const backRef=useRef<HTMLButtonElement>(null)
 const pickerRef=useRef<HTMLButtonElement>(null)
 const [corner,Corner]=useState(false),[picker,Picker]=useState(false),[rest,Rest]=useState(false)
 const companion=useCompanion(),outside=outdoorCompanion(companion),tabbyHome=outside!=="rourou",angelHome=outside!=="ruanruan",visitorHome=outside!=="motuan"
 // The memorial detail state must not decide whether a companion is physically at home.
 const angelVisible=angelHome,visitorVisible=visitorHome,visibleCount=roomPlayCount(tabbyHome,angelVisible,visitorVisible),canChase=visibleCount>=2
 const [playing,Playing]=useState(false),[step,Step]=useState(0),[pet,Pet]=useState<"tabby"|"angel"|"visitor"|null>(null),[petN,PetN]=useState(0)
 const stop=()=>{Playing(false);Step(0)}
 const toggleMemorial=()=>{stop();Pet(null);Corner(x=>!x)}
 const petCat=(cat:"tabby"|"angel"|"visitor")=>{stop();Pet(cat);PetN(n=>n+1)}
 const togglePlay=()=>{if(playing){stop();return}if(canChase){Pet(null);Step(0);Playing(true)}}
 const calendar=quick?()=>{onClose();quick.calendar()}:undefined
 const music=quick?()=>{onClose();quick.music()}:undefined
 const restNow=quick?()=>{stop();Pet(null);Rest(v=>!v)}:undefined
 const choose=(id:CompanionId)=>{stop();Pet(null);dispatchCompanion({kind:"take",id});Picker(false);pickerRef.current?.focus()}
 const returnHome=()=>{stop();Pet(null);dispatchCompanion({kind:"return"});Picker(false);pickerRef.current?.focus()}
 useEffect(()=>{if(!pet)return;const id=window.setTimeout(()=>Pet(null),2200);return()=>window.clearTimeout(id)},[pet,petN])
 // Keep the original wall-clock play limit even if motion preferences change.
 useEffect(()=>{if(!playing||!canChase)return
  const deadline=performance.now()+11600
  const finish=()=>{Playing(false);Step(0)}
  const end=window.setTimeout(finish,11600)
  const checkDeadline=()=>{if(!document.hidden&&performance.now()>=deadline)finish()}
  document.addEventListener("visibilitychange",checkDeadline)
  return()=>{window.clearTimeout(end);document.removeEventListener("visibilitychange",checkDeadline)}
 },[playing,canChase])
 useEffect(()=>{if(!playing||!canChase||!motion)return
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)")
  let id:number|null=null
  const pause=()=>{if(id!==null){window.clearInterval(id);id=null}}
  const sync=()=>{if(document.hidden||reduced.matches){pause();return}
   if(id===null)id=window.setInterval(()=>{if(!document.hidden&&!reduced.matches)Step(s=>s+1)},720)
  }
  reduced.addEventListener("change",sync)
  document.addEventListener("visibilitychange",sync)
  sync()
  return()=>{pause();reduced.removeEventListener("change",sync);document.removeEventListener("visibilitychange",sync)}
 },[playing,motion,canChase])
 useEffect(()=>{const el=ref.current;if(el&&!el.open){el.showModal();backRef.current?.focus()}return()=>{if(el?.open)el.close()}},[])
 return <dialog ref={ref} id="room-dialog" className="roomHud" aria-labelledby="room-dialog-title" onCancel={e=>{e.preventDefault();onClose()}} style={{width:"min(96vw,420px)",maxHeight:"88dvh",overflow:"auto",background:"#102342",color:"#f5d78a",border:"1px solid #806337",padding:12,margin:"auto"}}>
  <header style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12}}><h2 id="room-dialog-title">{l("家里 · 房间","家・自室")}</h2><button ref={backRef} type="button" className="gold" onClick={onClose}>{l("返回","戻る")}</button></header>
  <RoomArtLayer art={art} hour={hour} today={today} weather={weather} tabbyHome={tabbyHome} angelVisible={angelVisible} visitor={visitorVisible} ja={ja} toggleMemorial={toggleMemorial} memorialOpen={corner} petCat={petCat} pet={pet} playing={playing&&canChase} step={step} motion={motion} onCalendar={calendar} onMusic={music} onRest={restNow}/>
  <div className="buttons"><button type="button" className="line" onClick={toggleMemorial} aria-expanded={corner} aria-controls="room-memorial">{l("触碰骨灰盒","骨壺に触れる")}</button><button type="button" className="line" disabled={!visitorHome} onClick={()=>petCat("visitor")} style={{gap:3}}>{visitorHome&&<span style={{display:"flex"}}><PawIcon/></span>}{visitorHome?l("摸摸墨团","墨団をなでる"):l("墨团正在同行","墨団は同行中")}</button></div>
  <div className="buttons"><button type="button" className="line" disabled={!tabbyHome} onClick={()=>petCat("tabby")}>{tabbyHome?l("摸摸"+tabbyName,tabbyName+"をなでる"):l(tabbyName+"正在同行",tabbyName+"は同行中")}</button><button type="button" className="line" disabled={!angelHome} onClick={()=>petCat("angel")}>{angelHome?l("摸摸"+angelName,angelName+"に触れる"):l(angelName+"正在同行",angelName+"は同行中")}</button></div>
  {canChase&&<button type="button" className="gold" aria-pressed={playing} onClick={togglePlay}>{playing?l("休息一下","ひと休み"):visibleCount===3?l("三只猫一起玩","3匹で遊ぶ"):l("两只猫一起玩","2匹で遊ぶ")}</button>}
  {playing&&canChase?<p role="status">{visibleCount===3?l("三个小伙伴在榻榻米上追逐玩耍。","3匹が畳で仲良く遊んでいます。"):l("留在家的小伙伴正在追逐玩耍。","自宅の仲間が仲良く遊んでいます。")}</p>:pet&&<p role="status">{pet==="tabby"?l("小猫抬起头，蹭蹭你的手。","猫が顔を上げ、手にすり寄る。"):pet==="angel"?l("天使猫轻轻回应你。","天使の猫がそっと応える。"):l("墨团开心地靠过来。","墨団がうれしそうに寄ってくる。")}</p>}
  <section><button ref={pickerRef} type="button" className="gold" aria-expanded={picker} aria-controls="room-picker" onClick={()=>Picker(v=>!v)}>{l("伙伴跟随","仲間の同行")}</button><small>{outside?l(name(outside)+"正在外出，另外两位留在家。",name(outside)+"は同行中。残り2匹は自宅。"):l("三位伙伴都在家。","3匹とも自宅にいます。")}</small>
   {picker&&<div id="room-picker"><div className="chips">{COMPANIONS.map(id=><button key={id} type="button" aria-pressed={outside===id} onClick={()=>choose(id)}>{name(id)}</button>)}</div>{outside&&<button type="button" className="line" onClick={returnHome}>{l("带同行伙伴回家","同行の仲間と帰宅")}</button>}</div>}</section>
  {quick&&<section><h3>{l("房间设施","室内の設備")}</h3><div className="chips"><button type="button" onClick={calendar}>{l("挂历 · 日程","カレンダー・予定")}</button><button type="button" onClick={music} style={{gap:3,paddingInline:6}}><HeadphonesIcon/>{l("音乐角","音楽コーナー")}</button><button type="button" aria-expanded={rest} aria-controls="room-rest" onClick={restNow}>{l("休息区","休息コーナー")}</button></div>{rest&&<div id="room-rest">{quick.evening(onClose)}</div>}</section>}
  {corner&&<section id="room-memorial"><h3>{labels?.angel?labels.angel+" · ":""}{l("回忆角","記念コーナー")}</h3>{labels?.caption&&<small>{labels.caption}</small>}<img src={art.memorial} alt={l("骨灰盒与双爪印纪念框","骨壺と足跡の記念額")} style={{display:"block",width:"min(100%,230px)",height:"auto",margin:"8px auto"}}/><p>{angelHome?l("这是留给回忆的一角。","思い出を大切にする場所です。"):l("天使猫正在陪你外出，回家后就能在这里见到他。","天使の猫は同行中。帰宅するとここで会えます。")}</p></section>}
  <small>{l("房间互动仅为画面，不自动改变任务、EXP 或存档。","室内の操作は演出のみ。タスク・EXP・セーブは変更しません。")}</small>
 </dialog>
}

export function HomeRoomEntry({ja,hour,today,weather=0,motion,labels,quick,shown:shownProp,onShownChange}:{ja:boolean;hour:number;today:string;weather?:number;motion:boolean;labels?:RoomLabels;quick?:RoomQuickLinks;shown?:boolean;onShownChange?:(shown:boolean)=>void}){
 const [ownShown,OwnShow]=useState(false),shown=shownProp??ownShown
 const Show=(next:boolean)=>{OwnShow(next);onShownChange?.(next)}
 const entryRef=useRef<HTMLButtonElement>(null)
 const close=()=>{Show(false);requestAnimationFrame(()=>entryRef.current?.focus())}
 if(!validRoomArtwork(reviewedRoomArtwork))return null
 return <>{!shown&&<button ref={entryRef} type="button" className="roomEntry" aria-haspopup="dialog" aria-expanded={shown} aria-controls="room-dialog" onClick={()=>Show(true)}><HouseIcon/>{ja?"自室":"回到房间"}</button>}{shown&&<HomeRoom ja={ja} hour={hour} today={today} weather={weather} motion={motion} labels={labels} quick={quick} onClose={close}/>}</>
}
