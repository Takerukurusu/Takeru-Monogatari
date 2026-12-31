"use client"
import { useState } from "react"
import { useExpandableFocus } from "./expandable-focus-hook"
import {
  achievementOutlook,
  type AchievementInput,
} from "./achievement-outlook-logic"
// 6.2 achievement outlook for the achievement page: read-only,
// derived only from the real hall records via module-adapter
// achievementData, so the counts agree with the AchievementHall
// below it. Renders nothing until real data is loaded (same
// contract as ModulePanel / WeeklyReview). It never unlocks a
// badge, awards EXP, or suggests which quest to do next; the pace
// figure is a plain estimate from recent settlements.
const RANKS = ["D", "C", "B", "A", "S", "SS"]
const KIND_NAMES: [string, string][] = [
  ["普通", "通常"],
  ["可装备称号", "装備可能"],
  ["系列", "シリーズ"],
  ["隐藏", "隠し"],
]
export function AchievementOutlook({
  data,
  today,
  ja = false,
}: {
  data?: AchievementInput
  today: string
  ja?: boolean
}) {
  const [open, setOpen] = useState(false)
  const {summaryRef,sectionRef,markRestore}=useExpandableFocus(open)
  if (!data) return null
  const v = achievementOutlook(data, today)
  if (!v) return null
  const t = (c: string, j: string) => (ja ? j : c)
  const summary = t(
    `成就展望 · 图鉴 ${v.total} · 隐藏徽章 ${v.badgesUnlocked} / ${v.badgesTotal} · 已结算 ${v.settledTotal}`,
    `実績見通し · 図鑑 ${v.total} · 隠しバッジ ${v.badgesUnlocked} / ${v.badgesTotal} · 精算済み ${v.settledTotal}`,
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
    <section ref={sectionRef} tabIndex={-1} aria-label={t("成就展望", "実績見通し")}>
      <h3>
        {t("成就展望", "実績見通し")}
        <em>
          {t("图鉴", "図鑑")} {v.total}
        </em>
      </h3>
      <p>
        {v.byKind
          .map((c, i) => `${KIND_NAMES[i][ja ? 1 : 0]} ${c}`)
          .join(" · ")}
        {v.nextCollectionMilestone !== null &&
          t(
            `。离图鉴 ${v.nextCollectionMilestone} 条的节点还差 ${v.toCollectionMilestone} 条。`,
            `。図鑑 ${v.nextCollectionMilestone} 件の節目まであと ${v.toCollectionMilestone} 件です。`,
          )}
      </p>
      {v.ranked > 0 && (
        <p>
          {t(
            `带等级的记录 ${v.ranked} 条（${v.rankedPercent}%），最高 ${RANKS[v.highestRank as number]}。`,
            `ランク付き記録 ${v.ranked} 件（${v.rankedPercent}%）、最高 ${RANKS[v.highestRank as number]}。`,
          )}
        </p>
      )}
      {v.seriesCount > 0 && (
        <p>
          {t(
            `系列 ${v.seriesCount} 组，已集齐 ${v.seriesComplete} 组；系列进度合计 ${v.seriesDone} / ${v.seriesTotal}（${v.seriesPercent}%）。`,
            `シリーズ ${v.seriesCount} 組、コンプリート ${v.seriesComplete} 組。シリーズ進捗合計 ${v.seriesDone} / ${v.seriesTotal}（${v.seriesPercent}%）。`,
          )}
          {v.closestSeries &&
            t(
              `离集齐最近的一组还差 ${v.closestSeries.remaining}（${v.closestSeries.done} / ${v.closestSeries.total}）。`,
              `コンプリートに最も近い組はあと ${v.closestSeries.remaining}（${v.closestSeries.done} / ${v.closestSeries.total}）。`,
            )}
        </p>
      )}
      <p>
        {t(
          `隐藏徽章 ${v.badgesUnlocked} / ${v.badgesTotal}，还差 ${v.badgesRemaining} 枚。`,
          `隠しバッジ ${v.badgesUnlocked} / ${v.badgesTotal}、残り ${v.badgesRemaining} 枚。`,
        )}
      </p>
      <p>
        {t(
          `站内已结算 ${v.settledTotal} 次，近 28 天 ${v.settled28} 次`,
          `サイト内精算 ${v.settledTotal} 回、直近28日で ${v.settled28} 回`,
        )}
        {v.daysSinceLastSettlement !== null &&
          t(
            `，上次结算在 ${v.daysSinceLastSettlement} 天前`,
            `、前回精算は ${v.daysSinceLastSettlement} 日前`,
          )}
        {v.nextSettlementMilestone !== null &&
          t(
            `。离结算 ${v.nextSettlementMilestone} 次的节点还差 ${v.toSettlementMilestone} 次`,
            `。精算 ${v.nextSettlementMilestone} 回の節目まであと ${v.toSettlementMilestone} 回`,
          )}
        {v.etaDate &&
          t(
            `，按近 28 天节奏约 ${v.etaDate} 前后（估算，不是目标）`,
            `、直近28日のペースでは ${v.etaDate} 前後（推定であり目標ではありません）`,
          )}
        {t("。", "。")}
      </p>
      {v.datedCount > 0 && (
        <p>
          {t(
            `图鉴里 ${v.datedCount} 条带日期，跨度 ${v.earliestYear}–${v.latestYear} 年。`,
            `図鑑のうち ${v.datedCount} 件に日付があり、${v.earliestYear}–${v.latestYear} 年にわたります。`,
          )}
        </p>
      )}
      <button type="button" className="add" aria-expanded={true} onClick={() => {markRestore();setOpen(false)}}>
        {t("关闭", "閉じる")}
      </button>
    </section>
  )
}
