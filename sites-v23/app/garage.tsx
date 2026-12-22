import SiteImage from "next/image"
import {Workshop} from "./Street"
import {useState} from "react"
import {Gauge,Droplet,Plus,ChevronRight,Camera,TriangleAlert} from "lucide-react"
import {bike,Task,garageTypes,garageJa,expenseJa,expenseNames} from "./data"
import {L,n,jp} from "./language"
const service=[
["12-06","—","高风挡和手挡","スクリーンとハンドガード",6692],
["12-05","14,234","磨合首保 · R9000 约 1 L、K-PIT 机滤、密封圈及垫片。机油已计入采购。","慣らし後の初回交換。R9000約1 L、K-PITフィルターとパッキン。オイル代は購入時に計上。",1524],
["11-14","—","CF 扩缸及传动升级 · 含换油、机滤与进气海绵","CF ボアアップと駆動系。オイル・フィルター・吸気スポンジ込み",115000],
["10-06","—","KITACO 油门内管、铝握把及风挡加固","KITACOスロットルパイプ・グリップ・スクリーン補強",6600],
["10-03","—","后视镜与刹车拉杆安装","ミラーとブレーキレバー取付",6600],
["09-28","—","D307 轮胎轮毂、发电线圈、皮带、齿轮油、机油及滤芯、清洁后刹，赠 YSS 后减震","D307タイヤ・ホイール、発電コイル、ベルト、油脂類、フィルター、後輪ブレーキ清掃。YSSリアサスはサービス。",48800],
["09-24","—","充电系统检查","充電系統の点検",1265],
["09-13","≈12,755","普利珠、滑块、空气滤芯、火花塞。检查 CVT，清洗脚启动机构。","ローラー、スライドピース、エアフィルター、プラグ。CVT点検、キック機構清掃。",7585],
["09-10","≈12,700","台湾 Yuasa 电瓶","台湾ユアサ バッテリー",4300],
["09-02","≈12,625","机油、前刹车片，补充刹车油","オイル・フロントパッド交換、ブレーキ液補充",6000]] as const
const mods=[["动力","エンジン","KN 企画 61 mm 陶瓷铝缸、活塞，行程 55.2 mm。加大喷油嘴，原厂喷油地图。","KN企画 61 mmアルミシリンダー・ピストン、ストローク55.2 mm。大容量インジェクター、純正マップ。"],["传动","駆動系","KOSO × KN Power Kit · NCY 运动开闭盘 · Power Grip 强化离合器","KOSO × KN Power Kit・NCYトルクカム・Power Grip強化クラッチ"],["底盘","足回り","DUNLOP D307 前 90/90-10、后 100/90-10 · 新轮毂 · YSS 后减震","DUNLOP D307 前90/90-10、後100/90-10・新品ホイール・YSSリアサス"],["外装","外装","MLTUN MAKAN 高风挡、左右手挡、前篮、尾箱、后视镜、握把、刹车拉杆、手机支架、电压表。","MLTUN MAKANロングスクリーン、ハンドガード、前かご、リアボックス、ミラー、グリップ、レバー、スマホホルダー、電圧計。"]]
const fuel=[["12-15","14,302","≈5.16","924","≈22.47"],["12-01","14,186","4.49","781","24.72"],["11-24","14,075","4.89","851","23.52"],["11-16","13,960","—","—","—"],["10-21","—","4.88","849","—"],["09-23","≈13,031","2.87","468","≈38.3"],["09-20","—","—","685","—"],["09-12","12,755","4.72","769","—"],["09-02","≈12,612","≈5.00","815","—"]]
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
export function Garage({arrival,suit,motor,all,l,ja,edit,add,service:cycle,extras}:{arrival?:"left"|"right",suit:number,motor:number,extras:React.ReactNode,service:React.ReactNode,all:Task[],l:L,ja:boolean,edit:(t:Task)=>void,add:(kind:number)=>void}){
const [side,Side]=useState(arrival)
const [real,Real]=useState(false),[tab,T]=useState(0),[photo,F]=useState(false)
const {km,date,remain,due,oil,totals,cost,entries}=bike(all)
const active=entries.filter(t=>[true,[1,3].includes(t.kind),t.kind===4,t.cost>0,t.kind===2][tab])
const logs=entries.filter(t=>t.kind===2).sort((a,b)=>b.km-a.km)
const rates=fuelRates(logs)
function log(t:Task){const rate=rates.get(t)
return <button className="line" key={t.id} onClick={()=>edit(t)}><span className="grow"><small>{t.date}　{t.km?n(t.km)+" km":""}　{t.cost?"¥"+n(t.cost):""}</small>{ja?jp(t,"title"):t.title}{t.kind===2&&<small>{t.litres} L　{rate!==undefined?"≈ "+rate.toFixed(2)+" km/L":l("未计油耗","燃費未計算")}</small>}</span><ChevronRight/></button>}
return <div className="garage">
<div className="chips"><button className={!real?"chosen":""} onClick={()=>Real(false)}>{l("像素车库","ガレージ")}</button><button className={real?"chosen":""} onClick={()=>{Side(undefined);Real(true)}}><Camera/>{l("实车","実車")}</button></div>{!real?<Workshop arrival={side} parts={i=>{T(0);requestAnimationFrame(()=>{const group=document.getElementById("service-parts");if(i===undefined)group?.scrollIntoView({block:"center"});else group?.querySelectorAll("button")[i]?.click()})}} suit={suit} motor={motor} ja={ja} open={()=>{T(0);document.querySelector(".garage .metrics")?.scrollIntoView({block:"center"})}}/>:<div className="photo" onClick={()=>F(!photo)}><SiteImage unoptimized width={1080} height={1440} loading="eager" onError={e=>{e.currentTarget.style.display="none"}} src="/v161s.jpg" alt="Suzuki Address V125S" className={photo?"expand":""}/><div><small>SUZUKI　/　2015</small><h1>V161S</h1><small>Address V125S　·　CF4MA</small><small>161 cc　·　{l("限量灰","限定グレー")}</small></div><button aria-label={l("查看原图","写真を表示")}><Camera/></button></div>}
<div className="metrics"><button onClick={()=>add(0)}><small><Gauge/>{l("表显","走行距離")} · {date.slice(5)}</small><b>{n(km)}</b> km</button><button onClick={()=>T(3)}><small>{l("累计支出 · 约","累計支出・約")}</small><b>¥{n(cost)}</b></button></div>
<div className="rail">{l("车况,保养,改装,费用,油耗,车档","状態,整備,改造,費用,燃費,記録").split(",").map((a,i)=><button key={i} className={i===tab?"on":""} onClick={()=>T(i)}>{a}</button>)}</div>
{tab===0&&<><section className={remain<=200?"danger":""}><h3><Droplet/>{l("机油及机滤","オイル・フィルター")}<em>{remain>0?l("还剩 ","残り ")+n(remain)+" km":l("已到保养里程","交換時期")}</em></h3>
<div className="track"><i style={{width:Math.max(0,Math.min(100,(km-oil)/15))+"%"}}/></div><div className="between"><small>{n(oil)} km</small><b>{n(due)} km</b></div>
<small>ECSTAR R9000 MA2 10W-40 · 1,500 km</small>
<p>{l("按录入表显计算，剩余 200 km 内提醒。","入力した走行距離を基準に残り200kmから表示。")}</p></section>
<div className="quick">{[0,1,2].map(i=><button key={i} onClick={()=>add(i)}><Plus/>{(ja?garageJa:garageTypes)[i]}</button>)}</div>
{cycle}<section><h3><TriangleAlert/>{l("检查备忘","点検メモ")}</h3><p>{l("曾有怠速熄火、急加速金属异响，原因待查。下次顺查刹车片、鼓刹、刹车油、胎压和胎面。","アイドリング時のエンストと加速時の金属音は原因未確認。パッド・ドラム・ブレーキ液・空気圧・タイヤを点検。")}</p><small>{l("空滤","エアフィルター")} 16,000–18,000 km<br/>{l("火花塞","プラグ")} 21,000–23,000 km</small></section>
<h3>{l("新增记录","追加記録")}</h3></>}
{tab===1&&<><button className="add" onClick={()=>add(3)}><Plus/>{l("记录保养","整備記録")}</button>{active.map(log)}{service.map(([d,k,c,j,cost])=><section key={d}><small>2026-{d}　{k} km　·　¥{n(cost)}</small><p>{l(c,j)}</p></section>)}</>}
{tab===2&&<><button className="add" onClick={()=>add(4)}><Plus/>{l("记录改装","改造記録")}</button>{active.map(log)}{mods.map(([a,b,c,d])=><section key={a}><h3>{l(a,b)}</h3><p>{l(c,d)}</p></section>)}<small>CF · 2026.11.14　¥90,000 + ¥25,000 = ¥115,000</small></>}
{tab===3&&<><button className="add" onClick={()=>add(5)}><Plus/>{l("记录开销","支出を記録")}</button><section><h3>{l("含归档，除车价外","車体代を除く")}<em>≈ ¥{n(cost-110000)}</em></h3>{totals.map((a,i)=><div className="cost" key={i}><div className="between"><span>{(ja?expenseJa:expenseNames)[i]}</span><span>¥{n(a)}　{(100*a/cost).toFixed(2)}%</span></div><div className="track"><i style={{width:a/cost*100+"%"}}/></div></div>)}<small>{l("基准为 12/17 账本，含估算与折算。未核实的 575、1,365 日元及未定价工具不计入。仅新增尚未入账的金额。","12/17の帳簿を基準に概算・換算を含む。未確認の575円・1,365円と価格不明の工具を除く。未計上分のみ追加。")}</small></section>{active.map(log)}</>}
{tab===4&&<><button className="add" onClick={()=>add(2)}><Plus/>{l("记录加油","給油記録")}</button>{logs.map(log)}<section><h3>11.16 – 12.15　≈ 23.52 km/L</h3><p>342 km　·　≈ 14.54 L　·　¥2,556</p><small>{l("末次升数反推，按中间无补油且每次加满估算。","最終給油量は逆算。途中給油なし・満タンを仮定。")}</small><table><thead><tr>{["2026","km","L","¥","km/L"].map(a=><th key={a}>{a}</th>)}</tr></thead><tbody>{fuel.map(row=><tr key={row[0]}>{row.map((s,i)=><td key={i}>{s}</td>)}</tr>)}</tbody></table></section></>}
{tab===0&&active.map(log)}{tab===5&&extras}
</div>}
