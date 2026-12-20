import {privateInfo} from "./data"
import {Workshop} from "./Street"
import {useEffect,useState} from "react"
import {Gauge,Droplet,Plus,ChevronRight,Camera,TriangleAlert} from "lucide-react"
import {bike,Task,garageTypes,garageJa,expenseJa,expenseNames} from "./data"
import {L,n,jp} from "./language"
export function Garage({arrival,suit,motor,all,l,ja,edit,add,service:cycle,extras}:{arrival?:"left"|"right",suit:number,motor:number,extras:React.ReactNode,service:React.ReactNode,all:Task[],l:L,ja:boolean,edit:(t:Task)=>void,add:(kind:number)=>void}){
const {service,mods,fuel}=privateInfo()
const [side,Side]=useState(arrival)
const [real,Real]=useState(false),[tab,T]=useState(0),[photo,F]=useState(false)
const [image,Image]=useState(""),[imageState,ImageState]=useState<"loading"|"ready"|"missing"|"error">("loading"),[imageRev,ImageRev]=useState(0),[chosen,Chosen]=useState<File|null>(null),[uploading,Uploading]=useState(false),[photoNote,PhotoNote]=useState("")
useEffect(()=>{
 if(!real)return
 let live=true,url=""
 const controller=new AbortController()
 fetch("/vehicle-photo",{cache:"no-store",signal:controller.signal}).then(async r=>{
  if(!live)return
  if(r.status===404){Image("");ImageState("missing");return}
  if(!r.ok||r.headers.get("content-type")!=="image/jpeg")throw Error()
  const b=await r.blob()
  if(!live)return
  url=URL.createObjectURL(b);Image(url);ImageState("ready")
 }).catch(()=>{if(live){Image("");ImageState("error")}})
 return()=>{live=false;controller.abort();if(url)URL.revokeObjectURL(url)}
},[real,imageRev])
function showReal(){Side(undefined);Image("");ImageState("loading");Real(true)}
async function uploadPhoto(){
 if(!chosen||uploading)return
 if(chosen.type!=="image/jpeg"||chosen.size>3000000||chosen.size<4){PhotoNote(l("请选择 3 MB 以内的 JPEG 照片。","3 MB 以下の JPEG 写真を選択してください。"));return}
 Uploading(true);PhotoNote("")
 try{
  // Check browser decoding before replacing the existing stored photo.
  const preview=URL.createObjectURL(chosen)
  try{const img=document.createElement("img");img.src=preview;await img.decode()}finally{URL.revokeObjectURL(preview)}
  const r=await fetch("/vehicle-photo",{method:"POST",headers:{"Content-Type":"image/jpeg"},body:chosen,cache:"no-store"})
  if(!r.ok)throw Error()
  Chosen(null);Image("");ImageState("loading");ImageRev(x=>x+1)
  PhotoNote(l("上传已回读验证，正在重新加载。","保存内容を確認済みです。再読込中。"))
 }catch{PhotoNote(l("上传未确认，请重新读取照片后再决定是否重试。","アップロード未確認。再読込してから再試行してください。"))}
 finally{Uploading(false)}
}
const {km,date,remain,due,oil,totals,cost,entries}=bike(all)
const active=entries.filter(t=>[true,[1,3].includes(t.kind),t.kind===4,t.cost>0,t.kind===2][tab])
const logs=entries.filter(t=>t.kind===2).sort((a,b)=>b.km-a.km)
function log(t:Task){const i=logs.indexOf(t),prev=logs[i+1],rate=(t.km-(prev?.km||0))/t.litres
return <button className="line" key={t.id} onClick={()=>edit(t)}><span className="grow"><small>{t.date}　{t.km?n(t.km)+" km":""}　{t.cost?"¥"+n(t.cost):""}</small>{ja?jp(t,"title"):t.title}{t.kind===2&&<small>{t.litres} L　{t.full&&prev?.full&&prev.date<=t.date&&rate>0?"≈ "+rate.toFixed(2)+" km/L":l("未计油耗","燃費未計算")}</small>}</span><ChevronRight/></button>}
return <div className="garage">
<div className="chips"><button className={!real?"chosen":""} onClick={()=>Real(false)}>{l("像素车库","ガレージ")}</button><button className={real?"chosen":""} onClick={()=>{if(!real)showReal()}}><Camera/>{l("实车","実車")}</button></div>{!real?<Workshop arrival={side} parts={i=>{T(0);requestAnimationFrame(()=>{const group=document.getElementById("service-parts");if(i===undefined)group?.scrollIntoView({block:"center"});else group?.querySelectorAll("button")[i]?.click()})}} suit={suit} motor={motor} ja={ja} open={()=>{T(0);document.querySelector(".garage .metrics")?.scrollIntoView({block:"center"})}}/>:<><div className="photo" onClick={()=>{if(imageState==="ready")F(!photo)}}>{imageState==="ready"&&image?<img src={image} alt="Suzuki Address V125S" className={photo?"expand":""} onError={()=>{Image("");ImageState("error")}}/>:<p role="status">{imageState==="loading"?l("正在读取照片…","写真の読込中…"):imageState==="missing"?l("尚未上传实车照片","車両写真が未登録です"):l("照片暂不可用","写真を表示できません")}</p>}<div><small>SUZUKI　/　2015</small><h1>V161S</h1><small>Address V125S　·　CF4MA</small><small>161 cc　·　{l("限量灰","限定グレー")}</small></div>{imageState==="ready"&&<button aria-label={l("查看原图","写真を表示")}><Camera/></button>}</div>
<section className="panel"><label>{l("选择实车 JPEG 照片","車両のJPEG写真を選択")}<input type="file" accept="image/jpeg" disabled={uploading} onChange={e=>{Chosen(e.target.files?.[0]??null);PhotoNote("");e.target.value=""}}/></label>
{chosen&&<button className="add" disabled={uploading} onClick={uploadPhoto}>{uploading?l("上传中…","アップロード中…"):l("确认上传并替换照片","写真を保存・更新する")}</button>}
<button className="add" disabled={uploading} onClick={()=>{Image("");ImageState("loading");ImageRev(x=>x+1)}}>{l("重新读取照片","写真を再読込")}</button>{photoNote&&<small role="status">{photoNote}</small>}</section></>}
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
