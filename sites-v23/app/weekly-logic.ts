// Pure read-only logic for the 6.2 weekly review. Never writes the save.
// The week is Monday-Sunday in Asia/Tokyo calendar days; `today` is the
// Tokyo day string the caller already computed, so this module never
// reads a clock and cannot disagree with the rest of the page.
// Future-dated rows (after today) never count: a plan is not a result.
// Last week's expense is the same elapsed span (Mon..today's weekday),
// not the full week, so the delta stays honest mid-week.
export type WeeklyInput = {
  completions: { day: string }[]
  exp: { day: string; amount: number }[]
  expenses: { date: string; amount: number }[]
}
export type WeeklyReview = {
  start: string
  end: string
  days: { day: string; count: number }[]
  completions: number
  activeDays: number
  exp: number
  expense: number
  lastExpense: number
  expenseDelta: number
}
const DAY = 864e5
function dayNum(s: unknown): number | null {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null
  const t = Date.parse(s + "T00:00:00Z")
  if (Number.isNaN(t)) return null
  // Reject impossible dates such as 2026-02-31 rolling into March.
  return new Date(t).toISOString().slice(0, 10) === s ? t / DAY : null
}
const dayStr = (n: number) => new Date(n * DAY).toISOString().slice(0, 10)

export function weeklyReview(
  input: WeeklyInput,
  today: string,
): WeeklyReview | null {
  const t = dayNum(today)
  if (t === null) return null
  // 1970-01-01 (day 0) was a Thursday; Monday-based offset from it.
  const start = t - ((t + 3) % 7)
  const days = Array.from({ length: 7 }, (_, i) => ({
    day: dayStr(start + i),
    count: 0,
  }))
  let completions = 0
  for (const c of Array.isArray(input?.completions) ? input.completions : []) {
    const n = dayNum(c?.day)
    if (n === null || n < start || n > t) continue
    days[n - start].count++
    completions++
  }
  let exp = 0
  for (const e of Array.isArray(input?.exp) ? input.exp : []) {
    const n = dayNum(e?.day)
    if (n === null || n < start || n > t || !Number.isFinite(e.amount)) continue
    if (e.amount > 0) exp += e.amount
  }
  let expense = 0
  let lastExpense = 0
  for (const e of Array.isArray(input?.expenses) ? input.expenses : []) {
    const n = dayNum(e?.date)
    if (n === null || !Number.isFinite(e.amount)) continue
    if (n >= start && n <= t) expense += e.amount
    else if (n >= start - 7 && n <= t - 7) lastExpense += e.amount
  }
  return {
    start: dayStr(start),
    end: dayStr(start + 6),
    days,
    completions,
    activeDays: days.filter((d) => d.count > 0).length,
    exp,
    expense,
    lastExpense,
    expenseDelta: expense - lastExpense,
  }
}
