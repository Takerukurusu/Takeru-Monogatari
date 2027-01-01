import {useState} from "react"
import {Wallet,ChevronRight,Eye,EyeOff,Clock,Plus,CalendarDays,Activity,TriangleAlert,TrendingUp} from "lucide-react"
import {Task,EventRow,blank,accounts,banksJa,funds,maintenance,bike,school,tokyo,fixtureBaseline,PUBLIC_FIXTURE_DATE,effective,restore,Baseline} from "./data"
import {L,n,jp,stats,statsJ} from "./language"
export type Props={all:Task[],log:EventRow[],today:string,ja:boolean,l:L,open:(t:Task)=>void,baseline?:Baseline&{date?:string}}
export const acct=[...accounts,"收入","支出"],acctJ=[...banksJa,"収入","支出"]
export const parts=["空气滤芯","火花塞","传动皮带","前后刹车","轮胎","电瓶","自赔责保险"],partsJ=["エアフィルター","プラグ","ベルト","前後ブレーキ","タイヤ","バッテリー","自賠責"]
export const lessons=["休息日","上课日","待确认"],lessonsJ=["休校","登校","要確認"]
const mm=(month:string,i:number)=>{const d=new Date(month+"-01");d.setUTCMonth(d.getUTCMonth()+i);return d.toISOString().slice(0,7)}
export function Finance({all,today,ja,l,open,baseline,reveal=false,onReveal}:Props & {reveal?:boolean,onReveal?:(value:boolean)=>void}){
 const [localReveal,LocalReveal]=useState(false),[month,M]=useState(today.slice(0,7))
 const shown=onReveal?reveal:localReveal,hide=!shown,H=(value:boolean)=>{if(onReveal)onReveal(!value);else LocalReveal(!value)}
 const accountNames=[...(baseline?.profileDefaults?.accounts??accounts),"收入","支出"],accountNamesJ=[...(baseline?.profileDefaults?.banksJa??banksJa),"収入","支出"]
 const names=ja?accountNamesJ:accountNames,rows=all.filter(t=>t.section===10&&(!t.arch||t.id.startsWith("linked-")&&t.code!=="detached"))
 const {asset,debt,net,amounts,dates,cashflow}=funds(all,today,baseline)
 const money=(a:number|null)=>a===null?l("未核实","未確認"):hide?"••••••":"¥"+n(a)
 function add(kind:number){
  const id=kind<6?"bal-"+kind+"-"+today:""
  const old=rows.find(t=>t.id===id)
  open(old||{...blank,section:10,kind,id,title:accountNames[kind],jTitle:accountNamesJ[kind],date:today,cost:amounts[kind]??0})
 }
 const [inc,out]=cashflow(month)
 const datesAll=[...new Set([...(baseline?.profilePresentation?[baseline.profilePresentation.chartInitialDate]:[]),...rows.filter(t=>t.kind<6).map(t=>t.date)])].filter(d=>d&&d<=today).sort().slice(-6)
 const points=datesAll.map(d=>funds(all,d,baseline).asset),max=Math.max(1,...points)
 const bars=Array.from({length:6},(_,i)=>mm(month,i-5)).map(m=>({m,v:cashflow(m)}))
 const high=Math.max(1,...bars.flatMap(a=>a.v))
 return <>
 <section className="ledger"><div className="between"><h3><Wallet/>{l("日本资金","国内資金")}</h3><button type="button" className="icon" aria-label={l("切换摘要隐私","概要のプライバシー切替")} aria-pressed={shown} onClick={()=>H(!hide)}>{hide?<Eye/>:<EyeOff/>}</button></div>
 <small>{l("已记录余额合计","記録済み残高の合計")}</small><h2>{money(asset)}</h2>
 <div className="pair"><div><small>{l("已知应付","確認済み負債")}</small>{money(amounts.slice(4).every(v=>v===null)?null:debt)}</div><div><small>{l("估算净资产","推定純資産")}</small>{money(net)}</div></div>
 <small>{l("各项取最近一次余额。未填不视为零，现金和负债核实后显示净资产。","各項目の最終残高。未入力はゼロとせず、現金と負債を確認後に純資産を表示。")}</small>
 <details><summary><Wallet/>{l("账户与应付明细","口座と負債")}<ChevronRight/></summary>{names.slice(0,6).map((a,i)=><button type="button" key={a} className="line" onClick={()=>add(i)}><span className="grow">{a}<small>{dates[i]||"—"}</small></span><em>{money(amounts[i])}</em><ChevronRight/></button>)}
 </details>{!hide&&<details><summary><TrendingUp/>{l("资金变化","残高推移")}</summary>{datesAll.map((d,i)=><div key={d}><div className="between"><small>{d}</small><span>{money(points[i])} {i>0&&"  ("+(points[i]>=points[i-1]?"+":"")+n(points[i]-points[i-1])+")"}</span></div><div className="track" aria-hidden="true"><i style={{width:points[i]/Math.max(max,1)*100+"%"}}/></div></div>)}{points.length===1&&<small>{l("第二次记录后显示变化。","次回記録から差額を表示。")}</small>}</details>}</section>
 <section><div className="between"><h3>{l("月度收支","月間収支")}</h3><input className="month" type="month" aria-label={l("月度收支月份","月間収支の月")} value={month} onChange={e=>{if(e.target.value)M(e.target.value)}}/></div>
 <div className="pair"><button type="button" className="add" onClick={()=>add(6)}><Plus/>{names[6]}</button><button type="button" className="add" onClick={()=>add(7)}><Plus/>{names[7]}</button></div>
 <div className="between"><span className="s2">{money(inc)}</span><span className="red">{money(out)}</span><b>{l("结余","差引")} {money(inc-out)}</b></div>
 {!hide&&<div className="bars">{bars.map(({m,v})=><button type="button" key={m} aria-pressed={m===month} aria-label={l(`${m} 收入 ${money(v[0])} 支出 ${money(v[1])}`,`${m} 収入 ${money(v[0])} 支出 ${money(v[1])}`)} onClick={()=>M(m)}><div>{v.map((a,i)=><i key={i} style={{height:Math.max(1,a/high*78)}}/>)}</div><small>{m.slice(5)}</small></button>)}</div>}
 <p className="muted">{l("只统计已记流水。收支与账户余额分开，车辆消费不会自动扣两次。","記録済みの入出金のみ。口座残高とは別管理で車両費の二重控除を防ぎます。")}</p>
 {rows.filter(a=>a.date.startsWith(month)).sort((a,b)=>b.date.localeCompare(a.date)).map(t=><button type="button" key={t.id} className="line" onClick={()=>open(t)}><span>{names[t.kind]}<small>{t.date} · {hide?"":ja?jp(t,"note",baseline):t.note}</small></span><em>{money(t.cost)}</em></button>)}
 {!rows.some(t=>t.kind>=6&&t.date.startsWith(month))&&<small>{l("本月尚无流水","この月の入出金は未登録")}</small>}</section></>
}
export function Service({all,ja,l,today,open,baseline}:Props){
 const items=maintenance(all,today,baseline),b=bike(all,baseline)
 return <section id="service-parts"><h3><Activity/>{l("保养周期","整備サイクル")}</h3><small>{l("按原保养计划或自设节点提醒。点开更新检查记录，费用另记。","従来の計画・設定した時期で案内。タップで更新。費用は別途記録。")}</small>
 {items.map(({kind:k,from,last,target,due,left,days,alert,service})=>{
 const id="maint-"+k,old=all.find(t=>t.id===id&&!t.arch)
 const history=baseline?.profilePresentation?l(...baseline.profilePresentation.maintenanceHistory[k]):l("暂无记录","記録なし")
 return <button type="button" key={id} className="line" onClick={()=>open({...blank,section:11,id,kind:k,title:parts[k],jTitle:partsJ[k],...old,date:last,km:from,due,cost:target})}><span className="grow"><strong>{ja?partsJ[k]:parts[k]}</strong><small>{last} · {from?l("约行驶 ","走行 約")+n(Math.max(0,b.km-from))+" km":(last?Math.max(0,Math.round((Date.parse(today)-Date.parse(last))/86400000)):0)+l(" 天"," 日")}</small><small>{service?service.title+" · "+l("请核对下次节点","次回時期を確認"):old?(ja?jp(old,"note",baseline):old.note):history}</small>{target>from&&from>0&&<progress aria-label={ja?partsJ[k]:parts[k]} value={Math.max(0,b.km-from)} max={target-from}/>}<small className={alert?"red":"s2"}>{target? n(target)+" km · "+(left!<=0?l("已到里程","点検時期"):l("余 ","残り ")+n(left!)+" km"):""} {due?due+" · "+(days!<=0?l("到期","期限到来"):days!+l(" 天","日")):""}{!target&&!due&&l("设置检查节点","点検時期を設定")}</small></span>{alert?<TriangleAlert/>:<ChevronRight/>}</button>
 })}</section>
}
export function Calendar({all,open,l,ja,today,baseline}:Props){
 const [day,D]=useState(today),v=school(day,all,baseline)
 return <details className="panel"><summary><CalendarDays/>{l("校历","登校日")}<em>{(ja?lessonsJ:lessons)[school(today,all,baseline)]}</em></summary>
 <small>{l("可按实际校历逐日指定。","実際の予定を個別に指定できます。")}</small>
 <input type="date" aria-label={l("校历日期","登校日の日付")} value={day} onChange={e=>D(e.target.value||today)}/>
 <button type="button" className="line" onClick={()=>open(all.find(t=>t.id==="cal-"+day)||{...blank,section:13,kind:v,title:"校历",jTitle:"登校日",date:day,id:"cal-"+day})}>{day}<em>{(ja?lessonsJ:lessons)[v]}</em><ChevronRight/></button></details>
}
export function Contact({all,l,ja,open,today,person,baseline}:{person:Task}&Props){
 const records=all.filter(t=>t.section===12&&!t.arch&&t.next===person.id).sort((a,b)=>b.date.localeCompare(a.date))
 return <details><summary><Clock/>{l("互动记录","交流履歴")} · {records.length}</summary>
 {records.map(t=><button type="button" className="line" key={t.id} onClick={()=>open(t)}><span><small>{t.date}</small>{ja?jp(t,"note",baseline):t.note}</span></button>)}
 <button type="button" className="add" onClick={()=>open({...blank,section:12,date:today,next:person.id,title:person.title,jTitle:jp(person,"title",baseline)})}><Plus/>{l("添加互动","交流を記録")}</button></details>
}
export function Growth({log,l,ja,baseline}:Props){
 const base=baseline??fixtureBaseline
 const rows=[{task:base.tasks.find(t=>t.id==="r1-1")!,stamp:baseline?.date??PUBLIC_FIXTURE_DATE},...effective(log).filter(e=>e.task.id==="r1-1")]
 const grade=(t:Task)=>t.note.split("｜").map(s=>s.trim().split(" ").pop())
 return <details className="panel"><summary><TrendingUp/>{l("属性变化","ランク履歴")}</summary><small>{l("以已保存评级为准，缺少记录不推测。","保存した評価のみ表示。")}</small>
 {rows.map((e,i)=>{const a=grade(e.task),b=i?grade(rows[i-1].task):[];return <article className="line" key={i}><span><small>{e.stamp.slice(0,10)}　{i===0&&l("初始记录","初期記録")}</small>{a.map((k,j)=>k!==b[j]?(ja?statsJ:stats)[j]+" "+(b[j]?b[j]+" → ":"")+k:"").filter(Boolean).join(" · ")||"—"}</span></article>})}</details>
}
export function YearView({log,year,l,baseline}:Pick<Props,"log"|"l"|"ja"|"baseline">&{year:number}){
 const a=effective(log).filter(e=>tokyo(Date.parse(e.stamp)).startsWith(""+year))
 const months=Array.from({length:12},(_,i)=>a.filter(e=>+tokyo(Date.parse(e.stamp)).slice(5,7)===i+1))
 const xp=months.map(m=>m.reduce((sum,e)=>sum+(e.award||0),0)),peak=Math.max(1,...xp)
 const cars=restore(effective(log).filter(e=>+tokyo(Date.parse(e.stamp)).slice(0,4)<=year),tokyo(),baseline??fixtureBaseline).all
 const rows=cars.filter(t=>(!t.arch||t.id.startsWith("linked-")&&t.code!=="detached")&&t.date.startsWith(String(year)))
 const sums=[6,7].map(k=>rows.filter(t=>t.section===10&&t.kind===k).reduce((s,t)=>s+t.cost,0))
 const rides=cars.filter(t=>t.section===7&&t.date.startsWith(String(year))),prior=bike(cars.filter(t=>t.date<year+"-01-01"),baseline).km
 return <section><h3>{l("经验变化","経験値の推移")}</h3><div className="bars" aria-hidden="true">{xp.map((x,i)=><div key={i}><div><i style={{height:Math.max(2,80*x/peak)}}/></div><small>{i+1}</small></div>)}</div>
 <small>{xp.map((x,i)=>x?(i+1)+"月 +"+x+" EXP":"").filter(Boolean).join(" · ")||l("本年度暂无新增经验","この年の追加経験値なし")}</small>
 <p>{l("新增成就","追加実績")} · {rows.filter(t=>t.section===3).length}　{l("互动","交流")} · {rows.filter(t=>t.section===12).length}</p>
 <p>{baseline?.profilePresentation?.vehicleIdentity.name??l("车辆","車両")} · {n((baseline?.profilePresentation?.yearHistory.year===year?baseline.profilePresentation.yearHistory.distance:0)+Math.max(0,bike(cars,baseline).km-prior))} km　≈ ¥{n((baseline?.profilePresentation?.yearHistory.year===year?baseline.profilePresentation.yearHistory.cost:0)+rides.reduce((s,t)=>s+t.cost,0))}</p>
 <details><summary>{l("年度收支 · 已记流水","年間収支・記録分")}</summary><p>+ ¥{n(sums[0])}　− ¥{n(sums[1])}</p><small>{l("结余","差引")} ¥{n(sums[0]-sums[1])}</small></details></section>
}
