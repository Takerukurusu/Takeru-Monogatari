import type { Task } from "./data"
import { briefing, type Localize } from "./next-core"

export function Brief({tasks,today,plan,l,title,open}:{
  tasks:Task[], today:string, plan:string[], l:Localize, title:(t:Task)=>string, open:(t:Task)=>void
}) {
  const {counts,rows}=briefing(tasks,today,plan)
  const labels=[l("逾期","期限超過"),l("今天","今日"),l("优先","優先"),l("七日内","7日以内")]
  return <div>
    <h3>{l("今日简报","今日のまとめ")} · {today.slice(5)}</h3>
    <p>{labels.map((label,i)=>label+" "+counts[i]).join(" · ")}</p>
    {!rows.length && <small>{l("近期没有待办","直近の予定なし")}</small>}
    {rows.slice(0,3).map(({t,bucket,day})=><button className="line" key={t.id} onClick={()=>open(t)}>
      <span className="grow"><small>{labels[bucket]} {day}</small>{title(t)}</span>
    </button>)}
  </div>
}
