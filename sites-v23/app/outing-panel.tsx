"use client"
import {useMemo,useState} from "react"
import type {Task} from "./data"
import {outingRows,outingChecklist,OUTING_FIELDS,type OutingDetails,type OutingField} from "./outing-logic"
type L=(cn:string,ja:string)=>string
export function OutingPanel({tasks,all,today,ja,title,open}:{tasks:readonly Task[];all:readonly Task[];today:string;ja:boolean;title:(t:Task)=>string;open:(t:Task)=>void}){
 const l:L=(cn,j)=>ja?j:cn
 const [day,Day]=useState(today),[ids,Ids]=useState<string[]>([]),[details,Details]=useState<Record<string,OutingDetails>>({}),[query,Query]=useState("")
 const rows=useMemo(()=>outingRows(tasks,all,day),[tasks,all,day])
 const selected=outingChecklist(rows,ids,details)
 const timing={"overdue":l("截至出征日已逾期","出発日より期限超過"),"today":l("出征日安排","出発日の予定"),"future":l("日期较晚","将来の予定"),"unknown":l("日期待核实","日付未確認")}
 const states={"ready":l("可安排候选","計画候補"),"prerequisite":l("等待前置任务","前提タスク待ち"),"review":l("需先核对","先に要確認"),"external-wait":l("等待回音候选","外部回答待ち候補")}
 const fieldLabels:Record<OutingField,string>={place:l("目的地","行き先"),time:l("办理时间","受付時間"),transport:l("交通","交通"),materials:l("材料","必要書類"),fee:l("费用","費用")}
 function toggle(id:string){Ids(old=>{const live=old.filter(x=>rows.some(r=>r.task.id===x));return live.includes(id)?live.filter(x=>x!==id):live.length<12?[...live,id]:live})}
 function input(id:string,key:OutingField,value:string){Details(old=>({...old,[id]:{...old[id],[key]:value}}))}
 return <details className="panel">
  <summary>{l("出征准备 · 同趟办事","出征準備・同じ外出用")}</summary>
  <p>{l("从现有任务选择同趟事项；系统不猜距离或顺路、不假定地点、材料和费用。仅本次临时清单，离开此页不保存，不生成新任务或结算。","既存タスクから同じ外出の予定を選択します。距離や経路、場所・書類・費用は推測しません。この画面だけの一時リストで、保存・新規タスク・精算は行いません。")}</p>
  <label>{l("出征日期","出発日")}<input type="date" value={day} onChange={e=>Day(e.target.value)}/></label>
  <label>{l("查找任务","タスクを検索")}<input type="search" maxLength={80} value={query} onChange={e=>Query(e.target.value)}/></label>
  <small role="status">{l("已选","選択済み")} {selected.length}/12 · {l("可查看原任务核实其下一步。","元タスクで次の手順を確認できます。")}</small>
  <details><summary>{l("选择可安排的任务","計画候補を選択")} · {rows.filter(r=>r.state==="ready").length}</summary>
   {rows.filter(r=>r.state==="ready"&&title(r.task).toLocaleLowerCase().includes(query.toLocaleLowerCase())).map(r=><label className="check" key={r.task.id}><input type="checkbox" checked={ids.includes(r.task.id)} disabled={!ids.includes(r.task.id)&&selected.length>=12} onChange={()=>toggle(r.task.id)}/>{title(r.task)} · {timing[r.timing]} {r.task.date} {r.task.due}</label>)}
   {!rows.some(r=>r.state==="ready"&&title(r.task).toLocaleLowerCase().includes(query.toLocaleLowerCase()))&&<p role="status">{l("没有符合的任务。","該当タスクなし。")}</p>}
  </details>
  {!!selected.length&&<section><h3>{l("同趟办事清单","同じ外出の確認リスト")}</h3>
   {selected.map(r=><details key={r.task.id}><summary>{title(r.task)} · {r.ready?l("待确认","確認待ち"):states[r.state]} · {l("未知","未確認")} {r.unknown.length}/5</summary>
    <small>{l("原任务已有日期/截止：","元タスクの予定・期限：")} {r.task.date||"—"} / {r.task.due||"—"}</small>
    {r.task.next&&<p>{l("原任务下一步（仅供核对）：","元タスクの次の手順（確認用）：")} {ja?r.task.jNext||r.task.next:r.task.next}</p>}
    {!r.ready&&<p role="status">{states[r.state]}</p>}
    {OUTING_FIELDS.map(k=><label key={k}>{fieldLabels[k]}<input aria-label={`${title(r.task)} · ${fieldLabels[k]}`} value={details[r.task.id]?.[k]||""} placeholder={l("未知／本人补充","未確認／入力")} maxLength={300} onChange={e=>input(r.task.id,k,e.target.value)}/></label>)}
    <div className="buttons"><button type="button" onClick={()=>open(r.task)}>{l("打开原任务","元タスクを開く")}</button><button type="button" onClick={()=>toggle(r.task.id)}>{l("从本次清单移除","今回のリストから外す")}</button></div>
   </details>)}
   <button type="button" className="line" onClick={()=>{Ids([]);Details({})}}>{l("清空本次临时清单","一時リストをクリア")}</button>
  </section>}
  <details><summary>{l("等待回音与前置核对","回答待ち・前提確認")} · {rows.filter(r=>r.state!=="ready").length}</summary>
   <small>{l("只有“等待触发/待确认且无需处理”才列为外部等待候选；原日期不是自动推断的跟进日。","発生待ち・要確認かつ対応不要の項目のみ外部回答待ち候補です。元の日付は推定した再連絡日ではありません。")}</small>
   {rows.filter(r=>r.state!=="ready").map(r=><button type="button" className="line" key={r.task.id} onClick={()=>open(r.task)}><span className="grow"><strong>{title(r.task)}</strong><small>{states[r.state]} · {timing[r.timing]} · {r.task.date||"—"} / {r.task.due||"—"}</small></span>{l("核对","確認")}</button>)}
  </details>
 </details>
}
