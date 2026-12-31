"use client"
import { useState } from "react"
import { useExpandableFocus } from "./expandable-focus-hook"
import { historyOutlook, type HistoryInput } from "./history-outlook-logic"
// 6.2 history outlook for the history page: read-only, derived only
// from the raw event log via module-adapter historyData, with the
// same category rules as the filter rail below it, so the counts
// agree with the list. Renders nothing until real data is loaded
// (same contract as ModulePanel / WeeklyReview). Collapsed it shows
// counts only, never a title, note or amount; it never writes a
// record or suggests what to log.
const CATEGORY_NAMES: [string, string][] = [
  ["任务", "任務"],
  ["车库", "車庫"],
  ["财务", "家計"],
  ["存档", "セーブ"],
  ["其他", "その他"],
]
export function HistoryOutlook({
  data,
  today,
  ja = false,
}: {
  data?: HistoryInput
  today: string
  ja?: boolean
}) {
  const [open, setOpen] = useState(false)
  const {summaryRef,sectionRef,markRestore}=useExpandableFocus(open)
  if (!data) return null
  const v = historyOutlook(data, today)
  if (!v) return null
  const t = (c: string, j: string) => (ja ? j : c)
  const summary = t(
    `历史展望 · 记录 ${v.total} 条 · 活跃 ${v.activeDays} 天 · 近 28 天 ${v.recent28} 条`,
    `履歴見通し · 記録 ${v.total} 件 · 活動 ${v.activeDays} 日 · 直近28日 ${v.recent28} 件`,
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
  return (
    <section ref={sectionRef} tabIndex={-1} aria-label={t("历史展望", "履歴見通し")}>
      <h3>
        {t("历史展望", "履歴見通し")}
        <em>
          {t("记录", "記録")} {v.total}
        </em>
      </h3>
      <p>
        {v.byCategory
          .map((c, i) => `${CATEGORY_NAMES[i][ja ? 1 : 0]} ${c}`)
          .join(" · ")}
        {t(
          `。其中带 EXP 结算 ${v.awards} 条。`,
          `。うち EXP 精算付き ${v.awards} 件です。`,
        )}
        {v.nextMilestone !== null &&
          t(
            `离记录 ${v.nextMilestone} 条的节点还差 ${v.toMilestone} 条。`,
            `記録 ${v.nextMilestone} 件の節目まであと ${v.toMilestone} 件です。`,
          )}
      </p>
      {v.dated > 0 && (
        <p>
          {t(
            `覆盖 ${v.monthsCovered} 个月、活跃 ${v.activeDays} 天，最密集的是 ${v.busiestMonth}（${v.busiestMonthCount} 条），单日最多 ${v.busiestDay}（${v.busiestDayCount} 条）；从 ${v.earliest} 到 ${v.latest}，跨度 ${v.spanDays} 天。`,
            `${v.monthsCovered} か月・活動 ${v.activeDays} 日にわたり、最も多いのは ${v.busiestMonth}（${v.busiestMonthCount} 件）、1日最多は ${v.busiestDay}（${v.busiestDayCount} 件）。${v.earliest} から ${v.latest} まで ${v.spanDays} 日間です。`,
          )}
          {v.longestGapDays !== null &&
            t(
              `最长一段安静期 ${v.longestGapDays} 天。`,
              `最も長い空白は ${v.longestGapDays} 日でした。`,
            )}
        </p>
      )}
      <p>
        {t(
          `近 7 天 ${v.recent7} 条，近 28 天 ${v.recent28} 条`,
          `直近7日 ${v.recent7} 件、直近28日 ${v.recent28} 件`,
        )}
        {v.streakDays > 0 &&
          t(
            `，已连续记录 ${v.streakDays} 天`,
            `、${v.streakDays} 日連続で記録中`,
          )}
        {v.daysSinceLatest !== null &&
          t(
            `，最近一条在 ${v.daysSinceLatest} 天前`,
            `、最新は ${v.daysSinceLatest} 日前`,
          )}
        {v.futureDated > 0 &&
          t(
            `；另有 ${v.futureDated} 条日期在未来，未计入近期`,
            `。未来の日付が ${v.futureDated} 件あり、直近には数えていません`,
          )}
        {v.undated > 0 &&
          t(
            `；${v.undated} 条时间无法识别，只计入总数`,
            `。時刻を判別できない ${v.undated} 件は総数にのみ数えています`,
          )}
        {t("。", "。")}
      </p>
      <button type="button" className="add" aria-expanded={true} onClick={() => {markRestore();setOpen(false)}}>
        {t("关闭", "閉じる")}
      </button>
    </section>
  )
}
