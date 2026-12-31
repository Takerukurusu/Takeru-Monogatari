import type { Task } from "./data"
import type { L } from "./language"
import { challenge } from "./visual-core"

export function WeekQuest({dates,today,tasks,l,title,open}:{
 dates:string[],today:string,tasks:Task[],l:L,title:(t:Task)=>string,open:(t:Task)=>void
}) {
 const w=challenge(dates,today,tasks)
 return <details className="panel vWeek">
   <summary>{l("每周挑战","週間チャレンジ")} · {w.total>=3?"★ ":""}{Math.min(w.total,3)}/3　{l("连续","連続")} {w.streak} {l("周","週")}</summary>
   <p>{w.start} — {w.end.slice(5)} · {l("任选任务，三天各完成至少一项","週3日、各日1件以上を達成")}</p>
   <div className="vDays">{w.days.map((ok,i)=><span key={i} data-done={ok} role="img" aria-label={l("周一,周二,周三,周四,周五,周六,周日","月曜日,火曜日,水曜日,木曜日,金曜日,土曜日,日曜日").split(",")[i]+" "+(ok?l("已完成","達成済み"):l("未完成","未達成"))}>
     <span aria-hidden="true">{l("一二三四五六日","月火水木金土日")[i]}</span><b aria-hidden="true">{ok?"◆":"·"}</b></span>)}</div>
   <small>{l("东京时间周一重置。本周达标前保留上周连胜，不额外发放经验。","東京時間の月曜更新。達成まで前週の連続記録を維持。追加経験値なし。")}</small>
   {w.total>=3?<p>★ {l("本周挑战达成","今週の目標を達成")}</p>:w.suggestions.length?
     w.suggestions.map(t=><button type="button" key={t.id} onClick={()=>open(t)} className="line">
       <span className="grow">{title(t)}</span> ›</button>):<p>{l("本周暂无推荐，可完成任意任务。","今週の候補なし。任意のタスクで参加できます。")}</p>}
 </details>
}
