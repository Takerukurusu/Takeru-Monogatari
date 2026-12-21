"use client"
import { levelOutlook, type LevelInput } from "./level-logic"
// 6.2 level outlook for the character page: read-only, derived only
// from real records via module-adapter levelData. Renders nothing until
// real data is loaded (same contract as ModulePanel / WeeklyReview).
// The ETA is labelled as a pace estimate from the last 28 days, never
// a target; unsettled quest XP is shown as a total only, no titles.
export function LevelOutlook({
  data,
  today,
  ja = false,
}: {
  data?: LevelInput
  today: string
  ja?: boolean
}) {
  if (!data) return null
  const v = levelOutlook(data, today)
  if (!v) return null
  const t = (c: string, j: string) => (ja ? j : c)
  return (
    <section aria-label={t("升级展望", "レベルアップ見通し")}>
      <h3>
        {t("升级展望", "レベルアップ見通し")}
        <em>
          Lv. {v.lv} → {v.nextLv}
        </em>
      </h3>
      <div
        className="track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={v.need}
        aria-valuenow={v.progress}
        aria-label={t(
          `本级进度 ${v.progress} / ${v.need} EXP`,
          `現在の進捗 ${v.progress} / ${v.need} EXP`,
        )}
      >
        <i style={{ width: v.pct + "%" }} />
      </div>
      <p>
        {t(
          `本级 ${v.progress} / ${v.need} EXP · 还差 ${v.remaining} EXP（${v.pct}%）`,
          `現在 ${v.progress} / ${v.need} EXP · あと ${v.remaining} EXP（${v.pct}%）`,
        )}
      </p>
      <p>
        {t(
          `近 7 天结算 +${v.recent7} EXP · 近 28 天 +${v.recent28} EXP`,
          `直近7日 +${v.recent7} EXP · 直近28日 +${v.recent28} EXP`,
        )}
      </p>
      {v.etaDate ? (
        <p>
          {t(
            `按近 28 天节奏估算，约 ${v.etaDays} 天后（${v.etaDate} 前后）升级；只是估算，不是目标。`,
            `直近28日のペースでは約 ${v.etaDays} 日後（${v.etaDate} 頃）にレベルアップ見込み。推定であり目標ではありません。`,
          )}
        </p>
      ) : v.recent28 > 0 ? (
        <p>
          {t(
            "近 28 天节奏较慢，暂不估算升级日期。",
            "直近28日のペースが緩やかなため、日付は推定しません。",
          )}
        </p>
      ) : (
        <p>
          {t(
            "近 28 天暂无新结算，暂不估算升级日期。",
            "直近28日に新たな精算がないため、日付は推定しません。",
          )}
        </p>
      )}
      {v.potential > 0 && (
        <p>
          {t(
            `未结算任务 ${v.potentialCount} 项，预设合计 +${v.potential} EXP${v.potentialCovers ? "，全部实际完成并结算后足以升级" : ""}。`,
            `未精算クエスト ${v.potentialCount} 件、設定合計 +${v.potential} EXP${v.potentialCovers ? "。すべて実際に完了し精算すればレベルアップに足ります" : ""}。`,
          )}
        </p>
      )}
    </section>
  )
}
