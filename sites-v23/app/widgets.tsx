import {JapanTiles} from "./visual-map"
import {legacyClimate} from "./scene-climate"
import {SceneArtPlane,useOptionalSceneArt} from "./scene-season-art"
import {ratings} from "./visual-core"
import {seasonFor} from "./weather-logic"
import {SkyLight,useSceneMotion} from "./visual-sky"
import {sceneLocation,sceneLighting,needsSyntheticDisc} from "./scene-lighting"
export {sceneClockPhase} from "./scene-lighting"
import {useState,type CSSProperties} from "react"
import {Minus,Plus,MapPin,Compass,Check} from "lucide-react"
import {Task,spent} from "./data"
import {retryUrl,sceneryArtUrl} from "./street-visibility"
import {useArtRetry} from "./art-retry-hook"
import {L,stats,statsJ,prefs,cnPrefs} from "./language"
export function Radar({l,grades,total,plan,commit,previous=""}:{previous?:string,l:L,grades:string,total:number,plan?:Task,commit:(v:string)=>void}){
const [ps,A]=useState(spent(plan))
const left=total-ps.reduce((a,b)=>a+b,0)
const axes=Array.from({length:9},(_,i)=>i)
const levels=axes.map(i=>grades.split("｜")[i]?.trim().split(" ").at(-1)||"—")
const xy=(i:number,r:number)=>[175+Math.sin(i*2*Math.PI/9)*r,154-Math.cos(i*2*Math.PI/9)*r].map(x=>Math.round(x*100)/100)
return <><section><h3>{l("能力图谱","能力チャート")}<em>SS · S · A · B · C · D</em></h3><svg className="radar" viewBox="0 0 350 307" role="img" aria-label={l("九维评级","9項目のランク")+": "+axes.map(i=>l(stats[i],statsJ[i])+" "+levels[i]).join(", ")}>
{[1,2,3,4,5,6].map(k=><polygon key={k} fill="none" stroke="#344869" points={axes.map(i=>xy(i,k*17)).join(" ")}/>)}{axes.map(i=><path stroke="#41506a" key={i} d={"M175 154L"+xy(i,102)}/>)}
{previous && ratings(previous).every(v=>v>0)&&<polygon fill="none" stroke="#95e2f3" strokeDasharray="4 3" strokeWidth="1.7" points={ratings(previous).map((v,i)=>xy(i,v*17)).join(" ")}/>}<polygon fill="#edba4d44" stroke="#f5d78a" strokeWidth="1.7" points={axes.map(i=>xy(i,Math.max(0,["","D","C","B","A","S","SS"].indexOf(levels[i]))*17)).join(" ")}/>
{axes.map(i=><text key={i} x={xy(i,137)[0]} y={xy(i,137)[1]+4} fill="#f5f1e6" textAnchor="middle" fontSize="13">{l(stats[i],statsJ[i])} <tspan fill="#f5d78a" fontWeight="bold">{levels[i]}</tspan></text>)}</svg><small>{l("图形按评级等距展示，未核实的项目不评分。","各ランクは等間隔で表示。未確認項目は評価しません。")}</small></section>
<section><h3>{l("培养方向","育成方針")}<em>{left} / {total} SP</em></h3><p>{l("分配发展重点，可重新分配，不改变真实评级。","重点分野を選べます。再配分可能で実際のランクには影響しません。")}</p>
{ps.map((a,i)=><div className="alloc" key={i}><span>{l(stats[i],statsJ[i])}</span><button type="button" aria-label={l(`减少${stats[i]}培养方向`,`${statsJ[i]}の育成方針を減らす`)} disabled={!a} onClick={()=>A(ps.map((p,j)=>j===i?p-1:p))}><Minus/></button><b>{a}</b><button type="button" aria-label={l(`增加${stats[i]}培养方向`,`${statsJ[i]}の育成方針を増やす`)} disabled={!left} onClick={()=>A(ps.map((p,j)=>j===i?p+1:p))}><Plus/></button></div>)}
<button type="button" className="gold" disabled={ps.join()===spent(plan).join()} onClick={()=>commit(ps.join())}>{l("保存培养方向","育成方針を保存")}</button></section></>}
const regions=[[0],[1,2,3,4,5,6],[7,8,9,10,11,12,13],[14,15,16,17,18,19,20,21,22],[23,24,25,26,27,28,29],[30,31,32,33,34],[35,36,37,38],[39,40,41,42,43,44,45,46]]
export function Explore({l,record,save}:{l:L,record:Task,save:(indices:number[])=>void}){
const loaded=record.next?record.next.split(",").map(Number):[11,12,13]
const [set,A]=useState(loaded)
return <><section><h3><Compass/>{l("世界足迹","世界の足跡")}</h3><svg viewBox="0 0 340 194" className="atlas" role="img" aria-label={l("东亚至澳洲探索示意图","東アジア・豪州の探索図")+": "+l("南京、台湾、成田、墨尔本","南京、台湾、成田、メルボルン")}>
<defs><pattern id="dots" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.7" fill="#53759c"/></pattern></defs>
<g fill="url(#dots)"><path d="M0 0H236L221 16 185 20 181 38 167 30 171 24 151 32 161 42 144 57 113 63 107 72 131 88 116 98 95 89 102 105 111 111 92 111 72 73 37 52 29 75 17 69 0 49Z"/><path d="M215 12L233 19 217 22 209 40 178 54 174 46 198 36Z M155 51L151 65 146 63Z M157 71L164 80 171 91 158 88Z M136 102L151 96 147 112 128 111Z M94 102L118 121 161 126 153 133 113 125Z M197 115L230 118 250 130 205 124Z M180 143L199 129 216 133 222 125 234 137 254 151 240 175 217 181 201 165 170 171 162 148Z M222 186L232 184 229 194Z M291 168L301 156 303 168 280 191 274 186Z"/></g>
{[[141,45,"南京","南京",-52,3],[152,62,"台湾","台湾",11,8],[210,36,"成田","成田",12,5],[223,174,"墨尔本","メルボルン",-75,8]].map(([x,y,c,j])=><g key={c}><circle cx={x} cy={y} r="7" fill="#e6bd6230"/><circle cx={x} cy={y} r="3" fill="#f5d78a"/><text x={+x+(c==="南京"?-34:c==="墨尔本"?-69:12)} y={+y+4} fontSize="12" fill="#f9e8b0">{l(String(c),String(j))}</text></g>)}</svg><small>{l("足迹示意 · 非实时定位","訪問地の概略図・現在地ではありません")}</small><div className="route">{[["中国大陆","中国本土"],["台湾","台湾"],["澳大利亚 · 维州","豪州・ビクトリア州"],["日本","日本"]].map(([cn,j])=><span key={cn}><MapPin/>{l(cn,j)}</span>)}</div></section>
<section><h3>{l("日本探索","日本探索")}<em>{set.length} / 47</em></h3><div className="track" aria-hidden="true"><i style={{width:set.length*100/47+"%"}}/></div><small>{l("按实际到访点亮，确认保存后生效。","訪れた地域を選び、保存してください。")}</small>
<JapanTiles selected={set} choose={A} groups={regions} l={l}/>{regions.map((row,i)=><div key={i} className="pref"><small>{l("北海道 东北 关东 中部 近畿 中国 四国 九州和冲绳","北海道 東北 関東 中部 近畿 中国 四国 九州・沖縄").split(" ")[i]}</small>{row.map(idx=><button type="button" key={idx} aria-pressed={set.includes(idx)} className={set.includes(idx)?"chosen":""} onClick={()=>A(set.includes(idx)?set.filter(x=>x!==idx):[...set,idx])}>{l(cnPrefs[idx],prefs[idx])}</button>)}</div>)}
<button type="button" className="gold" disabled={!set.length||set.join()===loaded.join()} onClick={()=>save(set)}><Check/>{l("保存足迹","記録を保存")}</button></section></>}
export function timeSlot(theme:number,hour:number){
 return sceneLocation(theme,hour)
}
export function Scene({hour,month,theme,weather,motion,vertical=.53}:{hour:number,month:number,theme:number,weather:number,motion:boolean,vertical?:number}){
const art=useSceneMotion(motion)
const {location,phase,filter,shifted}=sceneLighting(theme,hour)
// The selected location controls background asset identity; phase only changes lighting.
const original=sceneryArtUrl(location),climate=legacyClimate(location,phase,original),neutral=useOptionalSceneArt(climate.neutral?climate.source:null),scenery=neutral??original
const artCommitted=useArtRetry([scenery])
const season=seasonFor(month)
const fx=weather===5||weather===7?0:weather||[3,1,0,0][season]
return <div ref={art} style={{"--scenery-art":"url("+retryUrl(scenery,artCommitted[scenery]??0)+")"} as CSSProperties} className={"art p"+location+" m"+season+(motion?" move":"")} data-light-phase={phase} data-light-shifted={shifted?"true":"false"}><div className="sceneLandTone" style={{filter:neutral?"none":filter}}><div className="land"/><SceneArtPlane id={climate.id} source={retryUrl(scenery,artCommitted[scenery]??0)} month={month} time={neutral?climate.time:null} renderBase={!!neutral} vertical={vertical} motion={motion} rain={fx===2}/></div>{shifted&&<div aria-hidden className="sceneAtmosphere" data-tone={phase}/>}{weather!==5&&<div aria-hidden className="sceneWeatherDetail" data-season={season} data-rain={fx===2?"true":"false"}/>}<div className="sky"/>{weather!==5&&<SkyLight phase={phase} fx={fx} season={season} motion={motion} showDisc={needsSyntheticDisc(location)}/>}{motion&&<>{location!==2&&phase!==2&&phase!==5&&<div className="flight"/>}{fx>0&&fx<4&&Array.from({length:fx===2?36:14},(_,i)=><i key={i} className={"fx f"+fx} style={{left:(i*37%101)+"%",animationDelay:-i*1.67+"s",animationDuration:(fx===2?0.8+i%4*.14:8+i%6)+"s"}}/>)}</>}</div>}
