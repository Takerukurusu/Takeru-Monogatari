// Pure read-only logic for the V28 module panel. Never writes the save.
// All "today / this month" boundaries use Asia/Tokyo, not UTC: at
// 2026-12-31T15:30Z it is already 2027-01-01 in Tokyo, and the panel
// must roll the month over then, not nine hours later.
export type ModuleData = {
  lastKm: number
  nowKm: number
  dates: string[]
  expenses: { date: string; amount: number }[]
  lastBackupAt: string | null
}
export type PanelView = {
  month: string
  monthExpense: number
  streakDays: number
  kmLeft: number | null
  maintenance: "ok" | "due-soon" | "overdue" | "unknown"
  backupAgeDays: number | null
  backup: "fresh" | "stale" | "unknown"
}
const DAY = 864e5
// Calendar date (YYYY-MM-DD) in Asia/Tokyo for an instant. en-CA gives
// ISO order; fall back to a fixed +09:00 shift (JST has no DST) if the
// runtime lacks the time-zone database.
export function tokyoDate(now: Date): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Tokyo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now)
  } catch {
    return new Date(now.getTime() + 9 * 3600e3).toISOString().slice(0, 10)
  }
}
function dayNum(s: unknown): number | null {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}/.test(s)) return null
  const t = Date.parse(s.slice(0, 10) + "T00:00:00Z")
  if (Number.isNaN(t)) return null
  // Reject impossible dates such as 2026-02-31 rolling into March.
  return new Date(t).toISOString().slice(0, 10) === s.slice(0, 10) ? t / DAY : null
}
// Consecutive recorded days ending today (Tokyo). Yesterday still counts
// so the streak does not drop to zero before today's task is done;
// anything older, duplicated, invalid or in the future does not count.
export function streakDays(dates: string[], today: string): number {
  const t = dayNum(today)
  if (t === null || !Array.isArray(dates)) return 0
  const days = new Set<number>()
  for (const d of dates) {
    const n = dayNum(d)
    if (n !== null && n <= t) days.add(n)
  }
  let anchor = days.has(t) ? t : days.has(t - 1) ? t - 1 : null
  if (anchor === null) return 0
  let n = 0
  while (days.has(anchor)) {
    n++
    anchor--
  }
  return n
}
export function panelView(data: ModuleData, now: Date): PanelView {
  const today = tokyoDate(now)
  const month = today.slice(0, 7)
  const monthExpense = (Array.isArray(data.expenses) ? data.expenses : [])
    .filter(
      (e) =>
        e &&
        typeof e.date === "string" &&
        e.date.startsWith(month) &&
        dayNum(e.date) !== null &&
        Number.isFinite(e.amount),
    )
    .reduce((s, e) => s + e.amount, 0)
  const kmKnown = Number.isFinite(data.lastKm) && Number.isFinite(data.nowKm)
  const kmLeft = kmKnown ? data.lastKm + 1500 - data.nowKm : null
  const backupDay = dayNum(data.lastBackupAt)
  const todayNum = dayNum(today)
  const backupAgeDays =
    backupDay === null || todayNum === null ? null : todayNum - backupDay
  return {
    month,
    monthExpense,
    streakDays: streakDays(data.dates, today),
    kmLeft,
    maintenance:
      kmLeft === null
        ? "unknown"
        : kmLeft < 0
          ? "overdue"
          : kmLeft <= 200
            ? "due-soon"
            : "ok",
    backupAgeDays,
    backup:
      backupAgeDays === null || backupAgeDays < 0
        ? "unknown"
        : backupAgeDays > 7
          ? "stale"
          : "fresh",
  }
}
