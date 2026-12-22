// Pure read-only logic for the 6.2 history outlook. Never writes
// the save and never invents a record: it only summarises the raw
// event log module-adapter derived with the exact same category
// rules the history page filters use (history-page.ts): 任务 =
// section 0, 车库 = sections 7/11/16, 财务 = section 10, 存档 =
// sections 9/14, everything else is 其他. The page lists the raw
// log, so the outlook counts the raw log too (no effective()
// collapsing) and its totals agree with the filter counts below.
// Only days, category numbers and an award flag enter here, never
// titles, notes or amounts. Rows whose stamp is not a real day are
// counted as undated, never guessed into a date.
export type HistoryEvent = {
  day: string
  // 0 任务 / 1 车库 / 2 财务 / 3 存档 / 4 其他, history-page order.
  category: 0 | 1 | 2 | 3 | 4
  // True when the row carried a positive EXP award.
  award: boolean
}
export type HistoryInput = {
  events: HistoryEvent[]
  // Raw log length, including rows with an unusable stamp.
  totalRaw: number
}
export type HistoryOutlook = {
  total: number
  dated: number
  undated: number
  byCategory: [number, number, number, number, number]
  awards: number
  activeDays: number
  busiestDay: string | null
  busiestDayCount: number
  monthsCovered: number
  busiestMonth: string | null
  busiestMonthCount: number
  earliest: string | null
  latest: string | null
  spanDays: number | null
  // Events in (today-7, today] / (today-28, today]; future-dated
  // rows never count as recent and never make daysSinceLatest
  // negative.
  recent7: number
  recent28: number
  futureDated: number
  daysSinceLatest: number | null
  // Consecutive active days ending today, or yesterday when today
  // has no record yet; 0 when neither has one.
  streakDays: number
  // Longest quiet stretch between consecutive active days.
  longestGapDays: number | null
  nextMilestone: number | null
  toMilestone: number | null
}
const MILESTONES = [100, 250, 500, 1000, 2000, 5000, 10000]
const DAY = 86400000
const dayNum = (d: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return null
  const t = Date.parse(d + "T00:00:00Z")
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== d)
    return null
  return t / DAY
}

export function historyOutlook(
  input: HistoryInput,
  today: string,
): HistoryOutlook | null {
  if (!input || typeof input !== "object") return null
  const t = dayNum(today)
  if (t === null) return null
  if (!Array.isArray(input.events)) return null
  if (!Number.isInteger(input.totalRaw) || input.totalRaw < 0) return null
  // More dated events than raw rows cannot come from the real log;
  // refuse rather than render a figure that disagrees with the page.
  if (input.events.length > input.totalRaw) return null
  const byCategory: HistoryOutlook["byCategory"] = [0, 0, 0, 0, 0]
  const perDay = new Map<number, number>()
  const months = new Map<string, number>()
  let awards = 0
  for (const e of input.events) {
    if (!e || typeof e.day !== "string") return null
    if (!Number.isInteger(e.category) || e.category < 0 || e.category > 4)
      return null
    if (typeof e.award !== "boolean") return null
    const n = dayNum(e.day)
    if (n === null) return null
    byCategory[e.category]++
    if (e.award) awards++
    perDay.set(n, (perDay.get(n) || 0) + 1)
    const m = e.day.slice(0, 7)
    months.set(m, (months.get(m) || 0) + 1)
  }
  const days = [...perDay.keys()].sort((a, b) => a - b)
  const dated = input.events.length
  let busiestDay: string | null = null
  let busiestDayCount = 0
  const fmt = (n: number) => new Date(n * DAY).toISOString().slice(0, 10)
  for (const d of days) {
    const c = perDay.get(d)!
    if (c > busiestDayCount) {
      busiestDay = fmt(d)
      busiestDayCount = c
    }
  }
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
  let recent7 = 0
  let recent28 = 0
  let futureDated = 0
  for (const e of input.events) {
    const n = dayNum(e.day)!
    if (n > t) futureDated++
    else {
      if (n > t - 7) recent7++
      if (n > t - 28) recent28++
    }
  }
  let streakDays = 0
  const anchor = perDay.has(t) ? t : perDay.has(t - 1) ? t - 1 : null
  if (anchor !== null)
    while (perDay.has(anchor - streakDays)) streakDays++
  const nextMilestone = MILESTONES.find((m) => input.totalRaw < m) ?? null
  return {
    total: input.totalRaw,
    dated,
    undated: input.totalRaw - dated,
    byCategory,
    awards,
    activeDays: days.length,
    busiestDay,
    busiestDayCount,
    monthsCovered: months.size,
    busiestMonth,
    busiestMonthCount,
    earliest: days.length ? fmt(days[0]) : null,
    latest: days.length ? fmt(days[days.length - 1]) : null,
    spanDays: days.length ? days[days.length - 1] - days[0] : null,
    recent7,
    recent28,
    futureDated,
    daysSinceLatest: past.length ? t - past[past.length - 1] : null,
    streakDays,
    longestGapDays,
    nextMilestone,
    toMilestone: nextMilestone === null ? null : nextMilestone - input.totalRaw,
  }
}
