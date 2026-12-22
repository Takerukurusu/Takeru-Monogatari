import { journey } from "./island.mjs"
import type { Localize } from "./next-core"

export function RouteCard({dates,today,ja,l}:{dates:string[],today:string,ja:boolean,l:Localize}) {
  const {count,km,places,quests}=journey(new Set(dates.filter(d=>d<=today)).size,ja)
  return <details className="panel">
    <summary>{l("北岛行记","北島旅日記")} · {count}/9 · {km} km</summary>
    <p>{l("每个完成日推进一站。仅模拟旅程，撤销后同步回算，不写入游戏或主存档。","達成日ごとに1駅進みます。取消時は再計算し、どちらのセーブにも書き込みません。")}</p>
    <progress max={9} value={count} aria-label={l("旅程","旅程")}/>
    <p>{places.map(p=><span key={p.name} style={{color:p.earned?"var(--l)":"var(--dim)"}}>{p.earned?"◆ ":"◇ "}{p.name}　</span>)}</p>
    <strong>{count===9 ? l("归航灯塔已点亮","帰港の灯台が点灯") : l("下一站","次の駅")+" · "+quests[count]}</strong>
    <ol>{quests.slice(0,count).map(q=><li key={q}>{q}</li>)}</ol>
  </details>
}
