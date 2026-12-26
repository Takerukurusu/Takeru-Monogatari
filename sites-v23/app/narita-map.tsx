"use client"

import {useEffect,useState,useSyncExternalStore} from "react"
import {HouseIcon,PlaneIcon,TrainIcon} from "./object-icons"
import Link from "next/link"
import {MusicPlayer} from "./music-player"
import {sceneEffect,seasonFor} from "./weather-logic"
import {useSky} from "./sky-hook"
import {useCompanion} from "./companion-store"
import {companionLabel,outdoorCompanion} from "./companion-logic"
import {SCENE_DESTINATIONS,sceneForTheme,validSceneMapArt,type SceneDestination,type SceneTheme} from "./map-logic"
import {MapCameraView} from "./map-camera-view"
import {sceneMapArt} from "./scene-map-art"

/* eslint-disable @next/next/no-img-element -- static reviewed map art and scene previews */
export default function NaritaMap({onReturnHome,onSelectScene,currentTheme,onResetScene}:{
 onReturnHome?:()=>void;onSelectScene?:(theme:SceneTheme)=>void;currentTheme?:number;onResetScene?:()=>void
}={}){
 const companion=outdoorCompanion(useCompanion())
 const [artFailed,ArtFailed]=useState(false)
  // Only UI prefs (sky/lang/weather) from mou5; never the save. Weather goes
  // through the same-origin useSky (/sky), honoring the user's sky setting.
  // Server snapshot is null = prefs not read yet, so a disabled sky setting
  // never triggers a first /sky request before mou5 is known.
  const prefsRaw = useSyncExternalStore<string | null>(() => () => {}, () => { try { return localStorage.getItem("mou5") || "{}" } catch { return "{}" } }, () => null)
  const prefs = (() => { try { const raw = JSON.parse(prefsRaw ?? "{}") as Record<string, unknown>; return { sky: typeof raw.sky === "boolean" ? raw.sky : true, lang: typeof raw.lang === "number" && [0, 1, 2].includes(raw.lang) ? raw.lang : 0, weather: typeof raw.weather === "number" && Number.isInteger(raw.weather) ? raw.weather : 0 } } catch { return { sky: true, lang: 0, weather: 0 } } })()
  const online = useSyncExternalStore((cb) => { window.addEventListener("online", cb); window.addEventListener("offline", cb); return () => { window.removeEventListener("online", cb); window.removeEventListener("offline", cb) } }, () => navigator.onLine, () => true)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const tick = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(tick) }, [])
  const ja = prefs.lang > 0
  const code = useSky(prefsRaw !== null && prefs.sky, now)
  const hour=(new Date(now).getUTCHours()+9)%24
  const tokyoMonth = Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Tokyo", month: "numeric" }).format(now))
  const season = ["秋", "春", "夏", "冬"][seasonFor(tokyoMonth)]
  const fx = sceneEffect(tokyoMonth, prefs.weather, code)
  const weatherLabel = prefsRaw === null
    ? (ja ? "天気読み込み中" : "天气读取中")
    : !prefs.sky
      ? (ja ? "天気連動オフ" : "天气联动已关闭")
      : code === null && prefs.weather === 0
        ? (!online ? (ja ? "オフライン" : "离线") : (ja ? "天気は現在取得できません" : "天气暂不可用"))
      : fx === 2 ? (ja ? "雨" : "雨") : fx === 4 ? (ja ? "雪" : "雪") : fx === 6 ? (ja ? "曇り" : "多云") : (ja ? "晴れ" : "晴")


 const label=(scene:SceneDestination)=>ja?scene.nameJa:scene.nameZh
 const art=validSceneMapArt(sceneMapArt)&&!artFailed?sceneMapArt:null
 const current=currentTheme===undefined?null:sceneForTheme(currentTheme)
 const destination=(scene:SceneDestination,overlay=false)=>{
  const pos=art?.anchors[scene.id]
  const common={className:overlay?"sceneMapPin sceneMapPin-"+scene.id:"sceneMapCard",style:overlay&&pos?{left:pos.x*100+"%",top:pos.y*100+"%"}:undefined,
   "aria-label":(ja?"移動：":"前往：")+label(scene),"aria-current":current?.id===scene.id?"location" as const:undefined}
  const Mark=scene.id==="station"?TrainIcon:scene.id==="airport"?PlaneIcon:scene.id==="residential"?HouseIcon:null
  const inside=overlay?<span>{Mark&&<Mark/>}{label(scene)}</span>:<><img src={scene.image} alt="" draggable={false}/><span>{label(scene)}</span></>
  return onSelectScene?<button key={scene.id} type="button" {...common} onClick={()=>onSelectScene(scene.theme)}>{inside}</button>:
   <Link key={scene.id} href={"/#scene-"+scene.id} {...common}>{inside}</Link>
 }
 return <section className="mapHud sceneMapHud" aria-label={ja?"成田マップ":"成田地图"}>
  <p className="sceneMapStatus">成田 · {season}{ja?"":"季"} · {weatherLabel}{companion? " · "+companionLabel(companion,ja):""}</p>
  {art&&<MapCameraView width={art.width} height={art.height} ja={ja}>
   <img className="sceneMapImage" src={art.src} alt={ja?"成田市の概略ピクセルマップ":"成田概览像素地图"} draggable={false} onError={()=>ArtFailed(true)}/>
   {(hour>=18||hour<6)&&<svg aria-hidden="true" viewBox="0 0 1600 1200" preserveAspectRatio="none"
    style={{position:"absolute",inset:0,width:"100%",height:"100%",pointerEvents:"none",background:"#06183777"}}>
    <path d="M157 638l85 32 60-29 42 13M140 726l83-13 81 64 121 34 85 131 100 13M388 557l115-33 60-74 102 15M525 536l152 41 128 50 119 61 83 20 123 95M268 726l43 12 76-46M626 874l61 57 109 5" stroke="#ffd782" strokeWidth="6" strokeDasharray="8 18" fill="none"/>
    <path d="M1321 427l43 216m-6-224 40 209m-18 282 23 116m-60-105 23 110" stroke="#fff0b2" strokeWidth="5" strokeDasharray="6 14" fill="none"/>
   </svg>}
   {SCENE_DESTINATIONS.map(scene=>destination(scene,true))}
  </MapCameraView>}
  <small>{ja?"行き先を選ぶとホームの風景が切り替わります。":"点击地点即可切换到对应主页场景。"}</small>
  {!art&&<div className="sceneMapCards">{SCENE_DESTINATIONS.map(scene=>destination(scene))}</div>}
  {onResetScene&&<button type="button" className="mapHudHome" onClick={onResetScene}>{ja?"通常の風景設定に戻す":"恢复原场景设置"}</button>}
  {!onReturnHome&&<MusicPlayer ja={ja}/>}
 </section>
}
