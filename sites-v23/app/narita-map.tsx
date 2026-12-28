"use client"

import {useEffect,useRef,useState,useSyncExternalStore} from "react"
import {ChevronLeft} from "lucide-react"
import Link from "next/link"
import {MusicPlayer} from "./music-player"
import {sceneEffect,seasonFor} from "./weather-logic"
import {useSky} from "./sky-hook"
import {useCompanion} from "./companion-store"
import {companionLabel,outdoorCompanion} from "./companion-logic"
import {SCENE_DESTINATIONS,sceneForTheme,validSceneMapArt,type SceneDestination} from "./map-logic"
import {MapCameraView} from "./map-camera-view"
import {sceneMapArt} from "./scene-map-art"
import {MapWeather} from "./map-weather"
import {MapLandmarkIcon} from "./map-landmark-icon"
import {NEW_SCENES,type SceneChoice,type NewSceneId} from "./scene-routing"
import {SceneLoadNotice} from "./scene-navigation"

/* eslint-disable @next/next/no-img-element -- static reviewed map art and scene previews */
export default function NaritaMap({onReturnHome,onSelectScene,currentTheme,currentSceneId,onResetScene,notice="idle"}:{
 onReturnHome?:()=>void;onSelectScene?:(choice:Exclude<SceneChoice,null>)=>void;currentTheme?:number;currentSceneId?:NewSceneId;onResetScene?:()=>void;notice?:"idle"|"loading"|"failed"
}={}){
 const companion=outdoorCompanion(useCompanion())
 const [artFailed,ArtFailed]=useState(false)
 const [backup,setBackup]=useState<string>()
 const [broken,setBroken]=useState(false)
  // Only UI prefs (sky/lang/weather) from mou5; never the save. Weather goes
  // through the same-origin useSky (/sky), honoring the user's sky setting.
  // Server snapshot is null = prefs not read yet, so a disabled sky setting
  // never triggers a first /sky request before mou5 is known.
  const prefsRaw = useSyncExternalStore<string | null>(() => () => {}, () => { try { return localStorage.getItem("mou5") || "{}" } catch { return "{}" } }, () => null)
  const prefs = (() => { try { const raw = JSON.parse(prefsRaw ?? "{}") as Record<string, unknown>; return { motion:raw.motion!==false, sky: typeof raw.sky === "boolean" ? raw.sky : true, lang: typeof raw.lang === "number" && [0, 1, 2].includes(raw.lang) ? raw.lang : 0, weather: typeof raw.weather === "number" && Number.isInteger(raw.weather) ? raw.weather : 0 } } catch { return { motion:true, sky: true, lang: 0, weather: 0 } } })()
  const online = useSyncExternalStore((cb) => { window.addEventListener("online", cb); window.addEventListener("offline", cb); return () => { window.removeEventListener("online", cb); window.removeEventListener("offline", cb) } }, () => navigator.onLine, () => true)
  const lostConnection=useRef(false)
  useEffect(()=>{
    if(!online)lostConnection.current=true
    if(!artFailed||!sceneMapArt)return
    let active=true
    if(!online){
      if(!broken&&!backup)import("./map-cache").then(m=>m.preview()).then(url=>{
        if(active&&url)setBackup(url)
      }).catch(()=>{})
    }else if(lostConnection.current){
      // Keep the preview and camera mounted until the original has decoded.
      const source=new Image()
      source.src=sceneMapArt.src
      source.decode().then(()=>{
        if(!active)return
        lostConnection.current=false
        ArtFailed(false)
        setBackup(undefined)
        setBroken(false)
      }).catch(()=>{}) // No retry timer. Next offline/online cycle can try again.
    }
    return ()=>{active=false}
  },[artFailed,backup,broken,online])
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const tick = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(tick) }, [])
  const ja = prefs.lang > 0
  const code = useSky(prefsRaw !== null && prefs.sky, now)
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
 const art=validSceneMapArt(sceneMapArt)&&(!artFailed||(backup&&!broken))?sceneMapArt:null
 const current=currentSceneId||currentTheme===undefined?null:sceneForTheme(currentTheme)
 const destination=(scene:SceneDestination,overlay=false)=>{
  const pos=art?.anchors[scene.id]
  const common={className:overlay?"sceneMapPin sceneMapPin-"+scene.id:"sceneMapCard",style:overlay&&pos?{left:pos.x*100+"%",top:pos.y*100+"%"}:undefined,
   "aria-label":(ja?"移動：":"前往：")+label(scene),"aria-current":current?.id===scene.id?"location" as const:undefined}
  const inside=overlay?<><MapLandmarkIcon id={scene.id}/><span className="sceneMapLandmarkLabel">{label(scene)}</span></>:<><img src={scene.image} alt="" draggable={false}/><span>{label(scene)}</span></>
  return onSelectScene?<button key={scene.id} type="button" {...common} onClick={()=>onSelectScene(scene.theme)}>{inside}</button>:
   <Link key={scene.id} href={"/#scene-"+scene.id} {...common}>{inside}</Link>
 }
 return <section className="mapHud sceneMapHud" aria-label={ja?"成田マップ":"成田地图"}>
  <p className="sceneMapStatus">成田 · {season}{ja?"":"季"} · {weatherLabel}{companion? " · "+companionLabel(companion,ja):""}</p>
  {art&&<MapCameraView width={art.width} height={art.height} ja={ja}>
   <img className="sceneMapImage" src={artFailed?backup:art.src} alt={ja?"成田市の概略ピクセルマップ":"成田概览像素地图"} draggable={false} onLoad={e=>{
    if(artFailed)return
    const image=e.currentTarget
    import("./map-cache").then(m=>m.preview(image)).catch(()=>{})
   }} onError={()=>{if(artFailed)setBroken(true);else ArtFailed(true)}}/>
   {prefs.motion&&prefs.weather!==5&&prefs.weather!==7&&(fx===2||fx===4)&&<MapWeather snow={fx===4}/>}
   {SCENE_DESTINATIONS.map(scene=>destination(scene,true))}
  </MapCameraView>}
  <small>{ja?"行き先を選ぶとホームの風景が切り替わります。":"点击地点即可切换到对应主页场景。"}</small>
  {!art&&<div className="sceneMapCards">{SCENE_DESTINATIONS.map(scene=>destination(scene))}</div>}
  <section aria-label={ja?"成田の追加地点":"成田其他地点"} style={{margin:"12px 0",padding:8}}>
   <h3 style={{fontSize:14,margin:"0 0 4px"}}>{ja?"成田の街を歩く":"步行探索成田"}<em>12</em></h3>
   <small>{ja?"既存5地点と合わせて17地点。京成駅はJRと別です。":"与原5地点共17处；京成与JR为不同车站。"}</small>
   <div className="sceneMapExtraCards" style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:7,margin:"7px 0"}}>{NEW_SCENES.map(scene=>{const label=ja?scene.nameJa:scene.nameZh,common={className:"sceneMapExtraCard",style:{display:"flex",alignItems:"center",justifyContent:"flex-start",textAlign:"left" as const,padding:7,minHeight:52,gap:6,background:"#07152e",border:"1px solid #806337",borderRadius:6,color:"#f5d78a",textDecoration:"none",minWidth:0},"aria-label":(ja?"移動：":"前往：")+label,"aria-current":currentSceneId===scene.id?"location" as const:undefined},inside=<><img src={scene.icon} width={25} height={25} alt="" draggable={false} style={{flex:"0 0 25px",width:25,height:25,objectFit:"contain",margin:0,imageRendering:"pixelated"}}/><span style={{minWidth:0,overflowWrap:"anywhere"}}>{label}</span></>;return onSelectScene?<button key={scene.id} type="button" {...common} onClick={()=>onSelectScene(scene.id)}>{inside}</button>:<Link key={scene.id} href={"/#scene-"+scene.id} {...common}>{inside}</Link>})}</div>
  </section>
  <SceneLoadNotice notice={notice} ja={ja}/>
  {onResetScene&&<button type="button" className="mapHudHome" onClick={onResetScene}>{ja?"通常の風景設定に戻す":"恢复原场景设置"}</button>}
  {!onReturnHome&&<MusicPlayer ja={ja}/>}
 </section>
}

export function NaritaMapScreen({ja,onClose,currentTheme,currentSceneId,onSelectScene,onResetScene,notice}:{ja:boolean;onClose:()=>void;currentTheme:number;currentSceneId?:NewSceneId;onSelectScene:(choice:Exclude<SceneChoice,null>)=>void;onResetScene:()=>void;notice:"idle"|"loading"|"failed"}){
 return <main className="deck mapDeck"><div className="bar"><button type="button" onClick={onClose}><ChevronLeft/>{ja?"戻る":"返回"}</button><strong>{ja?"成田マップ":"成田地图"}</strong><span/></div><NaritaMap onReturnHome={onClose} currentTheme={currentTheme} currentSceneId={currentSceneId} onSelectScene={onSelectScene} onResetScene={onResetScene} notice={notice}/></main>
}
