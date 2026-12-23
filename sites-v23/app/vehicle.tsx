import { maintenance, type Task, type Baseline } from "./data"
import { vehicle, type Localize } from "./next-core"

export function Drive({all,entries,today,l,parts,baseline}:{
  all:Task[], entries:Task[], today:string, l:Localize, parts:readonly string[], baseline?:Baseline
}) {
  const {cost,distance,perKm,intervals}=vehicle(entries,today)
  const checks=maintenance(all,today,baseline).filter(x=>x.target||x.due)
  return <details className="panel">
    <summary>{l("用车分析","走行分析")} · 90 {l("天","日")} · ¥{cost.toLocaleString("ja-JP")}</summary>
    <p>{l("表显跨度","走行距離差")} {distance} km · {perKm===null?"—":"¥"+perKm.toFixed(1)+"/km"}</p>
    <small>{l("近90天已记录支出 ÷ 同期表显跨度，仅供参考。","90日間の記録費用を走行距離差で割った目安です。")}</small>
    <h3>{l("最近五段满箱油耗","直近5区間の満タン燃費")}</h3>
    {!intervals.length && <p>{l("至少需要两次有效满箱记录。","有効な満タン記録が2回必要です。")}</p>}
    {intervals.map((r,i)=><p key={i}>{r.date} · {r.rate.toFixed(2)} km/L
      {i>0 && " · "+(r.rate>=intervals[i-1].rate?"+":"")+(r.rate-intervals[i-1].rate).toFixed(2)}</p>)}
    <h3>{l("保养周期","整備周期")}</h3>
    {checks.map(c=><p key={c.kind}>{c.alert?"⚠ ":""}{parts[c.kind]} · {c.last} → {c.due||""}
      {c.left!==null && " "+c.target+" km ("+l("剩余","残り")+" "+c.left+" km)"}</p>)}
  </details>
}
