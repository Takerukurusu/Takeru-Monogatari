"use client"

import { useState } from "react"
import { gallery, visible, type Filter } from "./medal-logic"

type Props = {
  data: ReturnType<typeof gallery>
  ja: boolean
  study: boolean
}

// Three hand-drawn 24px seals. Ribbon, metal and rim mark the tier.
function Medal({group,tier}:{group:"quests"|"days"|"categories";tier:number}){
 const face=["#c97c51","#9ebbd6","#e2a334"][tier]
 const shine=["#ffc49d","#f3fcff","#fff097"][tier]
 const ink="#101d39"
 return <svg className="lifeMedal" aria-hidden="true" viewBox="0 0 24 28" shapeRendering="crispEdges">
  <path fill={["#a04939","#387590","#993249"][tier]} d="M3 0h7v2h4V0h7v4h-2v3h-2v3H7V7H5V4H3z"/>
  <path fill={shine} d="M5 0h2v4H5zm12 0h2v4h-2zM8 4h8v3H8z"/>
  <path fill={face} d="M7 6h10v2h4v4h2v10h-2v2h-3v2H6v-2H3v-2H1V12h2V8h4z"/>
  <path fill={shine} d="M7 6h10v2H7zM3 8h4v2H5v3H3zM1 13h2v6H1zm16 10h3v2h-3z"/>
  <path fill={ink} d="M8 9h8v1h3v3h1v7h-2v2h-2v1H8v-1H6v-2H4v-7h1v-3h3z"/>
  {group==="quests"?<>
   <path fill={face} d="M7 12h5v2H9v5h6v-2h2v4H7z"/>
   <path fill={shine} d="M15 11h3v3h-2v2h-3v2h-3v-2h2v-3h3z"/>
  </>:group==="days"?<>
   <path fill={face} d="M7 13h2v-2h2v2h2v-2h2v2h2v2H7zm0 7h10v1H7z"/>
   <path fill={shine} d="M9 19v-2h2v-1h2v1h2v2z"/>
  </>:<>
   <path fill={face} d="M11 11h2v4h5v2h-5v5h-2v-5H6v-2h5z"/>
   <path fill={shine} d="M15 11h2v3h-2v3h-3v2H9v2H7v-3h2v-3h3v-2h3z"/>
  </>}
  {tier>0&&<path fill={shine} d="M10 24h4v3h-4z"/>}
  {tier===2&&<path fill={shine} d="M5 23h3v2H5zm11 0h3v2h-3z"/>}
 </svg>
}

export function AchievementGallery({data, ja, study}: Props) {
  const [filter, setFilter] = useState<Filter>("all")
  const l = (cn: string, jp: string) => study ? jp + " · " + cn : ja ? jp : cn
  const groups = {
    quests: l("已结算任务", "精算済みクエスト"),
    days: l("累计完成日", "達成日数"),
    categories: l("已结算类别", "精算済みの分野"),
  }
  const labels = {all: l("全部", "すべて"), earned: l("已解锁", "解除済み"), pending: l("未解锁", "未解除")}
  const {cards, count, next} = data
  const list = visible(cards, filter)
  return <section className="v61Gallery" aria-labelledby="v61-title">
    <h3 id="v61-title">{l("成就图鉴", "実績図鑑")}　{count}/{cards.length}</h3>
    <progress aria-label={l("收藏进度","収集率")} value={count} max={cards.length}/><p className="v61Next">{next
      ? l("下一枚", "次の勲章") + " · " + groups[next.key] + " " + next.goal + " (" + l("还差", "あと") + " " + (next.goal - next.value) + ")"
      : l("九枚勋章已集齐", "全9個の勲章を獲得")}</p>
    <div className="chips">
      {(["all", "earned", "pending"] as const).map(f =>
        <button key={f} type="button" className={filter === f ? "on" : ""}
          aria-pressed={filter === f} onClick={() => setFilter(f)}>{labels[f]}</button>)}
    </div>
    <div className="v61Grid" aria-live="polite">
      {!list.length && <p>{l("此筛选下暂无勋章", "該当する勲章はありません")}</p>}
      {list.map(c => <div key={c.key + c.goal} className="v61Badge" data-earned={c.earned} data-tier={c.tier}>
        <span className="vMetal">{["◆","◆◆","◆◆◆"][c.tier]} {[l("铜 · 普通","銅・通常"),l("银 · 稀有","銀・レア"),l("金 · 史诗","金・最高級")][c.tier]}</span>
        <Medal group={c.key} tier={c.tier}/>
        <strong>{groups[c.key]} {["I","II","III"][c.tier]}</strong>
        <div>{c.earned ? labels.earned : labels.pending} · {c.value}/{c.goal}</div>
        <progress aria-label={groups[c.key] + " " + c.goal} max={c.goal} value={c.value}/>
      </div>)}
    </div>
    <small>{l("同一任务只计一次，完成日无需连续。仅展示进度，不额外发放经验。", "同一クエストは1回のみ。達成日は累計です。追加経験値はありません。")}</small>
  </section>
}
