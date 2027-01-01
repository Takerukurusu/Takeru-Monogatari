"use client"
import { useState } from "react"
import { useExpandableFocus } from "./expandable-focus-hook"
import { weeklyReview, type WeeklyInput } from "./weekly-logic"
// 6.2 weekly review: read-only, derived only from real records via
// module-adapter weeklyData. Renders nothing until real data is loaded
// (same contract as ModulePanel). The collapsed line shows counts and
// EXP only; exact expense figures appear after expanding, matching the
// module panel's privacy posture. No quest titles are shown.
export function WeeklyReview({
  data,
  today,
  ja = false,
  reveal = false,
}: {
  data?: WeeklyInput
  today: string
  ja?: boolean
  reveal?: boolean
}) {
  const [open, setOpen] = useState(false)
  const {summaryRef,sectionRef,markRestore}=useExpandableFocus(open)
  if (!data) return null
  const v = weeklyReview(data, today)
  if (!v) return null
  const t = (c: string, j: string) => (ja ? j : c)
  const summary = t(
    `本周回顾 · 完成 ${v.completions} · +${v.exp} EXP`,
    `今週の振り返り · クリア ${v.completions} · +${v.exp} EXP`,
  )
  if (!open)
    return (
      <button
        type="button"
        ref={summaryRef}
        className="add"
        aria-expanded={false}
        onClick={() => setOpen(true)}
      >
        {summary}
      </button>
    )
  const weekday = ja
    ? ["月", "火", "水", "木", "金", "土", "日"]
    : ["一", "二", "三", "四", "五", "六", "日"]
  const delta =
    v.expenseDelta === 0
      ? t("与上周同期持平", "先週同期と同額")
      : v.expenseDelta > 0
        ? t(
            `比上周同期多 ¥${v.expenseDelta}`,
            `先週同期より ¥${v.expenseDelta} 多い`,
          )
        : t(
            `比上周同期少 ¥${-v.expenseDelta}`,
            `先週同期より ¥${-v.expenseDelta} 少ない`,
          )
  return (
    <section ref={sectionRef} tabIndex={-1} aria-label={t("本周回顾", "今週の振り返り")}>
      <div>
        {v.start} – {v.end}
      </div>
      <div role="group" aria-label={t("每日完成数", "日別クリア数")}>
        {v.days.map((d, i) => (
          <span key={d.day}>
            {weekday[i]}
            {d.count > 0 ? `●${d.count}` : "○"}{" "}
          </span>
        ))}
      </div>
      <div>
        {t(
          `完成 ${v.completions} 项 · 活跃 ${v.activeDays} 天 · +${v.exp} EXP`,
          `クリア ${v.completions} 件 · 活動 ${v.activeDays} 日 · +${v.exp} EXP`,
        )}
      </div>
      <div>{reveal ? t(
          `本周支出 ¥${v.expense}（${delta}）`,
          `今週の支出 ¥${v.expense}（${delta}）`,
        ) : t("本周支出 •••（摘要隐私）","今週の支出 •••（概要非表示）")}</div>
      <button type="button" className="add" aria-expanded={true} onClick={() => {markRestore();setOpen(false)}}>
        {t("关闭", "閉じる")}
      </button>
    </section>
  )
}
