"use client"
import {useMemo} from "react"
import type {Task,EventRow,Baseline} from "./data"
import type {Capacity} from "./motuan-advisor-logic"
import {eveningSummary} from "./evening-summary"
export function EveningSummaryPanel({log,baseline,tasks,all,today,capacity,ja,title,open,initiallyOpen=false}:{log:EventRow[];baseline:Baseline;tasks:readonly Task[];all:readonly Task[];today:string;capacity:Capacity;ja:boolean;title:(t:Task)=>string;open:(t:Task)=>void;initiallyOpen?:boolean;companionName?:string}){
 const l=(cn:string,jp:string)=>ja?jp:cn
 const speaker=baseline.profilePresentation?.companionProfiles?.find(p=>p.id==="motuan")?.name[ja?1:0]||(ja?"墨団":"墨团")
 const s=useMemo(()=>eveningSummary(log,baseline,tasks,all,today,capacity),[log,baseline,tasks,all,today,capacity])
 return <details className="panel" open={initiallyOpen}>
  <summary>{l(speaker+" · 晚间总结",speaker+"・一日のまとめ")}</summary>
  <p><small>{today} · {l("只读已确认的记录，不会自动保存章节、结算或添加任务。","確認済みの記録のみ。章の保存・精算・タスクの追加はしません。")}</small></p>
  <p>{l("今日已确认完成","本日完了確認済み")} {s.completed.length} · {l("等待回音","回答待ち")} {s.waiting.length}</p>
  {!s.completed.length&&<p>{l("今天暂无已确认的完成记录。不急，休息也很重要。","本日は確認済みの完了記録がありません。休むことも大切です。")}</p>}
  {!!s.completed.length&&<details><summary>{l("今日完成记录","本日の完了記録")}</summary>{s.completed.map((t,i)=><p key={t.id+"-"+i}>{title(t)}</p>)}</details>}
  {!!s.waiting.length&&<details open={s.urgent.length>0}><summary>{l("只需等待外部回复的候选","外部回答待ちの候補")} · {s.waiting.length}</summary>
   <small>{l("原安排/截止到期时请核对，不代表外部已经回复。","元の予定・期限になったら確認してください。回答済みとは限りません。")}</small>
   {s.waiting.map(r=><button type="button" className="line" key={r.task.id} onClick={()=>open(r.task)}><span className="grow">{title(r.task)}<small>{r.task.date||"—"} / {r.task.due||"—"} {s.urgent.some(u=>u.task.id===r.task.id)?l("到期需核对","期限を確認"):""}</small></span></button>)}
  </details>}
  {!!s.review.length&&<small>{l("另有前置或状态需核实：","前提・状態の確認が必要：")} {s.review.length}</small>}
  <h3>{l("明日重点建议","明日の重点提案")} · {s.tomorrow}</h3>
  {s.focus.length?s.focus.map(r=><button type="button" className="line" key={r.task.id} onClick={()=>open(r.task)}><span className="grow">{title(r.task)}<small>{r.task.due||r.task.date||l("未定日期","日付未定")}</small></span></button>):<p>{l("没有需要现在安排的明确行动。","今すぐ計画すべき明確な行動はありません。")}</p>}
  {capacity==="low"?<p>{l("低精力模式：优先必要事项，其他可以留到精力恢复。","省エネモード：必要なことを優先し、他は休んでからで大丈夫です。")}</p>:<small>{l("建议不等于任务安排，你可以在原任务确认。","提案は予定確定ではありません。元タスクで確認できます。")}</small>}
 </details>
}
