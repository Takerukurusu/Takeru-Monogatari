"use client"
import { useState } from "react"
import { useExpandableFocus } from "./expandable-focus-hook"
import { annualOutlook, type AnnualInput } from "./annual-logic"
// 6.2 annual outlook for the annual review page: read-only, derived
// only from real completion records via module-adapter annualData
// (annualCompletions() itself), so its total agrees with the 年度足迹
// count above it. Renders nothing until real data is loaded (same
// contract as ModulePanel / WeeklyReview). The year-end figure is a
// pace estimate from recorded completions, never a target.
export function AnnualOutlook({
  data,
  year,
  today,
  labels,
  ja = false,
}: {
  data?: AnnualInput
  year: number
  today: string
  labels: string[]
  ja?: boolean
}) {
  const [open, setOpen] = useState(false)
  const {summaryRef,sectionRef,markRestore}=useExpandableFocus(open)
  if (!data) return null
  const v = annualOutlook(data, year, today)
  if (!v) return null
  const t = (c: string, j: string) => (ja ? j : c)
  const summary = t(
    `年度展望 · ${v.year} 已完成 ${v.total} 项${v.bestMonth ? ` · 最活跃 ${v.bestMonth} 月（${v.bestMonthCount} 项）` : ""}`,
    `年間見通し · ${v.year} 年クリア ${v.total} 件${v.bestMonth ? ` · 最も活発なのは ${v.bestMonth} 月（${v.bestMonthCount} 件）` : ""}`,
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
  const max = Math.max(1, ...v.monthly)
  return (
    <section ref={sectionRef} tabIndex={-1} aria-label={t("年度展望", "年間見通し")}>
      <h3>
        {t("年度展望", "年間見通し")}
        <em>
          {v.year} · {v.total} {t("项", "件")}
        </em>
      </h3>
      {v.total === 0 ? (
        <p>
          {t(
            "这一年还没有带日期的完成记录，暂无展望。",
            "この年は日付のある完了記録がまだありません。",
          )}
        </p>
      ) : (
        <>
          <p>
            {t(
              `活跃 ${v.activeDays} 天，最长连续完成 ${v.longestStreak} 天。`,
              `活動日 ${v.activeDays} 日、最長連続クリア ${v.longestStreak} 日。`,
            )}
            {v.topCat !== null &&
              t(
                `主攻类别是「${labels[v.topCat] || v.topCat}」（${v.topCatCount} 项）。`,
                `中心カテゴリは「${labels[v.topCat] || v.topCat}」（${v.topCatCount} 件）。`,
              )}
          </p>
          {v.monthly.map((count, i) => (
            <p key={i}>
              <small>
                {i + 1} {t("月", "月")} · {count} {t("项", "件")}
              </small>
              <span className="track" aria-hidden="true">
                <i style={{ width: (count / max) * 100 + "%" }} />
              </span>
            </p>
          ))}
          {v.prevTotal !== null && (
            <p>
              {v.prevSamePeriod
                ? t(
                    `去年同期完成 ${v.prevTotal} 项，今年${v.total >= v.prevTotal ? "已多" : "还差"} ${Math.abs(v.total - v.prevTotal)} 项。`,
                    `昨年同期は ${v.prevTotal} 件、今年は${v.total >= v.prevTotal ? "すでに" : "あと"} ${Math.abs(v.total - v.prevTotal)} 件${v.total >= v.prevTotal ? "上回っています" : "です"}。`,
                  )
                : t(
                    `上一年全年完成 ${v.prevTotal} 项。`,
                    `前年は年間 ${v.prevTotal} 件でした。`,
                  )}
            </p>
          )}
          {v.projectedTotal !== null && v.remainingDays !== null ? (
            <p>
              {t(
                `今年已过 ${v.elapsedDays} 天、还剩 ${v.remainingDays} 天；按目前节奏估算，全年约 ${v.projectedTotal} 项。只是按已记完成估算，不是目标。`,
                `今年は ${v.elapsedDays} 日経過、残り ${v.remainingDays} 日。このペースでは年間約 ${v.projectedTotal} 件の見込みです。記録済み分からの推定で、目標ではありません。`,
              )}
            </p>
          ) : v.remainingDays !== null ? (
            <p>
              {t(
                `今年还剩 ${v.remainingDays} 天，记录还不足一个月，暂不估算全年。`,
                `今年は残り ${v.remainingDays} 日。記録が1か月分に満たないため、年間推定はしません。`,
              )}
            </p>
          ) : null}
        </>
      )}
      <button type="button" className="add" aria-expanded={true} onClick={() => {markRestore();setOpen(false)}}>
        {t("关闭", "閉じる")}
      </button>
    </section>
  )
}
