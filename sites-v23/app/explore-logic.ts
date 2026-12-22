// Pure read-only logic for the 6.2 explore outlook. Never writes the
// save and never marks a prefecture visited: it only summarises the
// visited indices module-adapter read from the real explore record
// (r2-8 `next`, the same list the Explore page lights up), grouped
// by the same eight regions widgets.tsx Explore renders.
//
// `recorded` is false when the record has no saved list yet and the
// page is showing its built-in starting set; the outlook says so
// instead of presenting that default as a saved fact.
export type ExploreInput = {
  visited: number[]
  recorded: boolean
}
export type ExploreRegion = {
  index: number
  visited: number
  total: number
  remaining: number
  complete: boolean
}
export type ExploreOutlook = {
  visited: number
  total: number
  remaining: number
  percent: number
  recorded: boolean
  regions: ExploreRegion[]
  regionsStarted: number
  regionsComplete: number
  regionsUntouched: number
  // Incomplete region with the fewest prefectures left (ties keep
  // region order); null when every region is complete.
  closestRegion: ExploreRegion | null
  // Next round milestone (10/20/30/40/47) and how many are left to
  // reach it; null once all 47 are visited.
  nextMilestone: number | null
  toMilestone: number | null
}
// Same grouping as widgets.tsx Explore, in prefs/cnPrefs index order.
export const EXPLORE_REGIONS: number[][] = [
  [0],
  [1, 2, 3, 4, 5, 6],
  [7, 8, 9, 10, 11, 12, 13],
  [14, 15, 16, 17, 18, 19, 20, 21, 22],
  [23, 24, 25, 26, 27, 28, 29],
  [30, 31, 32, 33, 34],
  [35, 36, 37, 38],
  [39, 40, 41, 42, 43, 44, 45, 46],
]
const TOTAL = 47
const MILESTONES = [10, 20, 30, 40, 47]

// Collapsed-row summary. The unsaved starting set must read
// differently from a saved record even before expanding, so the
// preset is labelled as such (and as unsaved) right in the row
// instead of only in the expanded explanation.
export function exploreSummary(
  v: Pick<ExploreOutlook, "visited" | "total" | "remaining" | "recorded">,
  ja = false,
): string {
  if (ja)
    return v.recorded
      ? `探索見通し · 日本 ${v.visited} / ${v.total} · 残り ${v.remaining}`
      : `探索見通し · 初期表示（未保存） 日本 ${v.visited} / ${v.total} · 残り ${v.remaining}`
  return v.recorded
    ? `探索展望 · 日本 ${v.visited} / ${v.total} · 还差 ${v.remaining} 个`
    : `探索展望 · 预置起始点亮（未保存） 日本 ${v.visited} / ${v.total} · 还差 ${v.remaining} 个`
}

export function exploreOutlook(input: ExploreInput): ExploreOutlook | null {
  if (!input || !Array.isArray(input.visited)) return null
  if (typeof input.recorded !== "boolean") return null
  const seen = new Set<number>()
  for (const v of input.visited) {
    // A duplicate or out-of-range index cannot come from the real
    // record, so refuse to render rather than guess.
    if (!Number.isInteger(v) || v < 0 || v >= TOTAL || seen.has(v))
      return null
    seen.add(v)
  }
  const regions: ExploreRegion[] = EXPLORE_REGIONS.map((row, index) => {
    const visited = row.filter((i) => seen.has(i)).length
    return {
      index,
      visited,
      total: row.length,
      remaining: row.length - visited,
      complete: visited === row.length,
    }
  })
  // The region rows must partition all 47 prefectures exactly once.
  if (regions.reduce((a, r) => a + r.total, 0) !== TOTAL) return null
  const visited = seen.size
  const incomplete = regions.filter((r) => !r.complete)
  const closestRegion = incomplete.length
    ? incomplete.reduce((best, r) => (r.remaining < best.remaining ? r : best))
    : null
  const nextMilestone = MILESTONES.find((m) => visited < m) ?? null
  return {
    visited,
    total: TOTAL,
    remaining: TOTAL - visited,
    percent: Math.round((visited / TOTAL) * 1000) / 10,
    recorded: input.recorded,
    regions,
    regionsStarted: regions.filter((r) => r.visited > 0).length,
    regionsComplete: regions.filter((r) => r.complete).length,
    regionsUntouched: regions.filter((r) => r.visited === 0).length,
    closestRegion,
    nextMilestone,
    toMilestone: nextMilestone === null ? null : nextMilestone - visited,
  }
}
