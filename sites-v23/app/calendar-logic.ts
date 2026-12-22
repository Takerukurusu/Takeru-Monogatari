// Pure read-only month-calendar logic (6.1 suite: calendar).
// Weeks start on Monday (matches the quest week already used in page.tsx).
// Dates are plain YYYY-MM-DD strings in Asia/Tokyo terms: the caller passes
// `today` from the app's Tokyo clock, so no timezone math happens here.
export type CalCell = {
  date: string
  day: number
  inMonth: boolean
  isToday: boolean
  count: number
  overdue: number
}
export type CalEvent = { date: string; done?: boolean }

const DAY = 864e5

function validDay(s: unknown): number | null {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null
  const t = Date.parse(s + "T00:00:00Z")
  if (Number.isNaN(t)) return null
  // Reject impossible dates such as 2026-02-31 rolling into March.
  return new Date(t).toISOString().slice(0, 10) === s ? t : null
}

export function shiftMonth(month: string, delta: number): string {
  if (!/^\d{4}-\d{2}$/.test(month)) return month
  const [y, m] = month.split("-").map(Number)
  const t = Date.UTC(y, m - 1 + delta, 1)
  return new Date(t).toISOString().slice(0, 7)
}

// Six Monday-first weeks covering `month` (YYYY-MM). `events` only add
// per-day counts; an event before `today` that is not done counts as
// overdue so the grid can mark it without listing titles.
export function monthGrid(month: string, today: string, events: CalEvent[]): CalCell[][] {
  const first = validDay(month + "-01")
  if (first === null) return []
  const counts = new Map<string, { count: number; overdue: number }>()
  for (const e of Array.isArray(events) ? events : []) {
    if (!e || validDay(e.date) === null) continue
    const c = counts.get(e.date) ?? { count: 0, overdue: 0 }
    c.count++
    if (!e.done && e.date < today) c.overdue++
    counts.set(e.date, c)
  }
  // Monday on or before the 1st: getUTCDay 0=Sun..6=Sat.
  const lead = (new Date(first).getUTCDay() + 6) % 7
  const start = first - lead * DAY
  const weeks: CalCell[][] = []
  for (let w = 0; w < 6; w++) {
    const week: CalCell[] = []
    for (let d = 0; d < 7; d++) {
      const date = new Date(start + (w * 7 + d) * DAY).toISOString().slice(0, 10)
      const c = counts.get(date)
      week.push({
        date,
        day: Number(date.slice(8, 10)),
        inMonth: date.startsWith(month),
        isToday: date === today,
        count: c?.count ?? 0,
        overdue: c?.overdue ?? 0,
      })
    }
    weeks.push(week)
  }
  return weeks
}
