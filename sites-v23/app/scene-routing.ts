// 6.6 approved scene registry; original 5 IDs/themes remain intact.
import {SCENE_DESTINATIONS,sceneDestination,sceneForTheme,type SceneTheme} from "./map-logic"
export const NEW_SCENES=[
  {
    "id": "terminal1-arrivals",
    "nameZh": "第一航站楼·到达",
    "nameJa": "第1ターミナル 到着",
    "nameEn": "AIRPORT ARRIVALS",
    "image": "/narita-scenes/narita-terminal1-arrivals-v2.webp",
    "icon": "/narita-landmarks/terminal1-arrivals.svg",
    "weather": "indoor",
    "travel": "walk",
    "bgm": "terminal1-arrivals",
    "spawn": [
      0.5,
      0.78
    ],
    "farY": 0.66,
    "nearY": 0.96
  },
  {
    "id": "naritasan-main-hall",
    "nameZh": "成田山新胜寺",
    "nameJa": "成田山新勝寺",
    "nameEn": "NARITASAN SHINSHOJI",
    "image": "/narita-scenes/naritasan-main-hall-v1.webp",
    "icon": "/narita-landmarks/naritasan-main-hall.svg",
    "weather": "outdoor",
    "travel": "walk",
    "bgm": "naritasan-main-hall",
    "spawn": [
      0.5,
      0.82
    ],
    "farY": 0.68,
    "nearY": 0.96
  },
  {
    "id": "keisei-narita-platform",
    "nameZh": "京成成田站",
    "nameJa": "京成成田駅",
    "nameEn": "KEISEI NARITA",
    "image": "/narita-scenes/keisei-narita-platform-v1.webp",
    "icon": "/narita-landmarks/keisei-narita-platform.svg",
    "weather": "covered",
    "travel": "walk",
    "bgm": "keisei-narita-platform",
    "spawn": [
      0.67,
      0.79
    ],
    "farY": 0.66,
    "nearY": 0.96
  },
  {
    "id": "narita-city-hall",
    "nameZh": "成田市役所",
    "nameJa": "成田市役所",
    "nameEn": "NARITA CITY HALL",
    "image": "/narita-scenes/narita-city-hall-v1.webp",
    "icon": "/narita-landmarks/narita-city-hall.svg",
    "weather": "outdoor",
    "travel": "walk",
    "bgm": "narita-city-hall",
    "spawn": [
      0.49,
      0.8
    ],
    "farY": 0.69,
    "nearY": 0.96
  },
  {
    "id": "soyora-narita-newtown",
    "nameZh": "そよら成田ニュータウン",
    "nameJa": "そよら成田ニュータウン",
    "nameEn": "SOYORA NEWTOWN",
    "image": "/narita-scenes/soyora-narita-newtown-v1.webp",
    "icon": "/narita-landmarks/soyora-narita-newtown.svg",
    "weather": "outdoor",
    "travel": "walk",
    "bgm": "soyora-narita-newtown",
    "spawn": [
      0.53,
      0.84
    ],
    "farY": 0.73,
    "nearY": 0.96
  },
  {
    "id": "kozunomori-station-plaza",
    "nameZh": "公津之杜站",
    "nameJa": "公津の杜駅",
    "nameEn": "KOZUNOMORI",
    "image": "/narita-scenes/kozunomori-station-plaza-v1.webp",
    "icon": "/narita-landmarks/kozunomori-station-plaza.svg",
    "weather": "outdoor",
    "travel": "walk",
    "bgm": "kozunomori-station-plaza",
    "spawn": [
      0.48,
      0.82
    ],
    "farY": 0.71,
    "nearY": 0.96
  },
  {
    "id": "naritasan-park",
    "nameZh": "成田山公园",
    "nameJa": "成田山公園",
    "nameEn": "NARITASAN PARK",
    "image": "/narita-scenes/naritasan-park-ukimido-v1.webp",
    "icon": "/narita-landmarks/naritasan-park.svg",
    "weather": "outdoor",
    "travel": "walk",
    "bgm": "naritasan-park",
    "spawn": [
      0.51,
      0.84
    ],
    "farY": 0.54,
    "nearY": 0.96
  },
  {
    "id": "higashi-narita-entrance",
    "nameZh": "东成田站·入口",
    "nameJa": "東成田駅 入口",
    "nameEn": "HIGASHI NARITA",
    "image": "/narita-scenes/higashi-narita-entrance-v1.webp",
    "icon": "/narita-landmarks/higashi-narita-entrance.svg",
    "weather": "covered",
    "travel": "walk",
    "bgm": "higashi-narita-entrance",
    "spawn": [
      0.5,
      0.84
    ],
    "farY": 0.72,
    "nearY": 0.96
  },
  {
    "id": "higashi-narita-concourse",
    "nameZh": "东成田站·改札",
    "nameJa": "東成田駅 改札",
    "nameEn": "OLD CONCOURSE",
    "image": "/narita-scenes/higashi-narita-concourse-v1.webp",
    "icon": "/narita-landmarks/higashi-narita-concourse.svg",
    "weather": "indoor",
    "travel": "walk",
    "bgm": "higashi-narita-concourse",
    "spawn": [
      0.51,
      0.82
    ],
    "farY": 0.65,
    "nearY": 0.96
  },
  {
    "id": "higashi-narita-platform",
    "nameZh": "东成田站·站台",
    "nameJa": "東成田駅 ホーム",
    "nameEn": "THE OLD PLATFORM",
    "image": "/narita-scenes/higashi-narita-platform-v1.webp",
    "icon": "/narita-landmarks/higashi-narita-platform.svg",
    "weather": "indoor",
    "travel": "walk",
    "bgm": "higashi-narita-platform",
    "spawn": [
      0.65,
      0.83
    ],
    "farY": 0.6,
    "nearY": 0.96
  },
  {
    "id": "higashi-narita-link-corridor",
    "nameZh": "东成田·地下通道",
    "nameJa": "東成田 連絡通路",
    "nameEn": "CONNECTING PASSAGE",
    "image": "/narita-scenes/higashi-narita-link-corridor-v1.webp",
    "icon": "/narita-landmarks/higashi-narita-link-corridor.svg",
    "weather": "indoor",
    "travel": "walk",
    "bgm": "higashi-narita-link-corridor",
    "spawn": [
      0.52,
      0.85
    ],
    "farY": 0.58,
    "nearY": 0.96
  },
  {
    "id": "narita-airport-t1-observation",
    "nameZh": "第一航站楼·展望台",
    "nameJa": "第1ターミナル 展望デッキ",
    "nameEn": "OBSERVATION DECK",
    "image": "/narita-scenes/narita-airport-t1-observation-v1.webp",
    "icon": "/narita-landmarks/narita-airport-t1-observation.svg",
    "weather": "outdoor",
    "travel": "walk",
    "bgm": "narita-airport-t1-observation",
    "spawn": [
      0.56,
      0.83
    ],
    "farY": 0.69,
    "nearY": 0.96
  }
] as const
export const OLD_TITLES=[
  {
    "id": "residential",
    "nameZh": "住宅区",
    "nameJa": "住宅街",
    "nameEn": "RESIDENTIAL DISTRICT"
  },
  {
    "id": "airport",
    "nameZh": "机场外周",
    "nameJa": "空港外周",
    "nameEn": "AIRPORT PERIMETER"
  },
  {
    "id": "station",
    "nameZh": "成田站前",
    "nameJa": "成田駅前",
    "nameEn": "NARITA STATION"
  },
  {
    "id": "convenience",
    "nameZh": "便利店",
    "nameJa": "コンビニ",
    "nameEn": "CONVENIENCE STORE"
  },
  {
    "id": "omotesando",
    "nameZh": "表参道",
    "nameJa": "表参道",
    "nameEn": "OMOTESANDO"
  }
] as const
export type NewSceneId=(typeof NEW_SCENES)[number]["id"]
export type SceneChoice=SceneTheme|NewSceneId|null
export type LocationId=NewSceneId|(typeof SCENE_DESTINATIONS)[number]["id"]
export const PORTALS=[["naritasan-main-hall","naritasan-park"],["higashi-narita-entrance","higashi-narita-concourse"],["higashi-narita-concourse","higashi-narita-platform"],["higashi-narita-concourse","higashi-narita-link-corridor"]] as const
export const KEISEI_EDGES=[["kozunomori-station-plaza","keisei-narita-platform"],["keisei-narita-platform","higashi-narita-platform"]] as const
export const KEISEI_STATIONS=["keisei-narita-platform","kozunomori-station-plaza","higashi-narita-platform"] as const
export const TITLE_DURATION=1550
export function newScene(id:unknown){return NEW_SCENES.find(s=>s.id===id)??null}
export function sceneChoice(id:unknown):SceneChoice{const old=sceneDestination(id);return old?.theme??newScene(id)?.id??null}
export function isLegacyTheme(choice:unknown):choice is SceneTheme{return Number.isInteger(choice)&&sceneForTheme(choice as number)!==null}
export function legacyTheme(choice:SceneChoice,fallback:number){return isLegacyTheme(choice)?choice:fallback}
export function newSceneId(choice:SceneChoice){return newScene(choice)?.id}
export function choiceImage(choice:SceneChoice){return isLegacyTheme(choice)?sceneForTheme(choice)?.image??null:newScene(choice)?.image??null}
export function titleForChoice(choice:SceneChoice,location:number){
 const extra=newScene(choice);if(extra)return extra
 const old=sceneForTheme(location);return OLD_TITLES.find(t=>t.id===old?.id)??OLD_TITLES[0]
}
export function portalTargets(id:NewSceneId){
 return PORTALS.flatMap(([a,b])=>a===id?[b]:b===id?[a]:[])
}
export function railRoute(from:unknown,to:unknown):NewSceneId[]|null{
 if(!KEISEI_STATIONS.some(x=>x===from)||!KEISEI_STATIONS.some(x=>x===to)||from===to)return null
 const visited=new Set<unknown>([from]),queue:NewSceneId[][]=[[from as NewSceneId]]
 while(queue.length){const path=queue.shift()!,last=path[path.length-1]
  if(last===to)return path
  for(const [a,b] of KEISEI_EDGES){const next=a===last?b:b===last?a:null;if(next&&!visited.has(next)){visited.add(next);queue.push([...path,next])}}
 }
 return null
}
export function railTargets(id:NewSceneId){return KEISEI_STATIONS.filter(s=>s!==id).flatMap(s=>{const path=railRoute(id,s);return path?[{target:s,via:path.slice(1,-1)}]:[]})}
// Gate scene weather and legacy auto-riding independently of visual routing.
export function allowsOutdoorWeather(id:NewSceneId|undefined){return id===undefined||newScene(id)?.weather==="outdoor"}
export function allowsLegacyActors(id:NewSceneId|undefined){return id===undefined}

// Single last-request-wins loader. A failed or superseded decode never changes the scene.
export type LoadSceneResult={kind:"ready";choice:Exclude<SceneChoice,null>;sequence:number}|{kind:"failed";sequence:number}|{kind:"stale";sequence:number}
export class SceneLoadCoordinator{
 private sequence=0
 cancel(){this.sequence++}
 async select(choice:Exclude<SceneChoice,null>,load:(url:string)=>Promise<void>):Promise<LoadSceneResult>{
  const sequence=++this.sequence,src=choiceImage(choice)
  if(!src)return {kind:"failed",sequence}
  try{await load(src)}catch{return {kind:sequence===this.sequence?"failed":"stale",sequence}}
  return sequence===this.sequence?{kind:"ready",choice,sequence}:{kind:"stale",sequence}
 }
}
