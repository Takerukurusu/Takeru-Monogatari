import SiteImage from "next/image"
import {memoryKind} from "./visual-core"
import {useState,useEffect} from "react"
import {Camera,Plus,ChevronRight,CloudSun} from "lucide-react"
import {Task,effective,seed,bike,blank,tokyo,recurring} from "./data"
import {jp,L,n} from "./language"
import type {Props} from "./life"
export const logs=["故障","库存","维修商","相册"],logsJ=["不具合","在庫","整備店","写真"]
export function Photo({t,change,l}:{t:Task,change:(v:Partial<Task>)=>void,l:L}){
 const [status,S]=useState("")
 return <><label>{l("照片（可选）","写真（任意）")}<input type="file" accept="image/*" onChange={async e=>{
  const file=e.target.files?.[0];if(!file)return
  const form=e.target.form,submit=form?.querySelector<HTMLButtonElement>(".buttons .gold")
  if(submit)submit.disabled=true
  S("…")
  try{
   const img=await createImageBitmap(file),canvas=document.createElement("canvas"),scale=Math.min(1,1500/Math.max(img.width,img.height))
   canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);canvas.getContext("2d")!.drawImage(img,0,0,canvas.width,canvas.height);img.close()
   const b=await new Promise<Blob>((res,rej)=>canvas.toBlob(v=>v?res(v):rej(),"image/jpeg",.85))
   const r=await fetch("/media",{method:"POST",headers:{"x-mou":"photo","Content-Type":"image/jpeg"},body:b})
   if(!r.ok)throw Error()
   const id=(await r.json() as {id:string}).id
   if(form?.isConnected)change({next:id})
   S("")
  }catch{S(l("照片上传失败，可重选或只保存文字","写真を保存できません"))}finally{if(submit)submit.disabled=false}
 }}/></label><small>{status||l("选择后即上传到私人空间。请先遮挡车牌和证件。备份照片请选择完整导出。","選択すると非公開領域に送信。番号等は事前に隠してください。写真付き保存を選択してください。")}</small>{t.next&&<><SiteImage unoptimized width={1} height={1} loading="eager" style={{height:"auto",aspectRatio:"auto"}} className="album" src={"/media?id="+t.next} alt=""/><button type="button" onClick={()=>change({next:""})}>{l("解除关联","リンクを外す")}</button></>}</>
}
export function Memoir({all,open,today,l,ja,log}:Props){
 const completedIds=new Set(log.filter(e=>e.task.status===2).map(e=>e.task.id))
 const entries=all.filter(t=>!t.arch&&(t.section===15||t.section===0&&t.status===2&&!recurring(t)&&(t.date||completedIds.has(t.id))))
 const journal=effective(log),firstDone=new Map<string,string>()
 for(const e of journal)if(e.task.status===2&&!firstDone.has(e.task.id))firstDone.set(e.task.id,tokyo(Date.parse(e.stamp)))
 const seedDone=new Set(seed.filter(a=>a.status===2).map(a=>a.id))
 const events=entries.map(t=>({t,d:t.section===15?t.date:firstDone.has(t.id)&&!seedDone.has(t.id)?firstDone.get(t.id)!:t.date}))
 const marks=[["2026-09-02","购入 V125S","V125S購入"],["2026-12-19","猛物語 6.0 上线","猛物語 6.0 公開"]]
 for(const [d,title,jTitle] of marks)if(!entries.some(t=>t.date===d&&t.title===title))events.push({d,t:{...blank,section:15,date:d,title,jTitle}})
 const [part,Part]=useState(0)
 const chapter=(d:string)=>d<"2026-06-29"?1:d<"2026-10-29"?2:d<"2026-12-19"?3:4
 const [month,Month]=useState(""),[kind,Kind]=useState("")
 const awards=new Set(journal.filter(e=>(e.award||0)>=200).map(e=>e.task.id))
 const options=Array.from(new Set(events.map(e=>e.d.slice(0,7)).filter(d=>/^\d{4}-\d{2}$/.test(d)))).sort().reverse()
 const sorted=events.filter(e=>(!part||chapter(e.d)===part)&&(!month||e.d.startsWith(month))&&(!kind||memoryKind(e.t,awards)===kind)).sort((a,b)=>b.d.localeCompare(a.d))
 return <><button className="add" onClick={()=>open({...blank,section:15,date:today})}><Camera/>{l("写回忆 · 添加照片","思い出を記録")}</button><div className="rail">{l("全部 来日前 初到成田 成家与搬迁 猛物語上线后","すべて 来日前 成田到着 結婚と引越し 公開以降").split(" ").map((x,i)=><button className={i===part?"on":""} key={i} onClick={()=>Part(i)}>{x}</button>)}</div>{(!part||part===1)&&all.filter(t=>t.section===4&&!t.arch&&["澳洲求学","澳洲生活","职业经历"].includes(t.title)).map(t=><button className="line" key={t.id} onClick={()=>open(t)}>{ja?jp(t,"title"):t.title}<ChevronRight/></button>)}<div className="vArchive">
 <select aria-label={l("年月","年月")} value={month} onChange={e=>Month(e.target.value)}>
 <option value="">{l("全部月份","すべての月")}</option>{options.map(d=><option key={d}>{d}</option>)}</select>
 <select aria-label={l("记录类型","記録の種類")} value={kind} onChange={e=>Kind(e.target.value)}>
 {["","photo","milestone","memo","task"].map((k,i)=><option value={k} key={k}>{l("全部 照片 里程碑 回忆 任务","すべて 写真 節目 思い出 任務").split(" ")[i]}</option>)}</select>
 <button className="add" onClick={()=>{Month("");Kind("");Part(0)}}>{l("重置","リセット")}</button></div>
 {!sorted.length&&<p role="status">{l("没有符合条件的记录","該当する記録はありません")}</p>}
 <div className="timeline">{sorted.map(({t,d},i)=><div key={t.id||d}>{d.slice(0,7)!==sorted[i-1]?.d.slice(0,7)&&<h3>{d.slice(0,7).replace("-"," / ")}</h3>}<button onClick={()=>open(t)}><span>{d.slice(8)}</span><div className="grow">{memoryKind(t,awards)==="milestone"&&<small className="vMark">◆ {l("里程碑","節目")}</small>}{ja?jp(t,"title"):t.title}{t.section===15&&<><small>{t.code}　{ja?jp(t,"note"):t.note}</small>{t.next&&<SiteImage unoptimized width={1} height={1} style={{height:"auto",aspectRatio:"auto"}} loading="lazy" src={"/media?id="+t.next} className="album" alt={l("回忆照片","思い出の写真")}/>}</>}</div><ChevronRight/></button></div>)}</div></>
}
export function GarageExtras({all,today,open,l,ja}:Props){
 const [group,G]=useState(0),b=bike(all)
 const points=[[13960,0],[14075,4.89],[14186,4.49],[14302,5.16],...b.entries.filter(t=>t.kind===2&&t.km>14302).sort((a,b)=>a.km-b.km).map(t=>[t.km,t.litres,+t.full])]
 let start=13960,volume=0
 const data=points.slice(1).flatMap(([km,lt,full])=>{volume+=lt;if(full===0)return [];const x=(km-start)/volume;start=km;volume=0;return x>0?[{km,x}]:[]}).slice(-6)
 const monthly=new Map<string,number[]>()
 for(const [m,km] of [["2026-09",12612],["2026-09",13031],["2026-11",13960],["2026-11",14075],["2026-12",14186],["2026-12",14302],...b.entries.filter(t=>t.km).map(t=>[t.date.slice(0,7),t.km])] as [string,number][])monthly.set(m,[...monthly.get(m)||[],km])
 const rows=all.filter(t=>t.section===16&&t.kind===group&&!t.arch)
 const recent=data.at(-1),prior=data.slice(-4,-1),mean=prior.reduce((a,t)=>a+t.x,0)/prior.length
 const [year,Y]=useState(today.slice(0,4)),years=Array.from(new Set(["2026",today.slice(0,4),...b.entries.map(t=>t.date.slice(0,4))])).sort().reverse()
 const costs=b.entries.filter(t=>t.date.startsWith(year)),total=costs.reduce((a,t)=>a+t.cost,year==="2026"?b.cost-b.entries.reduce((a,t)=>a+t.cost,0):0)
 return <><section><h3>{l("车况简报","車両レポート")}</h3><p>{l("换油剩余","オイル交換まで")} {b.remain} km · {l("未解决故障","未解決")} {all.filter(t=>!t.arch&&t.section===16&&!t.kind&&t.status!==2).length}</p>{recent&&prior.length>=3&&recent.x<mean*.8&&<p className="red">{l("本次燃效低于前三次均值两成以上，请核对满箱记录和路况。","直近3回平均より燃費が2割以上低下。給油・走行条件を確認。")}</p>}<div className="chips">{years.map(y=><button key={y} className={y===year?"chosen":""} onClick={()=>Y(y)}>{y}</button>)}</div><p>{l("年度已记投入","年間記録額")}　¥{n(total)}</p><small>{year==="2026"?l("含购车与初始历史合计，后续按记录日期汇总。","購入費と初期合計を含み、追加分は記録日で集計。"):l("按记录日期汇总","記録日別")}</small></section><section><h3>{l("油耗走势","燃費推移")}<em>km/L</em></h3><div className="bars">{data.map(({km,x},i)=><div key={i}><small>{x.toFixed(2)}</small><div><i style={{height:80*x/Math.max(...data.map(a=>a.x)),width:18}}/></div><small>{km}</small></div>)}</div><small>{l("横轴为满箱表显。12/15 为估算，未加满时累计至下次加满。","満タン時の距離。12/15は概算。途中給油分は次回に合算。")}</small>
 <p>{l("累计投入","累計費用")} ≈ ¥{(b.cost/(b.km-12612)).toFixed(2)}/km</p><small>{l("含车价，以购入约 12,612 km 为起点。","車両代込み。購入時約12,612km。")}</small>
 <p>{l("燃油费","燃料費")} ≈ ¥{((2556+b.entries.filter(t=>t.kind===2&&t.km>14302).reduce((a,t)=>a+t.cost,0))/(Math.max(14302,...b.entries.filter(t=>t.kind===2).map(t=>t.km))-13960)).toFixed(2)}/km</p><small>{l("从 13,960 km 至最近加油，按已记油费。","13,960kmから最終給油までの記録分。")}</small></section>
 <details className="panel"><summary>{l("月内已记录里程","月内の記録距離")}</summary>{Array.from(monthly).sort().reverse().map(([m,v])=><div key={m} className="line">{m}<em>{v.length>1?Math.max(...v)-Math.min(...v)+" km":"—"}</em></div>)}<small>{l("仅计算月内最大与最小表显差。","月内の最大・最小の差のみ。")}</small></details>
 <div className="rail">{(ja?logsJ:logs).map((x,i)=><button key={i} className={i===group?"on":""} onClick={()=>G(i)}>{x}</button>)}</div>
 <button className="add" onClick={()=>open({...blank,section:16,kind:group,date:today,km:b.km})}><Plus/>{(ja?logsJ:logs)[group]}</button>
 {rows.map(t=><section key={t.id} onClick={()=>open(t)}><small>{t.date} · {n(t.km)} km</small><h3>{ja?jp(t,"title"):t.title}<em>{group===0?(t.status===2?l("已解决","解決"):l("跟进中","確認中")):t.code}</em></h3><p>{ja?jp(t,"note"):t.note}</p>{t.next&&<SiteImage unoptimized width={1} height={1} loading="eager" style={{height:"auto",aspectRatio:"auto"}} className="album" src={"/media?id="+t.next} alt=""/>}</section>)}
 {group===3&&<SiteImage unoptimized width={1080} height={1440} loading="eager" style={{height:"auto"}} className="album" onError={e=>{e.currentTarget.style.display="none"}} src="/v161s.jpg" alt="V161S"/>}
 {group===0&&<small>{l("历史备忘 · 怠速熄火、急加速异响，排查结果待核。","過去のメモ・エンストと加速時の異音。結果未確認。")}</small>}
 {group===1&&<small>{l("12/05 旧记录 · R9000 约余 3 L，当前库存待盘点。","12/05時点 R9000 約3 L。要棚卸し。")}</small>}
 {group===2&&<small>CF モーターサイクル · 161 cc / CVT<br/>元輝君 · YSS / D307</small>}</>
}
export {Sprites} from "./Street"
export function Weather({on,set,l}:{on:boolean,set:()=>void,l:L}){
 return <><button className="line" onClick={set}><CloudSun/>{l("成田天气联动","成田の天気")}<em>{on?"ON":"OFF"}</em></button><small>{l("固定城市，不申请定位。获取失败使用原场景。","位置情報なし。失敗時は元の演出。")} <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a></small></>
}
export function useSky(on:boolean){
 const [code,C]=useState<number|null>(null)
 useEffect(()=>{if(!on)return;let valid=true;const check=()=>fetch("/sky").then(r=>r.json() as Promise<{code:number|null}>).then(a=>{if(valid)C(a.code)}).catch(()=>{if(valid)C(null)});check();const t=setInterval(check,1800000);return()=>{valid=false;clearInterval(t)}},[on])
 return on?code:null
}
export function Pathways({all,open,ja,l,log}:Props){
 const routes=[["职业","仕事","s21","s1","q6"],["安居","住まい","q28","q30","s17","s6"],["车辆","車両","q25","q40","s16","s9"],["宠物来日","ペット","q39","q22","s0","s5"]]
 return <section><h3>{l("成长路线","成長の軌跡")}</h3>{routes.map(([cn,j,...ids])=>{
 const rows=ids.map(id=>all.find(t=>t.id===id)!).filter(t=>t&&!t.arch),next=rows.find(t=>t.status!==2)
 return <details key={cn}><summary>{ja?j:cn}<em>{rows.filter(t=>t.status===2).length} / {rows.length}</em><ChevronRight/></summary>{rows.map(t=><button className="line" key={t.id} onClick={()=>open(t)}><span className="grow">{ja?jp(t,"title"):t.title}<small>{t.status===2?(t.date||effective(log).find(e=>e.task.id===t.id&&e.task.status===2)?.stamp.slice(0,10)||"✓"):t===next?(ja?jp(t,"next"):t.next):""}</small></span><em>{t.status===2?"✓":t===next?l("下一步","次へ"):"…"}</em></button>)}</details>})}</section>
}
