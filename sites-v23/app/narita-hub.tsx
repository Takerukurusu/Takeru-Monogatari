"use client"
import {useEffect,useRef,useState,type ReactNode} from "react"
import {Grid3X3} from "lucide-react"
import {Save,Settings,MapPin,CalendarPlus,Search} from "./hud-tool-icons"
import {Emblem} from "./Emblem"
import type {CompanionId} from "./companion-logic"
import {sceneClockPhase} from "./scene-lighting"
import {sceneChoice,titleForChoice,type SceneChoice} from "./scene-routing"
import {useOptionalSceneArt} from "./scene-season-art"
import "./narita-hub.css"
const background="/assets/narita-hub-panorama-v2.webp"
const hotspots=[
 {id:"soyora",x:10,y:45.7,cn:"そよら",jp:"そよら",ids:["soyora-narita-newtown"]},
 {id:"temple",x:53,y:36.8,cn:"新胜寺",jp:"新勝寺",ids:["naritasan-main-hall","omotesando"]},
 {id:"park",x:73,y:45.2,cn:"成田山公园",jp:"成田山公園",ids:["naritasan-park"]},
 {id:"airport",x:97,y:34.6,cn:"机场方向 ›",jp:"空港方面 ›",ids:["airport","terminal1-arrivals","narita-airport-t1-observation","higashi-narita-entrance","higashi-narita-concourse","higashi-narita-platform","higashi-narita-link-corridor"]},
 {id:"rail",x:43,y:53.8,cn:"JR · 京成",jp:"JR・京成",ids:["station","keisei-narita-platform"]},
 {id:"kozunomori",x:22,y:61.3,cn:"公津の杜",jp:"公津の杜",ids:["kozunomori-station-plaza"]},
 {id:"city-hall",x:66,y:59.8,cn:"市役所",jp:"市役所",ids:["narita-city-hall"]}
] as const
export function NaritaHub({profile,room,quickContent,ja,today,hour,suit,cat,motion,sprites,go,menu,select,map,quick,search,receipt,count,notice}:{
 profile:ReactNode;room:ReactNode;quickContent:ReactNode;ja:boolean;today:string;hour:number;suit:number;cat:CompanionId|null;motion:boolean;sprites:boolean;go:(v:number)=>void;menu:string[];select:(choice:Exclude<SceneChoice,null>)=>void;map:()=>void;quick:()=>void;search:()=>void;receipt:string;count:number;notice:"idle"|"loading"|"failed"
}){
 const l=(cn:string,jp:string)=>ja?jp:cn,phase=sceneClockPhase(hour),preferred=phase===1?"/assets/narita-hub-dawn-v1.webp":phase===2?background:phase===5?"/assets/narita-hub-night-v1.webp":"/assets/narita-hub-dusk-v1.webp"
 const image=useOptionalSceneArt(preferred)??background,[picker,Picker]=useState<string[]|null>(null),[all,All]=useState(false),[hidden,Hidden]=useState(false),dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const sync=()=>Hidden(document.hidden);sync();document.addEventListener("visibilitychange",sync);return()=>document.removeEventListener("visibilitychange",sync)},[])
 useEffect(()=>{if((picker||all)&&dialog.current&&!dialog.current.open)dialog.current.showModal()},[picker,all])
 function choose(id:string){const choice=sceneChoice(id);if(choice!==null)select(choice);Picker(null)}
 function close(){Picker(null);All(false)}
 const heroSuit=[0,1,2,3,4,5,6,7,9].includes(suit)?suit:0
 const heroSrc=heroSuit===9?"/walker-art/outfit9-rear-unified-v3.webp":`/walker-art/hero-outfit${heroSuit}-rear-idle-v1.webp`
 return <div className="home handheld hubHome" data-hub="true" data-phase={phase} data-suspend={hidden||!motion?"true":"false"}>
  <div className="hubPanorama" style={{backgroundImage:`url(${image})`}}>
   <div className="hubVeil"/>
   {hotspots.map(h=><button type="button" key={h.id} aria-haspopup={h.ids.length>1?"dialog":undefined} aria-expanded={h.ids.length>1?picker!==null:undefined} data-hub-hotspot={h.id} className={"hubHot "+h.id} style={{left:h.x+"%",top:h.y+"%"}} onClick={()=>h.ids.length===1?choose(h.ids[0]):Picker([...h.ids])}><span>{l(h.cn,h.jp)}</span><i/></button>)}
   {sprites&&<div data-hub-hero={heroSuit} className={"hubRearHero"+(heroSuit===9?" hubFemaleRear":"")} style={{backgroundImage:`url(${heroSrc})`}}/>}
   {sprites&&cat&&<div className="hubRearCat" data-hub-cat={cat} style={{backgroundImage:`url(/walker-art/${cat}-rear-idle-${cat==="rourou"?"v2":"v1"}.webp)`}}/>}
  </div>
  <div className="hubHud"><header className="hubHeader">{profile}<div className="hubMetric"><strong>{l("今日待办","今日の予定")} {count}</strong><small>{String(hour).padStart(2,"0")}{l("时","時")} JST</small></div><button type="button" aria-label={l("设置","設定")} onClick={()=>go(7)}><Settings/></button></header>
  <div className="hubUtility"><div className="hubCaption"><strong>{l("成田・我的世界","成田・私の世界")}</strong><small>{today.replaceAll("-",".")} · {l("真实地标","実在の街")}</small></div>
  <div className="hubSide"><button type="button" aria-label={l("存档中心","セーブ")} onClick={()=>go(13)}><Save/>{receipt}</button><button type="button" id="searchKey" aria-haspopup="dialog" aria-label={l("全局搜索","全体検索")} onClick={search}><Search/></button><button type="button" id="quickKey" aria-haspopup="dialog" aria-label={l("快速记录与近期安排","記録と予定")} onClick={quick}><CalendarPlus/></button></div></div></div>
  {notice!=="idle"&&<p role="status" className="hubNotice">{notice==="loading"?l("正在载入地点…","場所を読み込み中…"):l("地点载入失败，保留原场景，可重试。","読み込みに失敗しました。もう一度お試しください。")}</p>}
  <button type="button" id="mapKey" className="hubMap" aria-label={l("成田地图","成田マップ")} onClick={map}><MapPin/>{l("成田地图","成田マップ")}</button>
  <footer className="hubDock"><button type="button" className="quest" onClick={()=>go(1)}><Emblem i={1}/>{menu[1]}</button>{room}<button type="button" onClick={()=>go(5)}><Emblem i={5}/>{menu[5]}</button><button type="button" onClick={()=>go(6)}><Emblem i={6}/>{menu[6]}</button><button type="button" aria-haspopup="dialog" aria-expanded={all} onClick={()=>All(true)}><Grid3X3/>{l("全部","すべて")}</button></footer>
  {quickContent}
  {(picker||all)&&<dialog className="hubPicker" ref={dialog} aria-label={all?l("全部模块","すべての機能"):l("选择目的地","目的地を選択")} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget)close()}}><h3>{all?l("全部模块","すべての機能"):l("选择目的地","目的地を選択")}</h3><div className="hubPickerGrid">{all?menu.slice(1).map((label,i)=><button type="button" key={i} onClick={()=>{close();go(i+1)}}>{label}</button>):picker?.map(id=>{const choice=sceneChoice(id);if(choice===null)return null;const t=titleForChoice(choice,typeof choice==="number"?choice:0);return <button type="button" key={id} onClick={()=>choose(id)}>{ja?t.nameJa:t.nameZh}</button>})}</div><button type="button" className="gold" autoFocus onClick={close}>{l("返回","戻る")}</button></dialog>}
 </div>
}
