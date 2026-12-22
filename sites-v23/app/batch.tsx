"use client"
import { useState } from "react"
import type { Task } from "./data"
import { batchPlan, type Operation, type Localize } from "./next-core"

export function Batch({tasks,today,l,title,reward,blocked,save}:{
  tasks:Task[], today:string, l:Localize, title:(t:Task)=>string, reward:(t:Task)=>number,
  blocked:boolean, save:(changes:Task[])=>Promise<void>
}) {
  const [op,choose]=useState<Operation>("complete")
  const [day,date]=useState("")
  const labels={complete:l("完成并结算","クリア・精算"),delay:l("延期","延期"),archive:l("归档","保管")}
  const changes=batchPlan(tasks,op,day,today)
  const amount=tasks.reduce((n,t)=>n+reward(t),0)
  return <>
    <div className="chips">{(["complete","delay","archive"] as const).map(k=>
      <button type="button" key={k} disabled={blocked} aria-pressed={op===k} className={op===k?"on":""}
        onClick={()=>choose(k)}>{labels[k]}</button>)}</div>
    {op==="delay" && <label>{l("统一延至（有截止日时仅改截止日）","延期先（期限があれば期限のみ変更）")}
      <input type="date" value={day} disabled={blocked} onChange={e=>date(e.target.value)}/></label>}
    {blocked && <p role="status">{l("提交暂停，请等待处理完成或关闭后重新读取并核对所选任务。","送信保留中です。処理完了を待つか、閉じて再読込し、選択内容を確認してください。")}</p>}
    {!changes && <p role="alert">{tasks.length>60 ? l("最多 60 项","最大60件") :
      op==="delay" ? l("请选择晚于今天及全部原日期的日期","本日と全予定日・期限より後の日付を選択") :
      l("请重新选择待办","未完了の項目を選択してください")}</p>}
    {tasks.map(t=><p key={t.id}>{title(t)} · {op==="complete" ? "+"+reward(t)+" EXP" :
      op==="archive" ? l("移入归档，不结算","精算せず保管") : (t.due||t.date||"—")+" → "+(day||"—")}</p>)}
    <button type="button" className="gold" disabled={blocked||!changes}
      onClick={()=>{if(!blocked && changes) void save(changes)}}>
      {l("确认","確定")} · {labels[op]} × {tasks.length}{op==="complete" && " +"+amount+" EXP"}
    </button>
  </>
}
