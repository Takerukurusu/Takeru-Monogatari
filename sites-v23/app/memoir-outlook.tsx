"use client"
import { useState } from "react"
import { useExpandableFocus } from "./expandable-focus-hook"
import { memoirOutlook, type MemoirInput } from "./memoir-logic"
// 6.2 memoir outlook for the memoir page: read-only, derived only
// from the real timeline events via module-adapter memoirData, so
// the counts agree with the Memoir timeline below it. Renders
// nothing until real data is loaded (same contract as ModulePanel /
// WeeklyReview). Collapsed it shows counts only, never a title or
// note; it never writes a memory or suggests what to record.
const CHAPTER_NAMES: [string, string][] = [
  ["来日前", "来日前"],
  ["初到成田", "成田到着"],
  ["成家与搬迁", "結婚と引越し"],
  ["猛物語上线后", "公開以降"],
]
export function MemoirOutlook({
  data,
  today,
  ja = false,
}: {
  data?: MemoirInput
  today: string
  ja?: boolean
}) {
  const [open, setOpen] = useState(false)
  const {summaryRef,sectionRef,markRestore}=useExpandableFocus(open)
  if (!data) return null
  const v = memoirOutlook(data, today)
  if (!v) return null
  const t = (c: string, j: string) => (ja ? j : c)
  const summary = t(
    `回忆展望 · 时间线 ${v.total} 条 · 手写 ${v.written} · 照片 ${v.photos}`,
    `思い出見通し · タイムライン ${v.total} 件 · 手書き ${v.written} · 写真 ${v.photos}`,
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
    <section ref={sectionRef} tabIndex={-1} aria-label={t("回忆展望", "思い出見通し")}>
      <h3>
        {t("回忆展望", "思い出見通し")}
        <em>
          {t("时间线", "タイムライン")} {v.total}
        </em>
      </h3>
      <p>
        {t(
          `手写回忆 ${v.written} 条，任务完成与里程碑 ${v.fromQuests} 条，带照片 ${v.photos} 条。`,
          `手書きの思い出 ${v.written} 件、クエスト完了と節目 ${v.fromQuests} 件、写真付き ${v.photos} 件。`,
        )}
        {v.nextMilestone !== null &&
          t(
            `离时间线 ${v.nextMilestone} 条的节点还差 ${v.toMilestone} 条。`,
            `タイムライン ${v.nextMilestone} 件の節目まであと ${v.toMilestone} 件です。`,
          )}
      </p>
      <p>
        {v.chapters
          .map((c, i) => `${CHAPTER_NAMES[i][ja ? 1 : 0]} ${c}`)
          .join(" · ")}
        {t("。", "。")}
      </p>
      {v.total > 0 && (
        <p>
          {t(
            `覆盖 ${v.monthsCovered} 个月，最密集的是 ${v.busiestMonth}（${v.busiestMonthCount} 条）；从 ${v.earliest} 到 ${v.latest}，跨度 ${v.spanDays} 天。`,
            `${v.monthsCovered} か月にわたり、最も多いのは ${v.busiestMonth}（${v.busiestMonthCount} 件）。${v.earliest} から ${v.latest} まで ${v.spanDays} 日間です。`,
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
          `近 28 天新增 ${v.recent28} 条`,
          `直近28日で ${v.recent28} 件追加`,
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
        {t("。", "。")}
      </p>
      <button type="button" className="add" aria-expanded={true} onClick={() => {markRestore();setOpen(false)}}>
        {t("关闭", "閉じる")}
      </button>
    </section>
  )
}
