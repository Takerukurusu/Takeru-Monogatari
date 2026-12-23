// Pure read-only logic for the 6.2 memoir outlook. Never writes the
// save and never invents a memory: it only summarises the dated
// events module-adapter derived with the exact same rules the
// Memoir timeline itself uses (collection.tsx): hand-written
// section-15 entries, completed non-recurring quests, and the two
// built-in marks when no matching entry exists. Chapter boundaries
// are the timeline's own (来日前 / 初到成田 / 成家与搬迁 /
// 猛物語上线后), so the outlook cannot disagree with the page
// below it. Only days and flags enter here, never titles or notes.
import {memoirChapter} from "./profile-presentation"
export type MemoirEvent = {
  day: string
  // True for a hand-written section-15 entry, false for a completed
  // quest or a built-in mark on the timeline.
  written: boolean
  // True only for a written entry carrying a photo (next = media id).
  photo: boolean
}
export type MemoirInput = { events: MemoirEvent[], chapterBounds?:readonly string[] }
export type MemoirOutlook = {
  total: number
  written: number
  fromQuests: number
  photos: number
  // 来日前 / 初到成田 / 成家与搬迁 / 猛物語上线后, timeline order.
  chapters: [number, number, number, number]
  monthsCovered: number
  busiestMonth: string | null
  busiestMonthCount: number
  earliest: string | null
  latest: string | null
  spanDays: number | null
  // Events in (today-28, today]; future-dated entries never count
  // as recent and never make daysSinceLatest negative.
  recent28: number
  futureDated: number
  daysSinceLatest: number | null
  // Longest quiet stretch between consecutive event days.
  longestGapDays: number | null
  nextMilestone: number | null
  toMilestone: number | null
}
const MILESTONES = [10, 25, 50, 75, 100, 150, 200, 300, 500]
const DAY = 86400000
const dayNum = (d: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return null
  const t = Date.parse(d + "T00:00:00Z")
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== d)
    return null
  return t / DAY
}
// Same boundaries as collection.tsx Memoir's chapter().

export function memoirOutlook(
  input: MemoirInput,
  today: string,
): MemoirOutlook | null {
  if (!input || typeof input !== "object") return null
  const t = dayNum(today)
  if (t === null) return null
  if (!Array.isArray(input.events)) return null
  const bounds=input.chapterBounds
  if(bounds!==undefined&&(!Array.isArray(bounds)||bounds.length!==3||bounds.some((d,i)=>dayNum(d)===null||i>0&&d<bounds[i-1])))return null
  const days: number[] = []
  let written = 0
  let photos = 0
  const chapters: [number, number, number, number] = [0, 0, 0, 0]
  const months = new Map<string, number>()
  for (const e of input.events) {
    if (!e || typeof e.day !== "string") return null
    if (typeof e.written !== "boolean" || typeof e.photo !== "boolean")
      return null
    // A photo flag on a non-written event cannot come from the real
    // timeline; refuse rather than render a figure that disagrees.
    if (e.photo && !e.written) return null
    const n = dayNum(e.day)
    if (n === null) return null
    days.push(n)
    if (e.written) written++
    if (e.photo) photos++
    chapters[memoirChapter(e.day,bounds)]++
    const m = e.day.slice(0, 7)
    months.set(m, (months.get(m) || 0) + 1)
  }
  days.sort((a, b) => a - b)
  const total = days.length
  let busiestMonth: string | null = null
  let busiestMonthCount = 0
  for (const [m, c] of [...months.entries()].sort())
    if (c > busiestMonthCount) {
      busiestMonth = m
      busiestMonthCount = c
    }
  let longestGapDays: number | null = null
  for (let i = 1; i < days.length; i++)
    longestGapDays = Math.max(longestGapDays ?? 0, days[i] - days[i - 1])
  const past = days.filter((n) => n <= t)
  const nextMilestone = MILESTONES.find((m) => total < m) ?? null
  const fmt = (n: number) => new Date(n * DAY).toISOString().slice(0, 10)
  return {
    total,
    written,
    fromQuests: total - written,
    photos,
    chapters,
    monthsCovered: months.size,
    busiestMonth,
    busiestMonthCount,
    earliest: total ? fmt(days[0]) : null,
    latest: total ? fmt(days[total - 1]) : null,
    spanDays: total ? days[total - 1] - days[0] : null,
    recent28: past.filter((n) => n > t - 28).length,
    futureDated: total - past.length,
    daysSinceLatest: past.length ? t - past[past.length - 1] : null,
    longestGapDays,
    nextMilestone,
    toMilestone: nextMilestone === null ? null : nextMilestone - total,
  }
}
