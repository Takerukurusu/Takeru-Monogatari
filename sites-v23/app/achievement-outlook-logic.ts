// Pure read-only logic for the 6.2 achievement outlook. Never writes
// the save, never unlocks a badge and never awards EXP: it only
// summarises the numeric snapshot module-adapter derived from the
// real hall records (section 3, not archived — the same rows the
// AchievementHall renders) via achievement-logic's own stats, plus
// first-award settlement days (restore()口径, shared awardEvents).
//
// The pace ETA divides the distance to the next settlement milestone
// by the average daily settlements of the last 28 Tokyo days. It is
// an estimate from real records, not a target; with no settlement in
// the window it stays null instead of guessing.
export type AchievementInput = {
  total: number
  // 普通 / 可装备称号 / 系列 / 隐藏, achievement-logic kindOf order.
  byKind: [number, number, number, number]
  // D / C / B / A / S / SS counts, achievement-logic RANKS order.
  byRank: [number, number, number, number, number, number]
  series: { done: number; total: number }[]
  badgesUnlocked: number
  badgesTotal: number
  // Tokyo days of first-award settlements, ascending.
  settlements: string[]
  // Dated hall records: count and year span, nulls when none dated.
  datedCount: number
  earliestYear: number | null
  latestYear: number | null
}
export type AchievementOutlook = {
  total: number
  byKind: [number, number, number, number]
  ranked: number
  rankedPercent: number | null
  // Index into RANKS of the highest rank present, null when unranked.
  highestRank: number | null
  nextCollectionMilestone: number | null
  toCollectionMilestone: number | null
  seriesCount: number
  seriesComplete: number
  seriesDone: number
  seriesTotal: number
  seriesPercent: number | null
  // Incomplete series with the fewest left (ties keep input order,
  // which achievementStats already sorted closest-first).
  closestSeries: { done: number; total: number; remaining: number } | null
  badgesUnlocked: number
  badgesTotal: number
  badgesRemaining: number
  settledTotal: number
  settled28: number
  daysSinceLastSettlement: number | null
  nextSettlementMilestone: number | null
  toSettlementMilestone: number | null
  etaDays: number | null
  etaDate: string | null
  datedCount: number
  earliestYear: number | null
  latestYear: number | null
}
const COLLECTION_MILESTONES = [10, 20, 30, 50, 75, 100, 150, 200, 300]
const SETTLEMENT_MILESTONES = [10, 25, 50, 75, 100, 150, 200, 300, 500]
const DAY = 86400000
const dayNum = (d: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return null
  const t = Date.parse(d + "T00:00:00Z")
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== d)
    return null
  return t / DAY
}
const dayStr = (n: number) => new Date(n * DAY).toISOString().slice(0, 10)
const count = (v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= 0

export function achievementOutlook(
  input: AchievementInput,
  today: string,
): AchievementOutlook | null {
  if (!input || typeof input !== "object") return null
  const t = dayNum(today)
  if (t === null) return null
  const { total, byKind, byRank, series } = input
  if (!count(total)) return null
  if (!Array.isArray(byKind) || byKind.length !== 4 || !byKind.every(count))
    return null
  if (!Array.isArray(byRank) || byRank.length !== 6 || !byRank.every(count))
    return null
  // Inconsistent snapshots cannot come from the real hall; refuse
  // rather than render figures that disagree with the page below.
  if (byKind.reduce((a, c) => a + c, 0) !== total) return null
  const ranked = byRank.reduce((a, c) => a + c, 0)
  if (ranked > total) return null
  if (!Array.isArray(series)) return null
  for (const s of series)
    if (!s || !count(s.done) || !count(s.total) || s.total < 2 || s.done > s.total)
      return null
  if (!count(input.badgesUnlocked) || !count(input.badgesTotal)) return null
  if (input.badgesUnlocked > input.badgesTotal) return null
  if (!Array.isArray(input.settlements)) return null
  const settledDays: number[] = []
  for (const d of input.settlements) {
    const n = typeof d === "string" ? dayNum(d) : null
    if (n === null || n > t) return null
    if (settledDays.length && n < settledDays[settledDays.length - 1])
      return null
    settledDays.push(n)
  }
  if (!count(input.datedCount) || input.datedCount > total) return null
  const { earliestYear, latestYear } = input
  if (input.datedCount === 0) {
    if (earliestYear !== null || latestYear !== null) return null
  } else if (
    !count(earliestYear) ||
    !count(latestYear) ||
    earliestYear > latestYear
  )
    return null

  let highestRank: number | null = null
  byRank.forEach((c, i) => {
    if (c > 0) highestRank = i
  })
  const nextCollectionMilestone =
    COLLECTION_MILESTONES.find((m) => total < m) ?? null
  const seriesDone = series.reduce((a, s) => a + s.done, 0)
  const seriesTotal = series.reduce((a, s) => a + s.total, 0)
  const incomplete = series.filter((s) => s.done < s.total)
  const closest = incomplete.length
    ? incomplete.reduce((best, s) =>
        s.total - s.done < best.total - best.done ? s : best,
      )
    : null
  const settledTotal = settledDays.length
  const settled28 = settledDays.filter((n) => n > t - 28).length
  const nextSettlementMilestone =
    SETTLEMENT_MILESTONES.find((m) => settledTotal < m) ?? null
  const toSettlementMilestone =
    nextSettlementMilestone === null
      ? null
      : nextSettlementMilestone - settledTotal
  const etaDays =
    toSettlementMilestone !== null && settled28 > 0
      ? Math.ceil(toSettlementMilestone / (settled28 / 28))
      : null
  return {
    total,
    byKind: [...byKind] as [number, number, number, number],
    ranked,
    rankedPercent:
      total > 0 ? Math.round((ranked / total) * 1000) / 10 : null,
    highestRank,
    nextCollectionMilestone,
    toCollectionMilestone:
      nextCollectionMilestone === null
        ? null
        : nextCollectionMilestone - total,
    seriesCount: series.length,
    seriesComplete: series.length - incomplete.length,
    seriesDone,
    seriesTotal,
    seriesPercent:
      seriesTotal > 0
        ? Math.round((seriesDone / seriesTotal) * 1000) / 10
        : null,
    closestSeries: closest
      ? {
          done: closest.done,
          total: closest.total,
          remaining: closest.total - closest.done,
        }
      : null,
    badgesUnlocked: input.badgesUnlocked,
    badgesTotal: input.badgesTotal,
    badgesRemaining: input.badgesTotal - input.badgesUnlocked,
    settledTotal,
    settled28,
    daysSinceLastSettlement: settledTotal
      ? t - settledDays[settledTotal - 1]
      : null,
    nextSettlementMilestone,
    toSettlementMilestone,
    etaDays,
    etaDate: etaDays !== null && etaDays <= 730 ? dayStr(t + etaDays) : null,
    datedCount: input.datedCount,
    earliestYear,
    latestYear,
  }
}
