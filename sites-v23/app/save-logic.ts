// Pure read-only logic for the 6.2 save outlook. Never writes the
// save, never triggers a backup and never awards EXP: it only
// summarises counts and days module-adapter derived from the real
// event log, the real backup list and audit() itself, so the figures
// here agree with the REV / receipt shown on the same page.
//
// Backup freshness is a plain age reading, not a health verdict:
// fresh = latest backup today or yesterday, aging = within a week,
// stale = older than a week, unknown = no real backup day was
// supplied. A future or invalid backup day is never trusted.
export type SaveInput = {
  rev: number
  events: number
  records: number
  days: string[]
  backupDay: string | null
  audit: {
    checkedDay: string | null
    pending: number
    reset: boolean
    current: boolean
  }
}
export type SaveOutlook = {
  rev: number
  events: number
  records: number
  backupDay: string | null
  backupAgeDays: number | null
  backupState: "fresh" | "aging" | "stale" | "unknown"
  events7: number
  events28: number
  activeDays28: number
  lastEventDay: string | null
  daysSinceLastEvent: number | null
  auditCheckedDay: string | null
  auditPending: number
  auditReset: boolean
  auditCurrent: boolean
}
const DAY = 864e5
function dayNum(s: unknown): number | null {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null
  const t = Date.parse(s + "T00:00:00Z")
  if (Number.isNaN(t)) return null
  return new Date(t).toISOString().slice(0, 10) === s ? t / DAY : null
}
const count = (v: unknown) =>
  Number.isInteger(v) && (v as number) >= 0 ? (v as number) : null

export function saveOutlook(input: SaveInput, today: string): SaveOutlook | null {
  const t = dayNum(today)
  if (t === null || !input) return null
  const rev = count(input.rev)
  const events = count(input.events)
  const records = count(input.records)
  const pending = count(input.audit?.pending)
  if (rev === null || events === null || records === null || pending === null)
    return null
  // The adapter emits one day per effective event; a mismatch means
  // the input did not come from the real log, so refuse to render.
  const rawDays = Array.isArray(input.days) ? input.days : []
  if (rawDays.length !== events) return null
  const nums: number[] = []
  let lastEventDay: string | null = null
  for (const d of rawDays) {
    const n = dayNum(d)
    if (n === null || n > t) continue
    nums.push(n)
    if (!lastEventDay || d > lastEventDay) lastEventDay = d
  }
  const backupNum = dayNum(input.backupDay)
  const backupAgeDays =
    backupNum !== null && backupNum <= t ? t - backupNum : null
  const checkedNum = dayNum(input.audit?.checkedDay)
  return {
    rev,
    events,
    records,
    backupDay: backupAgeDays === null ? null : input.backupDay,
    backupAgeDays,
    backupState:
      backupAgeDays === null
        ? "unknown"
        : backupAgeDays <= 1
          ? "fresh"
          : backupAgeDays <= 7
            ? "aging"
            : "stale",
    events7: nums.filter((n) => t - n < 7).length,
    events28: nums.filter((n) => t - n < 28).length,
    activeDays28: new Set(nums.filter((n) => t - n < 28)).size,
    lastEventDay,
    daysSinceLastEvent:
      lastEventDay === null ? null : t - (dayNum(lastEventDay) as number),
    auditCheckedDay:
      checkedNum !== null && checkedNum <= t ? input.audit.checkedDay : null,
    auditPending: pending,
    auditReset: input.audit?.reset === true,
    auditCurrent: input.audit?.current === true,
  }
}
