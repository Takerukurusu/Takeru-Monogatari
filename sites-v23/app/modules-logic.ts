// Pure read-only logic for the V28 module panel. Never writes the save.
// All "today / this month" boundaries use Asia/Tokyo, not UTC: at
// 2026-12-31T15:30Z it is already 2027-01-01 in Tokyo, and the panel
// must roll the month over then, not nine hours later.
export type Reminder = { title: string; jTitle?: string; date: string }
export type ModuleData = {
  lastKm: number
  nowKm: number
  dates: string[]
  expenses: { date: string; amount: number }[]
  lastBackupAt: string | null
  reminders?: Reminder[]
}
export type PanelView = {
  month: string
  monthExpense: number
  streakDays: number
  // True when the streak is anchored to yesterday: it still shows its
  // day count, but today has no completion yet, so it breaks at Tokyo
  // midnight unless a quest is completed today. Without this flag the
  // count alone looks safe all day.
  streakAtRisk: boolean
  kmLeft: number | null
  maintenance: "ok" | "due-soon" | "overdue" | "unknown"
  backupAgeDays: number | null
  backup: "fresh" | "stale" | "unknown"
  reminders: (Reminder & {
    daysLeft: number
    level: "overdue" | "today" | "soon"
  })[]
  // Full in-window count and how many the 5-item cap hides, so the
  // expanded list can say "N more" instead of silently truncating:
  // the badge may say 8 while the list shows 5.
  remindersTotal: number
  remindersHidden: number
  // Urgent counts for the collapsed panel button: a reminder hidden
  // behind a default-closed panel reminds nobody. Counted before the
  // 5-item display cap, so 8 overdue quests badge as 8, not 5.
  alerts: { overdue: number; today: number; total: number }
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
  // Due reminders: overdue, today, or within 7 Tokyo days, soonest
  // first, at most 5. Invalid dates and empty titles never render;
  // far-future quests stay out so the panel remains a nudge, not a list.
  const due = (Array.isArray(data.reminders) ? data.reminders : [])
    .flatMap((r) => {
      const n = r && typeof r.title === "string" && r.title.trim() ? dayNum(r.date) : null
      if (n === null || todayNum === null) return []
      const daysLeft = n - todayNum
      if (daysLeft > 7) return []
      return [{
        title: r.title,
        jTitle: typeof r.jTitle === "string" && r.jTitle.trim() ? r.jTitle : undefined,
        date: r.date.slice(0, 10),
        daysLeft,
        level: (daysLeft < 0 ? "overdue" : daysLeft === 0 ? "today" : "soon") as
          "overdue" | "today" | "soon",
      }]
    })
    .sort((a, b) => a.daysLeft - b.daysLeft || a.title.localeCompare(b.title))
  const maintenance: PanelView["maintenance"] =
    kmLeft === null
      ? "unknown"
      : kmLeft < 0
        ? "overdue"
        : kmLeft <= 200
          ? "due-soon"
          : "ok"
  const backup: PanelView["backup"] =
    backupAgeDays === null || backupAgeDays < 0
      ? "unknown"
      : backupAgeDays > 7
        ? "stale"
        : "fresh"
  const overdue = due.filter((r) => r.level === "overdue").length
  const dueToday = due.filter((r) => r.level === "today").length
  const streak = streakDays(data.dates, today)
  const todayDone =
    todayNum !== null &&
    Array.isArray(data.dates) &&
    data.dates.some((d) => dayNum(d) === todayNum)
  const streakAtRisk = streak > 0 && !todayDone
  // JST is UTC+9 with no DST, so the Tokyo hour is a fixed shift.
  const tokyoHour = (now.getUTCHours() + 9) % 24
  return {
    reminders: due.slice(0, 5),
    remindersTotal: due.length,
    remindersHidden: Math.max(0, due.length - 5),
    // "soon" (1-7 days) does not badge: only things already late or
    // due today, plus overdue maintenance and a stale backup. An
    // at-risk streak badges only from 18:00 Tokyo time: in the morning
    // it would nag every single day, in the evening it is the last
    // chance to keep the streak before midnight.
    alerts: {
      overdue,
      today: dueToday,
      total:
        overdue +
        dueToday +
        (maintenance === "overdue" ? 1 : 0) +
        (backup === "stale" ? 1 : 0) +
        (streakAtRisk && tokyoHour >= 18 ? 1 : 0),
    },
    month,
    monthExpense,
    streakDays: streak,
    streakAtRisk,
    kmLeft,
    maintenance,
    backupAgeDays,
    backup,
  }
}

