"use client"
import {useEffect,useRef,useState} from "react"
import {RoomArtLayer} from "./room-art-layer"
import {reviewedRoomArtwork} from "./room-art-config"
import {canPlay,validRoomArtwork,type RoomArtwork} from "./room-art-logic"
/* eslint-disable @next/next/no-img-element -- local static WebP assets, no paid image service */

type RoomLabels={tabby?:string;angel?:string;caption?:string}
export function HomeRoom({ja,hour,today,motion=true,onClose,labels,art=reviewedRoomArtwork}:{ja:boolean;hour:number;today:string;motion?:boolean;onClose:()=>void;labels?:RoomLabels;art?:RoomArtwork}){
 const l=(cn:string,jp:string)=>ja?jp:cn
 const tabbyName=labels?.tabby||l("猫","猫"),angelName=labels?.angel||l("天使猫","天使の猫")
 const ref=useRef<HTMLDialogElement>(null)
 const [visitor,Visitor]=useState(false),[corner,Corner]=useState(false)
 const [playing,Playing]=useState(false),[step,Step]=useState(0),[pet,Pet]=useState<"tabby"|"angel"|"visitor"|null>(null)
 const stop=()=>{Playing(false);Step(0)}
 const toggleMemorial=()=>{stop();Pet(null);Corner(x=>!x)}
 const toggleVisitor=()=>{stop();Pet(null);Visitor(x=>!x)}
 const petCat=(cat:"tabby"|"angel"|"visitor")=>{stop();Pet(cat)}
 const togglePlay=()=>{if(playing){stop();return}if(canPlay(corner,visitor)){Pet(null);Step(0);Playing(true)}}
 useEffect(()=>{if(!pet)return;const id=window.setTimeout(()=>Pet(null),2200);return()=>window.clearTimeout(id)},[pet])
 useEffect(()=>{if(!playing)return;const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches
  const id=motion&&!reduced?window.setInterval(()=>{if(!document.hidden)Step(s=>s+1)},720):null
  const end=window.setTimeout(()=>{Playing(false);Step(0)},9000)
  return()=>{if(id!==null)window.clearInterval(id);window.clearTimeout(end)}
 },[playing,motion])
 useEffect(()=>{const el=ref.current;if(el&&!el.open)el.showModal();return()=>{if(el?.open)el.close()}},[])
 return <dialog ref={ref} aria-label={l("家里房间","自室")} onCancel={e=>{e.preventDefault();onClose()}} style={{width:"min(96vw,420px)",maxHeight:"88dvh",overflow:"auto",background:"#102342",color:"#f5d78a",border:"1px solid #806337",padding:12,margin:"auto"}}>
  <header style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12}}><h2>{l("家里 · 房间","家・自室")}</h2><button type="button" className="gold" onClick={onClose}>{l("返回","戻る")}</button></header>
  <RoomArtLayer art={art} hour={hour} today={today} angelVisible={corner} visitor={visitor} ja={ja} toggleMemorial={toggleMemorial} petCat={petCat} pet={pet} playing={playing} step={step} motion={motion}/>
  <div className="buttons"><button type="button" className="line" onClick={toggleMemorial} aria-expanded={corner}>{l("触碰骨灰盒","骨壺に触れる")}</button><button type="button" className="line" aria-pressed={visitor} onClick={toggleVisitor}>{l("让墨团来玩","墨団を呼ぶ")}</button></div>
  <div className="buttons"><button type="button" className="line" onClick={()=>petCat("tabby")}>{l("摸摸"+tabbyName,tabbyName+"をなでる")}</button>{corner&&<button type="button" className="line" onClick={()=>petCat("angel")}>{l("摸摸"+angelName,angelName+"に触れる")}</button>}</div>
  {canPlay(corner,visitor)&&<button type="button" className="gold" aria-pressed={playing} onClick={togglePlay}>{playing?l("休息一下","ひと休み"):l("三只猫一起玩","3匹で遊ぶ")}</button>}
  {playing?<p role="status">{l("三个小伙伴在榻榻米上追逐玩耍。","3匹が畳で仲良く遊んでいます。")}</p>:pet&&<p role="status">{pet==="tabby"?l("小猫抬起头，蹭蹭你的手。","猫が顔を上げ、手にすり寄る。"):pet==="angel"?l("天使猫轻轻回应你。","天使の猫がそっと応える。"):l("墨团开心地靠过来。","墨団がうれしそうに寄ってくる。")}</p>}
  {corner&&<section><h3>{labels?.angel?labels.angel+" · ":""}{l("回忆角","記念コーナー")}</h3>{labels?.caption&&<small>{labels.caption}</small>}<img src={art.memorial} alt={l("骨灰盒与双爪印纪念框","骨壺と足跡の記念額")} style={{display:"block",width:"min(100%,230px)",height:"auto",margin:"8px auto"}}/><p>{l("这是留给回忆的一角。","思い出を大切にする場所です。")}</p></section>}
  <small>{l("房间互动仅为画面，不自动改变任务、EXP 或存档。","室内の操作は演出のみ。タスク・EXP・セーブは変更しません。")}</small>
 </dialog>
}

export function HomeRoomEntry({ja,hour,today,motion}:{ja:boolean;hour:number;today:string;motion:boolean}){
 const [shown,Show]=useState(false)
 if(!validRoomArtwork(reviewedRoomArtwork))return null
 return <><button type="button" className="line" onClick={()=>Show(true)} style={{width:"auto",minHeight:44,padding:"4px 12px",border:"1px solid #806337",background:"#102342e8",color:"#f5d78a",marginTop:6}}>{ja?"自室":"回到房间"}</button>{shown&&<HomeRoom ja={ja} hour={hour} today={today} motion={motion} onClose={()=>Show(false)}/>}</>
}
