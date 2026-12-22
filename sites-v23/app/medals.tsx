"use client"

import { useState } from "react"
import { gallery, visible, type Filter } from "./medal-logic"

type Props = {
  data: ReturnType<typeof gallery>
  ja: boolean
  study: boolean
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
        <strong><svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20" fill="currentColor">
          <path d="M2 1h6l2 4 2-4h6l-5 7H7z"/>
          <path fillRule="evenodd" d="M7 7h6v2h2v2h2v5h-2v2h-2v2H7v-2H5v-2H3v-5h2V9h2zm3 3-4 4 4 3 4-3z"/>
        </svg> {groups[c.key]} {["I","II","III"][c.tier]}</strong>
        <div>{c.earned ? labels.earned : labels.pending} · {c.value}/{c.goal}</div>
        <progress aria-label={groups[c.key] + " " + c.goal} max={c.goal} value={c.value}/>
      </div>)}
    </div>
    <small>{l("同一任务只计一次，完成日无需连续。仅展示进度，不额外发放经验。", "同一クエストは1回のみ。達成日は累計です。追加経験値はありません。")}</small>
  </section>
}
