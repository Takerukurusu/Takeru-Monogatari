// Read-only adapter: real save shapes (Task[] + EventRow[]) -> ModuleData
// for the V28 module panel. Pure function, no writes, no sample data.
//
// Why this exists: ModulePanel only renders with a real `data` prop, but
// nothing mapped the game's actual records into that shape, so the panel
// could not be wired into page.tsx without guessing field meanings.
// Meanings below are taken from data.ts / life.tsx, not invented:
//   - bike(all): km = latest odometer, oil = last oil-change km;
//     panel shows lastKm + 1500 - nowKm, which equals bike().remain.
//   - expenses: section 10, kind 7 is 支出 (kind 6 is 收入, see acct in
//     life.tsx and funds().cashflow). Archived rows are excluded, except
//     linked garage rows still attached (code !== "detached"), matching
//     funds(). Garage section-7 costs are NOT added again here, to avoid
//     double counting linked entries.
//   - dates: days a quest transitioned into status 2 (已完成), section 0,
//     kind !== 7, using period when present else the Tokyo calendar day
//     of the event stamp (same convention as annualCompletions). Later
//     edits of an already-completed quest do not extend the streak; a
//     recurring quest completing in a new period counts again.
//   - reminders: open quests (section 0, not archived, status !== 2,
//     kind !== 7) with a real day: due when valid, else date (the
//     planned day rows carry, e.g. an arrival). Window/level/cap live
//     in modules-logic panelView; nothing is invented for undated quests.
//   - lastBackupAt: the save itself has no backup timestamp field, so
//     the caller passes the real latest backup day from the same
//     /api?backups=1 list the Vault shows (latestBackupDay below).
//     Absent/invalid/future values stay null (panel shows 未记录); it is
//     never derived from the audit sync-check stamp.
//
// Returns undefined when the log is empty (not loaded yet / no real
// events), so the panel stays hidden instead of showing seed-only figures.
// Caller contract: pass `all`/`log` only after a successful real load.
import { bike, effective, tokyo, type EventRow, type Task } from "./data"
import type { ModuleData } from "./modules"

const validDay = (d: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(d) &&
  new Date(d + "T00:00:00Z").toISOString().slice(0, 10) === d

export function completionDays(log: EventRow[]): string[] {
  const prev = new Map<string, Task>()
  const days = new Set<string>()
  for (const e of effective(log)) {
    const t = e.task
    const old = prev.get(t.id)
    prev.set(t.id, t)
    if (t.section || t.kind === 7 || t.status !== 2) continue
    const day = t.period || tokyo(Date.parse(e.stamp))
    if (!validDay(day)) continue
    if (old?.status === 2 && (old.period || "") === (t.period || "")) continue
    days.add(day)
  }
  return [...days].sort()
}

// Latest real backup day from GET /api?backups=1 ([{day, rev}], the
// list vault.tsx renders). Order is not trusted: take the max valid
// day not after Tokyo today. Anything else -> null, never fabricated.
export function latestBackupDay(days: unknown, today: string = tokyo()): string | null {
  if (!Array.isArray(days) || !validDay(today)) return null
  let best: string | null = null
  for (const row of days) {
    const day = (row as { day?: unknown } | null)?.day
    if (typeof day === "string" && validDay(day) && day <= today && (!best || day > best)) best = day
  }
  return best
}

export function moduleData(
  all: Task[],
  log: EventRow[],
  lastBackupAt: string | null = null,
): ModuleData | undefined {
  if (!log.length) return undefined
  const b = bike(all)
  const expenses = all
    .filter(
      (t) =>
        t.section === 10 &&
        t.kind === 7 &&
        (!t.arch || (t.id.startsWith("linked-") && t.code !== "detached")) &&
        validDay(t.date) &&
        Number.isFinite(t.cost),
    )
    .map((t) => ({ date: t.date, amount: t.cost }))
    .sort((a, c) => a.date.localeCompare(c.date))
  const reminders = all.flatMap((t) => {
    if (t.section || t.arch || t.status === 2 || t.kind === 7) return []
    const date = validDay(t.due) ? t.due : validDay(t.date) ? t.date : null
    if (!date || !t.title.trim()) return []
    return [{ title: t.title, jTitle: t.jTitle || undefined, date }]
  })
  return {
    lastKm: b.oil,
    nowKm: b.km,
    dates: completionDays(log),
    expenses,
    reminders,
    lastBackupAt:
      lastBackupAt && validDay(lastBackupAt.slice(0, 10))
        ? lastBackupAt
        : null,
  }
}
