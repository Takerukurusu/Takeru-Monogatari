import {GarageTrip} from "./garage-trip-panel"
import {expenseWithoutPurchase} from "./profile-presentation"
import SiteImage from "next/image"
import {Workshop} from "./Street"
import type {CompanionId} from "./companion-logic"
import {useState} from "react"
import {GarageVehicleUpload} from "./garage-vehicle-photo"
import {Gauge,Plus,ChevronRight,TriangleAlert} from "lucide-react"
import {InstantIcon,OilIcon} from "./object-icons"
import {bike,Task,garageTypes,garageJa,expenseJa,expenseNames,type Baseline} from "./data"
import {L,n,jp} from "./language"
function fuelRates(logs:Task[]){
 const rates=new Map<Task,number>()
 for(let i=0;i+1<logs.length;i++){
 const row=logs[i],prev=logs[i+1]
 if(!row.full||!prev.full||prev.date>row.date||!(row.litres>0))continue
 const rate=(row.km-prev.km)/row.litres
 if(rate>0&&Number.isFinite(rate))rates.set(row,rate)
 }
 return rates
}
export function Garage({arrival,suit,motor,all,l,ja,edit,add,service:cycle,extras,baseline,companion}:{companion?:CompanionId|null;arrival?:"left"|"right",suit:number,motor:number,extras:React.ReactNode,service:React.ReactNode,all:Task[],l:L,ja:boolean,edit:(t:Task)=>void,add:(kind:number)=>void,baseline?:Baseline}){
const presentation=baseline?.profilePresentation,vehicle=presentation?.vehicleIdentity,summary=presentation?.garageSummary
const service=presentation?.garageService??[],mods=presentation?.garageMods??[],fuel=presentation?.garageFuel??[]
const [side,Side]=useState(arrival)
const [real,Real]=useState(false),[tab,T]=useState(0),[photo,F]=useState(false),[photoRevision,PhotoRevision]=useState(0)
const {km,date,remain,due,oil,totals,cost,entries}=bike(all,baseline)
const active=entries.filter(t=>[true,[1,3].includes(t.kind),t.kind===4,t.cost>0,t.kind===2][tab])
const logs=entries.filter(t=>t.kind===2).sort((a,b)=>b.km-a.km)
const rates=fuelRates(logs)
function log(t:Task){const rate=rates.get(t)
return <button type="button" className="line" key={t.id} onClick={()=>edit(t)}><span className="grow"><small>{t.date}　{t.km?n(t.km)+" km":""}　{t.cost?"¥"+n(t.cost):""}</small>{ja?jp(t,"title",baseline):t.title}{t.kind===2&&<small>{t.litres} L　{rate!==undefined?"≈ "+rate.toFixed(2)+" km/L":l("未计油耗","燃費未計算")}</small>}</span><ChevronRight/></button>}
return <div className="garage">
<div className="chips"><button type="button" aria-pressed={!real} className={!real?"chosen":""} onClick={()=>Real(false)}>{l("像素车库","ガレージ")}</button><button type="button" aria-pressed={real} className={real?"chosen":""} onClick={()=>{Side(undefined);Real(true)}}><InstantIcon/>{l("实车","実車")}</button></div>{!real?<Workshop companion={companion} arrival={side} parts={i=>{T(0);requestAnimationFrame(()=>{const group=document.getElementById("service-parts");if(i===undefined)group?.scrollIntoView({block:"center"});else group?.querySelectorAll("button")[i]?.click()})}} suit={suit} motor={motor} ja={ja} open={()=>{T(0);document.querySelector(".garage .metrics")?.scrollIntoView({block:"center"})}}/>:<div className="photo">{vehicle?<SiteImage unoptimized width={1080} height={1440} loading="eager" onError={e=>{e.currentTarget.style.display="none"}} key={photoRevision} src={"/media?asset=vehicle&v="+photoRevision} alt={vehicle.name} className={photo?"expand":""}/>:<span className="lockedArt" role="img" aria-label={l("真实图片未公开","実車写真は非公開")}>◇</span>}<div><small>{vehicle?.label??"DEMO　/　VEHICLE"}</small><h1>{vehicle?.name??"DEMO SCOOTER"}</h1><small>{vehicle?.model??"Example model"}</small><small>{vehicle?vehicle.description+l(...vehicle.descriptionTail):l("虚构示例","架空の例")}</small></div><button type="button" aria-pressed={photo} aria-label={l("查看原图","写真を表示")} onClick={()=>F(!photo)}><InstantIcon/></button></div>}
{real&&vehicle&&<GarageVehicleUpload l={l} onVerified={()=>PhotoRevision(v=>v+1)}/>}
<div className="metrics"><button type="button" onClick={()=>add(0)}><small><Gauge/>{l("表显","走行距離")} · {date.slice(5)}</small><b>{n(km)}</b> km</button><button type="button" onClick={()=>T(3)}><small>{l("累计支出 · 约","累計支出・約")}</small><b>¥{n(cost)}</b></button></div>
<div className="rail">{l("车况,保养,改装,费用,油耗,车档","状態,整備,改造,費用,燃費,記録").split(",").map((a,i)=><button type="button" aria-pressed={i===tab} key={i} className={i===tab?"on":""} onClick={()=>T(i)}>{a}</button>)}</div>
{tab===0&&<><section className={remain<=200?"danger":""}><h3><OilIcon/>{l("机油及机滤","オイル・フィルター")}<em>{remain>0?l("还剩 ","残り ")+n(remain)+" km":l("已到保养里程","交換時期")}</em></h3>
<div className="track" aria-hidden="true"><i style={{width:Math.max(0,Math.min(100,(km-oil)/15))+"%"}}/></div><div className="between"><small>{n(oil)} km</small><b>{n(due)} km</b></div>
<small>{presentation?.garageOilNote??l("按车辆保养计划","車両の整備計画に従う")}</small>
<p>{l("按录入表显计算，剩余 200 km 内提醒。","入力した走行距離を基準に残り200kmから表示。")}</p></section>
<div className="quick">{[0,1,2].map(i=><button type="button" key={i} onClick={()=>add(i)}><Plus/>{(ja?garageJa:garageTypes)[i]}</button>)}</div>
{cycle}<section><h3><TriangleAlert/>{presentation?l(...presentation.garageMemo.title):l("检查备忘","点検メモ")}</h3><p>{presentation?l(...presentation.garageMemo.body):l("按实际检查记录跟进保养。","実際の点検記録を確認。")}</p>{presentation&&<small>{presentation.garageMemo.checks.map(([c,j,range],i)=><span key={i}>{l(c,j)} {range}<br/></span>)}</small>}</section>
<h3>{l("新增记录","追加記録")}</h3></>}
{tab===1&&<><button type="button" className="add" onClick={()=>add(3)}><Plus/>{l("记录保养","整備記録")}</button>{active.map(log)}{service.map(([d,k,c,j,cost])=><section key={d}><small>{d}　{k} km　·　¥{n(cost)}</small><p>{l(c,j)}</p></section>)}</>}
{tab===2&&<><button type="button" className="add" onClick={()=>add(4)}><Plus/>{l("记录改装","改造記録")}</button>{active.map(log)}{mods.map(([a,b,c,d])=><section key={a}><h3>{l(a,b)}</h3><p>{l(c,d)}</p></section>)}<small>{summary?.modsNote??l("改装历史以记录为准","改造履歴は記録を参照")}</small></>}
{tab===3&&<><button type="button" className="add" onClick={()=>add(5)}><Plus/>{l("记录开销","支出を記録")}</button><section><h3>{l("含归档，除车价外","車体代を除く")}<em>≈ ¥{n(expenseWithoutPurchase(cost,baseline?.profileDefaults?.expenses[0]))}</em></h3>{totals.map((a,i)=><div className="cost" key={i}><div className="between"><span>{(ja?expenseJa:expenseNames)[i]}</span><span>¥{n(a)}　{(cost>0?100*a/cost:0).toFixed(2)}%</span></div><div className="track" aria-hidden="true"><i style={{width:(cost>0?a/cost*100:0)+"%"}}/></div></div>)}<small>{summary?l(...summary.costNote):l("仅按已登记的金额汇总。","記録済みの金額のみ集計。")}</small></section>{active.map(log)}</>}
{tab===4&&<><button type="button" className="add" onClick={()=>add(2)}><Plus/>{l("记录加油","給油記録")}</button><GarageTrip l={l} logs={logs} remaining={km>0 && oil>0 ? remain : null}/>{logs.map(log)}<section><h3>{summary?.fuelTitle??l("燃油记录","給油記録")}</h3>{summary&&<p>{summary.fuelBody}</p>}<small>{l("末次升数反推，按中间无补油且每次加满估算。","最終給油量は逆算。途中給油なし・満タンを仮定。")}</small><table><thead><tr>{[presentation?.vehicleAnnualBaseYear??"Date","km","L","¥","km/L"].map(a=><th key={a} scope="col">{a}</th>)}</tr></thead><tbody>{fuel.map(row=><tr key={row[0]}>{row.map((s,i)=><td key={i}>{s}</td>)}</tr>)}</tbody></table></section></>}
{tab===0&&active.map(log)}{tab===5&&extras}
</div>}
