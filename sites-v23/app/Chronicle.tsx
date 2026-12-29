import SiteImage from "next/image"
import {useState} from "react"
import {blank,effective,fixtureBaseline,recurring,funds,bike,Task} from "./data"
import {dateJ,jp,n} from "./language"
import type {Props} from "./life"

export function Chronicle({all,log,today,l,ja,open,exp,save,baseline,initial=0}:{save:(changes:Task[])=>Promise<void>,exp:number,initial?:number}&Props){
 const [tab,T]=useState(initial),[query,Q]=useState(""),[month,M]=useState(today.slice(0,7)),[money,Z]=useState(false),[big,B]=useState(-1)
 const journal=effective(log),tasks=all.filter(t=>!t.section&&!t.arch)
 const base=baseline??fixtureBaseline
 const title=(t:Task)=>ja?jp(t,"title",base):t.title
 const button=(t:Task)=><button className="line" key={t.id} onClick={()=>open(t)}><span className="grow">{title(t)}<small>{t.section===0?t.code:""} {t.date} {t.arch?l("已归档","保管"):""}</small></span>›</button>
 const active=tasks.filter(t=>t.status!==2&&t.kind!==7)
 const norm=(x:string)=>x.normalize("NFKC").toLowerCase().replace(/[\s、。]/g,"")
 const found=all.filter(t=>![8,9,14].includes(t.section)&&norm([t.title,t.note,t.jTitle,t.jNote,t.code,t.date,t.due,t.section<15?t.next:"",t.jNext].join(" ")).includes(norm(query)))
 const issues=active.filter((t,i)=>t.date&&t.due&&t.date>t.due||active.some((u,j)=>i!==j&&(norm(u.title)===norm(t.title)||t.code&&u.code===t.code)))
 const paid=new Set(base.tasks.filter(t=>!t.section&&t.status===2).map(t=>t.id))
 let abnormal=0,calc=base.xp
 const dates=new Map(base.tasks.filter(t=>!t.section&&t.status===2).map(t=>[t.id,t.date]))
 const monthly:string[]=[],seen=new Set(dates.keys())
 for(const e of journal){
 const t=e.task,d=dateJ(new Date(e.stamp))
 if(e.award){if(paid.has(t.id)||e.award!==t.xp||t.status!==2||t.section||recurring(t,base))abnormal++;else{paid.add(t.id);calc+=e.award}}
 if(!t.section&&t.status===2&&!seen.has(t.id)){dates.set(t.id,d);seen.add(t.id)}
 }
 for(const t of tasks)if(t.status===2&&!recurring(t,base)&&dates.get(t.id)?.startsWith(month))monthly.push(title(t))
 const [inc,out]=funds(all,today,base).cashflow(month)
 const notes=all.filter(t=>t.section===15&&!t.arch&&t.date.startsWith(month))
 const p=base.profilePresentation
 const cards=p?p.chronicleCards[ja?1:0]:Array.from({length:9},(_,i)=>l("示例里程碑 ","架空の節目 ")+(i+1))
 const unlocked=(p?.chronicleUnlockIds??["q25","bike","q27","q30","s5","","","","q24"]).map(id=>id==="bike"?p?.chronicleBikeDate??bike(all,base).date:dates.get(id)||"")
 const art=(i:number)=>p?i===4?<SiteImage unoptimized width={600} height={600} loading="lazy" style={{height:"auto"}} src="/rourou.webp" className="memoryArt" alt={cards[i]}/>:<span className="memoryArt" role="img" aria-label={cards[i]} style={{backgroundPosition:i%3*50+"% "+Math.floor(i/3)*50+"%"}}/>:<span className="memoryArt" role="img" aria-label={l("示例纪念卡 ","架空の記念カード ")+(i+1)}>◇</span>
 const manual=cards.map((_,i)=>all.find(t=>t.id==="memory-link-"+i)?.next||"")
 const associated=manual.map(id=>tasks.find(t=>t.id===id&&t.status===2))
 const cardName=(i:number)=>unlocked[i]||associated[i]?cards[i]:l("尚未解锁","未解放")
 return <section><div className="rail">{l("搜索 月报 待确认 检查 纪念画","検索 月報 要確認 点検 記念絵").split(" ").map((x,i)=><button key={i} className={tab===i?"on":""} onClick={()=>{T(i);B(-1)}}>{x}</button>)}</div>
 {tab===0&&<><input type="search" aria-label={l("跨主题搜索","全体検索")} value={query} onChange={e=>Q(e.target.value)} placeholder={l("跨主题搜索名称、编号、备注或日期","名称・番号・メモ・日付")}/>{norm(query)&&<><small>{found.length} {l("条结果","件")}</small>{found.map(button)}</>}</>}
 {tab===1&&<><input type="month" aria-label={l("月报月份","月報の月")} max={today.slice(0,7)} value={month} onChange={e=>e.target.value&&M(e.target.value)}/><h3>{monthly.length} {l("项完成 · 不含打卡","件完了・日課除外")}</h3>{monthly.map((x,i)=><p key={i}>{x}</p>)}<button className="line" onClick={()=>Z(!money)}>{l("已记收入 / 支出","記録済み収支")}<em>{money?"¥"+n(inc)+" / ¥"+n(out):"••• / •••"}</em></button><h3>{l("当月回忆","今月の思い出")}</h3>{notes.map(button)}<small>{l("仅按有日期的完成记录及已录流水统计。","日付のある完了記録と入出金のみ。")}</small></>}
 {tab===2&&<>{[true,false].map(a=><div key={String(a)}><h3>{a?l("需要我处理","要対応"):l("等候消息","返答待ち")}</h3>{active.filter(t=>t.status===3&&!!t.action===a).map(button)}</div>)}</>}
 {tab===3&&<><h3>{l("只读检查","読み取り専用")}</h3><p>EXP · {abnormal||calc!==exp?l("需要核对","要確認"):l("结算一致","一致")}</p><p>{l("名称编号重复或日期倒置","重複・日付逆転")} · {issues.length}</p>{issues.map(button)}<details><summary>{l("限时任务缺日期","期間限定・日付なし")}</summary>{active.filter(t=>t.kind===4&&!t.date&&!t.due).map(button)}</details></>}
 {tab===4&&<><div className="cards">{cards.map((_,i)=><button key={i} onClick={()=>B(i)}>{unlocked[i]||associated[i]?art(i):<span className="lockedArt">◇</span>}<small>{cardName(i)}</small></button>)}</div>{big>=0&&<div className="artDetail" key={big}><h3>{cardName(big)}</h3>{unlocked[big]||associated[big]?<>{art(big)}<p>{unlocked[big]||dates.get(manual[big])}</p></>:<p>{l("尚未解锁","未解放")}</p>}{[5,6,7].includes(big)&&<label>{l("关联已完成任务","完了記録を選択")}<select value={manual[big]||""} onChange={e=>{save([{...blank,id:"memory-link-"+big,title:cards[big],section:8,action:0,next:e.target.value}])}}><option value="">—</option>{tasks.filter(t=>t.status===2&&dates.get(t.id)).map(t=><option key={t.id} value={t.id}>{title(t)}</option>)}</select></label>}</div>}</>}
 </section>
}
