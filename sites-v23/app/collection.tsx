import SiteImage from "next/image"
import {memoirChapter,vehicleHistory} from "./profile-presentation"
import {memoirPeriod} from "./memoir-period"
import {memoryKind} from "./visual-core"
import {useState,useEffect,useRef} from "react"
import {Camera,Plus,ChevronRight,CloudSun} from "lucide-react"
import {Task,effective,fixtureBaseline,bike,blank,tokyo,recurring} from "./data"
import {jp,L,n} from "./language"
import type {Props} from "./life"
export const logs=["故障","库存","维修商","相册"],logsJ=["不具合","在庫","整備店","写真"]
export function Photo({t,change,l}:{t:Task,change:(v:Partial<Task>)=>void,l:L}){
 const [status,S]=useState("")
 const generation=useRef(0)
 return <><label>{l("照片（可选）","写真（任意）")}<input type="file" accept="image/*" onChange={async e=>{
  const file=e.target.files?.[0];if(!file)return
  const mine=++generation.current
  const form=e.target.form,submit=form?.querySelector<HTMLButtonElement>(".buttons .gold")
  if(submit)submit.disabled=true
  S("…")
  // Bound the whole pick-to-upload: submit stays disabled while uploading,
  // so a hung request on a slow network must not block saving forever.
  // An aborted upload may still land as an unreferenced private object.
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000)
  try{
   const img=await createImageBitmap(file),canvas=document.createElement("canvas"),scale=Math.min(1,1500/Math.max(img.width,img.height))
   canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);canvas.getContext("2d")!.drawImage(img,0,0,canvas.width,canvas.height);img.close()
   const b=await new Promise<Blob>((res,rej)=>canvas.toBlob(v=>v?res(v):rej(),"image/jpeg",.85))
   if(mine!==generation.current)return
   const r=await fetch("/media",{method:"POST",headers:{"x-mou":"photo","Content-Type":"image/jpeg"},body:b,signal:controller.signal})
   if(!r.ok)throw Error()
   const id=(await r.json() as {id:string}).id
   if(mine===generation.current&&form?.isConnected)change({next:id})
   if(mine===generation.current)S("")
  }catch{if(mine===generation.current)S(l("照片上传失败，可重选或只保存文字","写真を保存できません"))}finally{clearTimeout(timer);if(mine===generation.current&&submit)submit.disabled=false}
 }}/></label><small role="status">{status||l("选择后即上传到私人空间。请先遮挡车牌和证件。备份照片请选择完整导出。","選択すると非公開領域に送信。番号等は事前に隠してください。写真付き保存を選択してください。")}</small>{t.next&&<><SiteImage unoptimized width={1} height={1} loading="eager" style={{height:"auto",aspectRatio:"auto"}} className="album" src={"/media?id="+t.next} alt={l("已关联的照片","関連付けた写真")}/><button type="button" onClick={()=>change({next:""})}>{l("解除关联","リンクを外す")}</button></>}</>
}
export function Memoir({all,open,today,l,ja,log,baseline}:Props){
 const base=baseline??fixtureBaseline
 const completedIds=new Set(log.filter(e=>e.task.status===2).map(e=>e.task.id))
 const entries=all.filter(t=>!t.arch&&(t.section===15||t.section===0&&t.status===2&&!recurring(t,base)&&(t.date||completedIds.has(t.id))))
 const journal=effective(log),firstDone=new Map<string,string>()
 for(const e of journal)if(e.task.status===2&&!firstDone.has(e.task.id))firstDone.set(e.task.id,tokyo(Date.parse(e.stamp)))
 const seedDone=new Set(base.tasks.filter(a=>a.status===2).map(a=>a.id))
 const events=entries.map(t=>({t,d:t.section===15?t.date:firstDone.has(t.id)&&!seedDone.has(t.id)?firstDone.get(t.id)!:t.date}))
 const marks=base.profilePresentation?.memoirMarks??[]
 for(const [d,title,jTitle] of marks)if(!entries.some(t=>t.date===d&&t.title===title))events.push({d,t:{...blank,section:15,date:d,title,jTitle}})
 const [part,Part]=useState(0)
 const chapter=(d:string)=>memoirChapter(d,base.profilePresentation?.memoirChapters)+1
 const [month,Month]=useState(""),[kind,Kind]=useState("")
 const awards=new Set(journal.filter(e=>(e.award||0)>=200).map(e=>e.task.id))
 const options=Array.from(new Set(events.map(e=>e.d.slice(0,7)).filter(d=>/^\d{4}-\d{2}$/.test(d)))).sort().reverse()
 const eligible=events.filter(e=>(!part||chapter(e.d)===part)&&(!kind||memoryKind(e.t,awards)===kind))
 const {rows,dayCount,monthCount,lookingBack}=memoirPeriod(eligible,today,month)
 const sorted=rows.sort((a,b)=>b.d.localeCompare(a.d))
 return <><button type="button" className="add" onClick={()=>open({...blank,section:15,date:today})}><Camera/>{l("写回忆 · 添加照片","思い出を記録")}</button><div className="rail">{l("全部 来日前 初到成田 成家与搬迁 猛物語上线后","すべて 来日前 成田到着 結婚と引越し 公開以降").split(" ").map((x,i)=><button type="button" className={i===part?"on":""} aria-pressed={i===part} key={i} onClick={()=>Part(i)}>{x}</button>)}</div>{!lookingBack&&(!part||part===1)&&all.filter(t=>t.section===4&&!t.arch&&["澳洲求学","澳洲生活","职业经历"].includes(t.title)).map(t=><button type="button" className="line" key={t.id} onClick={()=>open(t)}>{ja?jp(t,"title",baseline):t.title}<ChevronRight/></button>)}<div className="vArchive">
 <select aria-label={l("年月","年月")} value={month} onChange={e=>Month(e.target.value)}>
 <option value="">{l("全部月份","すべての月")}</option>
 {(dayCount>0||month==="day")&&<option value="day">{l("那年今天","過去の今日")} · {dayCount}</option>}
 {(monthCount>0||month==="month")&&<option value="month">{l("往年本月","過去の同月")} · {monthCount}</option>}
 {options.map(d=><option key={d}>{d}</option>)}</select>
 <select aria-label={l("记录类型","記録の種類")} value={kind} onChange={e=>Kind(e.target.value)}>
 {["","photo","milestone","memo","task"].map((k,i)=><option value={k} key={k}>{l("全部 照片 里程碑 回忆 任务","すべて 写真 節目 思い出 任務").split(" ")[i]}</option>)}</select>
 <button type="button" className="add" onClick={()=>{Month("");Kind("");Part(0)}}>{l("重置","リセット")}</button></div>
 {!sorted.length&&<p role="status">{l("没有符合条件的记录","該当する記録はありません")}</p>}
 <div className="timeline">{sorted.map(({t,d},i)=><div key={t.id||d}>{d.slice(0,7)!==sorted[i-1]?.d.slice(0,7)&&<h3>{d.slice(0,7).replace("-"," / ")}{lookingBack&&<em>{Number(today.slice(0,4))-Number(d.slice(0,4))}{l(" 年前","年前")}</em>}</h3>}<button type="button" onClick={()=>open(t)}><span>{d.slice(8)}</span><div className="grow">{memoryKind(t,awards)==="milestone"&&<small className="vMark">◆ {l("里程碑","節目")}</small>}{ja?jp(t,"title",baseline):t.title}{t.section===15&&<><small>{t.code}　{ja?jp(t,"note",baseline):t.note}</small>{t.next&&<SiteImage unoptimized width={1} height={1} style={{height:"auto",aspectRatio:"auto"}} loading="lazy" src={"/media?id="+t.next} className="album" alt={l("回忆照片","思い出の写真")}/>}</>}</div><ChevronRight/></button></div>)}</div></>
}
export function GarageExtras({all,today,open,l,ja,baseline}:Props){
 const [group,G]=useState(0),b=bike(all,baseline),p=baseline?.profilePresentation
 const [year,Y]=useState(today.slice(0,4))
 const {data,monthly,years,total,distance,fuelDistance,fuelTotal}=vehicleHistory(b,today,year,p)
 const rows=all.filter(t=>t.section===16&&t.kind===group&&!t.arch)
 const recent=data.at(-1),prior=data.slice(-4,-1),mean=prior.reduce((a,t)=>a+t.x,0)/prior.length
 return <><section><h3>{l("车况简报","車両レポート")}</h3><p>{l("换油剩余","オイル交換まで")} {b.remain} km · {l("未解决故障","未解決")} {all.filter(t=>!t.arch&&t.section===16&&!t.kind&&t.status!==2).length}</p>{recent&&prior.length>=3&&recent.x<mean*.8&&<p className="red">{l("本次燃效低于前三次均值两成以上，请核对满箱记录和路况。","直近3回平均より燃費が2割以上低下。給油・走行条件を確認。")}</p>}<div className="chips">{years.map(y=><button type="button" key={y} className={y===year?"chosen":""} aria-pressed={y===year} onClick={()=>Y(y)}>{y}</button>)}</div><p>{l("年度已记投入","年間記録額")}　¥{n(total)}</p><small>{p&&year===p.vehicleAnnualBaseYear?l("含购车与初始历史合计，后续按记录日期汇总。","購入費と初期合計を含み、追加分は記録日で集計。"):l("按记录日期汇总","記録日別")}</small></section><section><h3>{l("油耗走势","燃費推移")}<em>km/L</em></h3><div className="bars" role="img" aria-label={l("油耗走势：","燃費推移：")+data.map(({km,x})=>km+" km "+x.toFixed(2)+" km/L").join(", ")}>{data.map(({km,x},i)=><div key={i}><small>{x.toFixed(2)}</small><div><i style={{height:80*x/Math.max(...data.map(a=>a.x)),width:18}}/></div><small>{km}</small></div>)}</div><small>{p?.garageSummary?l(...p.garageSummary.fuelChartNote):l("横轴为满箱表显，未加满时累计至下次加满。","満タン時の距離。途中給油分は次回に合算。")}</small>
 <p>{l("行驶成本","走行費用")} · {distance>0?"¥"+(b.cost/distance).toFixed(2)+"/km":"—"}</p>{p?.garageSummary&&<small>{l(...p.garageSummary.distanceNote)}</small>}
 <p>{l("燃料成本","燃料費")} · {fuelDistance>0?"¥"+(fuelTotal/fuelDistance).toFixed(2)+"/km":"—"}</p>{p?.garageSummary&&<small>{l(...p.garageSummary.fuelDistanceNote)}</small>}</section>
 <details className="panel"><summary>{l("月内已记录里程","月内の記録距離")}</summary>{Array.from(monthly).sort().reverse().map(([m,v])=><div key={m} className="line">{m}<em>{v.length>1?Math.max(...v)-Math.min(...v)+" km":"—"}</em></div>)}<small>{l("仅计算月内最大与最小表显差。","月内の最大・最小の差のみ。")}</small></details>
 <div className="rail">{(ja?logsJ:logs).map((x,i)=><button type="button" key={i} className={i===group?"on":""} aria-pressed={i===group} onClick={()=>G(i)}>{x}</button>)}</div>
 <button type="button" className="add" onClick={()=>open({...blank,section:16,kind:group,date:today,km:b.km})}><Plus/>{(ja?logsJ:logs)[group]}</button>
 {rows.map(t=><section key={t.id} tabIndex={0} role="button" aria-label={l("打开记录：","記録を開く：")+(ja?jp(t,"title",baseline):t.title)} onClick={()=>open(t)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();open(t)}}}><small>{t.date} · {n(t.km)} km</small><h3>{ja?jp(t,"title",baseline):t.title}<em>{group===0?(t.status===2?l("已解决","解決"):l("跟进中","確認中")):t.code}</em></h3><p>{ja?jp(t,"note",baseline):t.note}</p>{t.next&&<SiteImage unoptimized width={1} height={1} loading="eager" style={{height:"auto",aspectRatio:"auto"}} className="album" src={"/media?id="+t.next} alt=""/>}</section>)}
 {group===3&&(p?<SiteImage unoptimized width={1080} height={1440} loading="lazy" style={{height:"auto"}} className="album" onError={e=>{e.currentTarget.style.display="none"}} src="/media?asset=vehicle" alt={p.vehicleIdentity.name}/>:<p>{l("真实图片不包含在公开示例中","実車写真は公開例に含まれません")}</p>)}
 {group===0&&<small>{p?l(...p.garageFooter[0]):l("按检查记录跟进。","点検記録を確認。")}</small>}
 {group===1&&<small>{p?l(...p.garageFooter[1]):l("库存以实际记录为准。","在庫は実際の記録を参照。")}</small>}
 {group===2&&<small style={{whiteSpace:"pre-line"}}>{p?l(...p.garageFooter[2]):l("以改装记录为准","改造記録を参照")}</small>}</>
}
export {Sprites} from "./Street"
export function Weather({on,set,l}:{on:boolean,set:()=>void,l:L}){
 return <><button type="button" className="line" aria-pressed={on} onClick={set}><CloudSun/>{l("成田天气联动","成田の天気")}<em>{on?"ON":"OFF"}</em></button><small>{l("固定成田，不申请定位。离线、获取失败或过期时使用季节场景。","成田固定・位置情報なし。オフライン・失敗・期限切れ時は季節表示。")} <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" aria-label={l("Open-Meteo（在新窗口打开）","Open-Meteo（新しいウィンドウで開く）")}>Open-Meteo</a></small></>
}
export {useSky} from "./sky-hook"
export function Pathways({all,open,ja,l,log,baseline}:Props){
 const routes=[["职业","仕事","s21","s1","q6"],["安居","住まい","q28","q30","s17","s6"],["车辆","車両","q25","q40","s16","s9"],["宠物来日","ペット","q39","q22","s0","s5"]]
 return <section><h3>{l("成长路线","成長の軌跡")}</h3>{routes.map(([cn,j,...ids])=>{
 const rows=ids.map(id=>all.find(t=>t.id===id)!).filter(t=>t&&!t.arch),next=rows.find(t=>t.status!==2)
 return <details key={cn}><summary>{ja?j:cn}<em>{rows.filter(t=>t.status===2).length} / {rows.length}</em><ChevronRight/></summary>{rows.map(t=><button type="button" className="line" key={t.id} onClick={()=>open(t)}><span className="grow">{ja?jp(t,"title",baseline):t.title}<small>{t.status===2?(t.date||effective(log).find(e=>e.task.id===t.id&&e.task.status===2)?.stamp.slice(0,10)||"✓"):t===next?(ja?jp(t,"next",baseline):t.next):""}</small></span><em>{t.status===2?"✓":t===next?l("下一步","次へ"):"…"}</em></button>)}</details>})}</section>
}
