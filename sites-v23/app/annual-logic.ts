// Pure read-only logic for the 6.2 annual outlook. Never writes the
// save and never awards EXP: it only summarises the completion days
// module-adapter derived from annualCompletions() itself, so the
// total here always agrees with the 年度足迹 count on the same page.
//
// The year-end projection is a pace estimate, not a target or a
// promise: completions so far this year scaled by elapsed days. It
// only appears for the current year once at least 30 days have
// elapsed, and never for a past or future year. The previous-year
// comparison uses the same month-day cutoff for the current year
// (leap day clamps to Feb 28) and the full previous year otherwise.
export type AnnualInput = {
  completions: { day: string; cat: number }[]
}
export type AnnualOutlook = {
  year: number
  total: number
  monthly: number[]
  bestMonth: number | null
  bestMonthCount: number
  activeDays: number
  longestStreak: number
  topCat: number | null
  topCatCount: number
  prevTotal: number | null
  prevSamePeriod: boolean
  elapsedDays: number | null
  remainingDays: number | null
  projectedTotal: number | null
}
const DAY = 864e5
function dayNum(s: unknown): number | null {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null
  const t = Date.parse(s + "T00:00:00Z")
  if (Number.isNaN(t)) return null
  return new Date(t).toISOString().slice(0, 10) === s ? t / DAY : null
}
const isLeap = (y: number) => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)

export function annualOutlook(
  input: AnnualInput,
  year: number,
  today: string,
): AnnualOutlook | null {
  const t = dayNum(today)
  if (t === null || !input) return null
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return null
  const todayYear = +today.slice(0, 4)
  const monthly = Array(12).fill(0)
  const days = new Set<number>()
  const cats = new Map<number, number>()
  let total = 0
  let prevTotal = 0
  // Same-period cutoff in the previous year; Feb 29 clamps to Feb 28.
  const cutoff =
    today.slice(5) === "02-29" && !isLeap(year - 1)
      ? "02-28"
      : today.slice(5)
  for (const c of Array.isArray(input.completions) ? input.completions : []) {
    const n = dayNum(c?.day)
    // A completion dated after today is a plan or bad data, not a result:
    // it must not inflate the total or the year-end projection.
    if (n === null || n > t) continue
    const y = +c.day.slice(0, 4)
    if (y === year) {
      total++
      monthly[+c.day.slice(5, 7) - 1]++
      days.add(n)
      if (Number.isInteger(c.cat) && c.cat >= 0 && c.cat < 8)
        cats.set(c.cat, (cats.get(c.cat) || 0) + 1)
    } else if (y === year - 1) {
      if (year !== todayYear || c.day.slice(5) <= cutoff) prevTotal++
    }
  }
  let bestMonth: number | null = null
  let bestMonthCount = 0
  monthly.forEach((count, i) => {
    if (count > bestMonthCount) {
      bestMonth = i + 1
      bestMonthCount = count
    }
  })
  let longestStreak = 0
  let run = 0
  let prev: number | null = null
  for (const n of [...days].sort((a, b) => a - b)) {
    run = prev !== null && n === prev + 1 ? run + 1 : 1
    if (run > longestStreak) longestStreak = run
    prev = n
  }
  let topCat: number | null = null
  let topCatCount = 0
  for (const [cat, count] of [...cats.entries()].sort((a, b) => a[0] - b[0])) {
    if (count > topCatCount) {
      topCat = cat
      topCatCount = count
    }
  }
  const daysInYear = isLeap(year) ? 366 : 365
  const elapsedDays =
    year === todayYear ? t - Date.parse(year + "-01-01T00:00:00Z") / DAY + 1 : null
  return {
    year,
    total,
    monthly,
    bestMonth,
    bestMonthCount,
    activeDays: days.size,
    longestStreak,
    topCat,
    topCatCount,
    prevTotal: year > todayYear ? null : prevTotal,
    prevSamePeriod: year === todayYear,
    elapsedDays,
    remainingDays: elapsedDays === null ? null : daysInYear - elapsedDays,
    projectedTotal:
      elapsedDays !== null && elapsedDays >= 30 && total > 0
        ? Math.round((total / elapsedDays) * daysInYear)
        : null,
  }
}
