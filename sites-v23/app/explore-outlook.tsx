"use client"
import { useState } from "react"
import { useExpandableFocus } from "./expandable-focus-hook"
import {
  exploreOutlook,
  exploreSummary,
  type ExploreInput,
} from "./explore-logic"
// 6.2 explore outlook for the explore page: read-only, derived only
// from the real explore record via module-adapter exploreData, so
// the count agrees with the 日本探索 x / 47 card below it. Renders
// nothing until real data is loaded (same contract as ModulePanel /
// WeeklyReview). It never marks a prefecture visited and never
// suggests a trip; region figures are plain counts of the record.
const REGION_NAMES: [string, string][] = [
  ["北海道", "北海道"],
  ["东北", "東北"],
  ["关东", "関東"],
  ["中部", "中部"],
  ["近畿", "近畿"],
  ["中国", "中国"],
  ["四国", "四国"],
  ["九州和冲绳", "九州・沖縄"],
]
export function ExploreOutlook({
  data,
  ja = false,
}: {
  data?: ExploreInput
  ja?: boolean
}) {
  const [open, setOpen] = useState(false)
  const {summaryRef,sectionRef,markRestore}=useExpandableFocus(open)
  if (!data) return null
  const v = exploreOutlook(data)
  if (!v) return null
  const t = (c: string, j: string) => (ja ? j : c)
  // Collapsed row already distinguishes the unsaved preset from a
  // saved record; the expanded note below explains it in full.
  const summary = exploreSummary(v, ja)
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
  const closest = v.closestRegion
  return (
    <section ref={sectionRef} tabIndex={-1} aria-label={t("探索展望", "探索見通し")}>
      <h3>
        {t("探索展望", "探索見通し")}
        <em>
          {v.visited} / {v.total} · {v.percent}%
        </em>
      </h3>
      {!v.recorded && (
        <p>
          {t(
            "足迹还没有保存过，下面是页面预置的起始点亮，确认后在下方保存才算记录。",
            "足跡はまだ保存されていません。下記は画面の初期表示で、下で保存して初めて記録になります。",
          )}
        </p>
      )}
      <p>
        {t(
          `已点亮 ${v.regionsStarted} / 8 个地区，其中 ${v.regionsComplete} 个地区全部点亮，${v.regionsUntouched} 个地区尚未点亮。`,
          `8地域中 ${v.regionsStarted} 地域に足跡があり、${v.regionsComplete} 地域が全点灯、${v.regionsUntouched} 地域が未点灯です。`,
        )}
        {v.nextMilestone !== null &&
          t(
            `离 ${v.nextMilestone} 个都道府县的节点还差 ${v.toMilestone} 个。`,
            `${v.nextMilestone} 都道府県の節目まであと ${v.toMilestone} です。`,
          )}
      </p>
      {closest && (
        <p>
          {t(
            `离全区点亮最近的是${REGION_NAMES[closest.index][0]}（${closest.visited} / ${closest.total}），还差 ${closest.remaining} 个。`,
            `全点灯に最も近いのは${REGION_NAMES[closest.index][1]}（${closest.visited} / ${closest.total}）で、残り ${closest.remaining} です。`,
          )}
        </p>
      )}
      <p>
        {v.regions
          .map(
            (r) =>
              `${REGION_NAMES[r.index][ja ? 1 : 0]} ${r.visited}/${r.total}`,
          )
          .join(" · ")}
      </p>
      <button type="button" className="add" aria-expanded={true} onClick={() => {markRestore();setOpen(false)}}>
        {t("关闭", "閉じる")}
      </button>
    </section>
  )
}
