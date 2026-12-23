// Pure read-only achievement hall logic (6.1 suite: achievements).
// Everything here derives from records the save already holds: section 3
// achievement records, the three hidden badges tied to real quests, and
// the effective settlement log. It never writes the save, never awards
// EXP, and never invents an unlock: a record counts as collected because
// it exists, a badge counts only when its quest is settled/completed.
import type { EventRow, Task, Baseline } from "./data"

// kind on a section 3 record: 0 normal, 1 equippable title, 2 series,
// 3 hidden. Anything else is treated as normal so a stray value can
// never make a record disappear from the hall.
export type AchievementKind = 0 | 1 | 2 | 3

export function kindOf(t: Task): AchievementKind {
  return t.kind === 1 || t.kind === 2 || t.kind === 3 ? t.kind : 0
}

export const RANKS = ["D", "C", "B", "A", "S", "SS"] as const
export type Rank = (typeof RANKS)[number]

// Rank lives in the code the editor writes (rank-ss-<suffix>). Notes are
// free text ("SS · ...", "L01 · B · ...") and are never parsed for rank:
// guessing a rank from prose would mislabel real records.
export function rankOf(t: Task): Rank | null {
  const m = /^rank-(d|c|b|a|s|ss)(?:-|$)/i.exec((t.code || "").trim())
  return m ? (m[1].toUpperCase() as Rank) : null
}

// Settlement EXP maps back to the quest rank that paid it
// (D 10 · C 30 · B 80 · A 200 · S 500 · SS 2,000).
export function rankOfAward(award: number): Rank | null {
  const table: Record<number, Rank> = { 10: "D", 30: "C", 80: "B", 200: "A", 500: "S", 2000: "SS" }
  return table[award] ?? null
}

export type SeriesProgress = { done: number; total: number; pct: number }

// Series records carry their progress in the note ("千叶、东京、神奈川 ·
// 3 / 47"). Only a plain "done / total" with 0 <= done <= total and a
// total of at least 2 counts; dates and stray fractions do not.
export function seriesProgress(t: Task): SeriesProgress | null {
  for (const text of [t.note, t.next, t.jNote, t.jNext]) {
    if (!text) continue
    const m = /(?:^|[^\d/])(\d{1,4})\s*\/\s*(\d{1,4})(?![\d/])/.exec(text)
    if (!m) continue
    const done = Number(m[1])
    const total = Number(m[2])
    if (total >= 2 && done <= total) {
      return { done, total, pct: Math.round((done / total) * 100) }
    }
  }
  return null
}

// The three hidden badges. Each unlocks from a real quest's settlement
// or completion; the description is the hint the hall has always shown,
// the name stays masked until unlocked.
export const BADGES = [
  { id: "s5", name: "同行者", jName: "旅の仲間", desc: "示例委托完成", jDesc: "架空の依頼完了" },
  { id: "s6", name: "光之据点", jName: "光の拠点", desc: "示例进度完成", jDesc: "架空の進捗完了" },
  { id: "s13", name: "新学程", jName: "新たな学び", desc: "升学准备完成", jDesc: "進学準備完了" },
] as const

export type BadgeState = {
  id: string
  name: string
  jName: string
  desc: string
  jDesc: string
  unlocked: boolean
  // The linked quest, when it still exists, so the hall can show its
  // real status instead of a bare locked/unlocked label.
  quest?: Task
}

export function badgeStates(all: Task[], paid: ReadonlySet<string>, base?:Baseline): BadgeState[] {
  const byId = new Map(all.map((t) => [t.id, t]))
  return BADGES.map((b,i) => {
    const label=base?.profilePresentation?.badgeLabels[i]
    const quest = byId.get(b.id)
    return {
      ...b,
      ...(label?{name:label[0],jName:label[1],desc:label[2],jDesc:label[3]}:{}),
      unlocked: paid.has(b.id) || quest?.status === 2,
      quest,
    }
  })
}

export type RecentUnlock = { task: Task; stamp: string; award: number; rank: Rank | null }

// Settlements in the effective log, newest first. The first award for a
// quest is the one restore() counts, so later duplicate award rows for
// the same quest never appear twice in the hall.
export function recentUnlocks(entries: EventRow[], limit = 5): RecentUnlock[] {
  const seen = new Set<string>()
  const out: RecentUnlock[] = []
  for (const e of entries) {
    if (!e?.task?.id || !e.award || e.award <= 0 || seen.has(e.task.id)) continue
    seen.add(e.task.id)
    out.push({ task: e.task, stamp: e.stamp, award: e.award, rank: rankOfAward(e.award) })
  }
  out.sort((a, b) => b.stamp.localeCompare(a.stamp))
  return out.slice(0, Math.max(0, limit))
}

export type AchievementStats = {
  total: number
  byKind: [number, number, number, number]
  byRank: Partial<Record<Rank, number>>
  series: { task: Task; progress: SeriesProgress }[]
  seriesDone: number
  seriesTotal: number
  badgesUnlocked: number
  badgesTotal: number
  settledCount: number
  settledExp: number
  majorCount: number
}

export function achievementStats(
  records: Task[],
  badges: BadgeState[],
  entries: EventRow[],
  settled: Task[],
): AchievementStats {
  const byKind: [number, number, number, number] = [0, 0, 0, 0]
  const byRank: Partial<Record<Rank, number>> = {}
  const series: { task: Task; progress: SeriesProgress }[] = []
  for (const t of records) {
    byKind[kindOf(t)]++
    const rank = rankOf(t)
    if (rank) byRank[rank] = (byRank[rank] || 0) + 1
    const progress = seriesProgress(t)
    if (progress && (kindOf(t) === 2 || progress.total > 1)) {
      series.push({ task: t, progress })
    }
  }
  // Closest to completion first; finished series sink to the end.
  series.sort(
    (a, b) =>
      Number(a.progress.done >= a.progress.total) -
        Number(b.progress.done >= b.progress.total) ||
      b.progress.pct - a.progress.pct ||
      a.progress.total - a.progress.done - (b.progress.total - b.progress.done) ||
      a.task.title.localeCompare(b.task.title),
  )
  const unlocks = recentUnlocks(entries, Number.MAX_SAFE_INTEGER)
  return {
    total: records.length,
    byKind,
    byRank,
    series,
    seriesDone: series.reduce((s, x) => s + x.progress.done, 0),
    seriesTotal: series.reduce((s, x) => s + x.progress.total, 0),
    badgesUnlocked: badges.filter((b) => b.unlocked).length,
    badgesTotal: badges.length,
    settledCount: settled.length,
    settledExp: unlocks.reduce((s, x) => s + x.award, 0),
    majorCount: unlocks.filter((x) => x.award >= 500).length,
  }
}

// Filter -1 = all kinds. Ranked records lead (SS first), then newest
// dated, then title, so the hall reads like a hall of fame instead of
// raw insertion order.
export function filterAchievements(records: Task[], filter: number): Task[] {
  const rankWeight = (t: Task) => {
    const r = rankOf(t)
    return r ? RANKS.indexOf(r) : -1
  }
  return records
    .filter((t) => filter < 0 || kindOf(t) === filter)
    .slice()
    .sort(
      (a, b) =>
        rankWeight(b) - rankWeight(a) ||
        (b.date || "").localeCompare(a.date || "") ||
        a.title.localeCompare(b.title),
    )
}

// The equipped subtitle is stored as plain text after "｜" on the
// profile, sometimes with a （SS） suffix. Match a record against it
// without requiring the suffix to agree.
export function isEquipped(t: Task, equipped: string): boolean {
  const worn = (equipped || "").replace(/（SS）$/, "").trim()
  if (!worn) return false
  return t.title.trim() === worn || (t.jTitle || "").trim() === worn
}
