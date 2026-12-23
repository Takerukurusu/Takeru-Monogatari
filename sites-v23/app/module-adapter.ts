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
import {
  annualCompletions,
  audit,
  bike,
  effective,
  maintenance,
  recurring,
  restore,
  fixtureBaseline,
  tokyo,
  type EventRow,
  type Baseline,
  type Task,
} from "./data"
import { achievementStats, badgeStates, RANKS } from "./achievement-logic"
import type { AchievementInput } from "./achievement-outlook-logic"
import type { AnnualInput } from "./annual-logic"
import type { ExploreInput } from "./explore-logic"
import type { FinanceInput } from "./finance-logic"
import type { GarageInput } from "./garage-logic"
import type { HistoryInput } from "./history-outlook-logic"
import type { LevelInput } from "./level-logic"
import type { MemoirInput } from "./memoir-logic"
import type { SaveInput } from "./save-logic"
import type { WeeklyInput } from "./weekly-logic"
import type { ModuleData } from "./modules"

const validDay = (d: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false
  const t = Date.parse(d + "T00:00:00Z")
  // Month 13 / day 32 parse to NaN; toISOString would throw on those.
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === d
}

// Each transition into 已完成 (section 0, kind !== 7), one entry per
// completion; a recurring quest completing in a new period counts again,
// later edits of an already-completed quest do not.
export function completionEvents(log: EventRow[]): { day: string }[] {
  const prev = new Map<string, Task>()
  const out: { day: string }[] = []
  for (const e of effective(log)) {
    const t = e.task
    const old = prev.get(t.id)
    prev.set(t.id, t)
    if (t.section || t.kind === 7 || t.status !== 2) continue
    const day = t.period || tokyo(Date.parse(e.stamp))
    if (!validDay(day)) continue
    if (old?.status === 2 && (old.period || "") === (t.period || "")) continue
    out.push({ day })
  }
  return out
}

export function completionDays(log: EventRow[]): string[] {
  return [...new Set(completionEvents(log).map((c) => c.day))].sort()
}

// Expense rows shared by the module panel and the weekly review:
// section 10, kind 7, archived excluded except still-linked garage rows.
function expenseRows(all: Task[]): { date: string; amount: number }[] {
  return all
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
}

// First-award EXP events, mirroring restore(): baseline-completed quests
// are pre-paid and only the first award per quest counts, attributed
// to that award's Tokyo day. Shared by the weekly review and the
// level outlook so both pace figures agree with the settled total.
function awardEvents(
  log: EventRow[],
  base: Baseline = fixtureBaseline,
): { day: string; amount: number }[] {
  const paid = new Set(
    base.tasks.filter((t) => !t.section && t.status === 2).map((t) => t.id),
  )
  const exp: { day: string; amount: number }[] = []
  for (const e of effective(log)) {
    if (!e.award || e.award <= 0 || paid.has(e.task.id)) continue
    paid.add(e.task.id)
    const day = tokyo(Date.parse(e.stamp))
    if (validDay(day)) exp.push({ day, amount: e.award })
  }
  return exp
}

// 6.2 weekly review input, same real-records-only contract as moduleData.
export function weeklyData(
  all: Task[],
  log: EventRow[],
  base: Baseline = fixtureBaseline,
): WeeklyInput | undefined {
  if (!log.length) return undefined
  return {
    completions: completionEvents(log),
    exp: awardEvents(log, base),
    expenses: expenseRows(all),
  }
}

// 6.2 level outlook input, same contract. Level state comes from
// restore() itself (never recomputed differently here); potential is
// the preset XP of quests that can still settle exactly once: section
// 0, not archived, not cancelled (kind 7), not already paid, and not
// recurring (page reward() pays recurring quests 0). Titles never
// leave this function, only the count and total.
export function levelData(
  all: Task[],
  log: EventRow[],
  base: Baseline = fixtureBaseline,
): LevelInput | undefined {
  if (!log.length) return undefined
  const { exp, lv, progress, paid } = restore(log, tokyo(), base)
  let potential = 0
  let potentialCount = 0
  for (const t of all) {
    if (t.section || t.arch || t.kind === 7 || paid.has(t.id)) continue
    if (recurring(t, base) || !Number.isFinite(t.xp) || t.xp <= 0) continue
    potential += t.xp
    potentialCount++
  }
  return { lv, exp, progress, awards: awardEvents(log, base), potential, potentialCount }
}

// 6.2 monthly finance outlook input, same real-records-only contract.
// Flow rows mirror funds().cashflow: section 10, kind 6 收入 / 7 支出,
// archived excluded except still-linked garage rows, so month totals
// agree with the Finance panel. Balance rows (kind < 6) never enter;
// titles/notes never leave this function.
export function financeData(
  all: Task[],
  log: EventRow[],
): FinanceInput | undefined {
  if (!log.length) return undefined
  const flows = all
    .filter(
      (t) =>
        t.section === 10 &&
        (t.kind === 6 || t.kind === 7) &&
        (!t.arch || (t.id.startsWith("linked-") && t.code !== "detached")) &&
        validDay(t.date) &&
        Number.isFinite(t.cost) &&
        t.cost > 0,
    )
    .map((t) => ({
      date: t.date,
      kind: t.kind as 6 | 7,
      amount: t.cost,
    }))
    .sort((a, c) => a.date.localeCompare(c.date))
  return { flows }
}

// 6.2 garage outlook input, same real-records-only contract.
// Odometer/oil figures come from bike() itself and the maintenance
// summary from maintenance(), never recomputed differently here;
// entries are bike().entries (section 7, not archived) reduced to
// the numeric fields only, titles/notes never leave this function.
export function garageData(
  all: Task[],
  log: EventRow[],
  base: Baseline=fixtureBaseline,
): GarageInput | undefined {
  if (!log.length) return undefined
  const b = bike(all,base)
  const checks = maintenance(all,tokyo(),base)
  const lefts = checks
    .map((c) => c.left)
    .filter((v): v is number => v !== null && Number.isFinite(v))
  const dues = checks
    .map((c) => c.days)
    .filter((v): v is number => v !== null && Number.isFinite(v))
  return {
    km: b.km,
    oilKm: b.oil,
    oilDueKm: b.due,
    entries: b.entries.map((t) => ({
      date: t.date,
      kind: t.kind,
      km: t.km,
      cost: t.cost,
      litres: t.litres,
      full: t.full,
    })),
    maintAlerts: checks.filter((c) => c.alert).length,
    maintNearestLeftKm: lefts.length ? Math.min(...lefts) : null,
    maintNearestDueDays: dues.length ? Math.min(...dues) : null,
  }
}

// 6.2 annual outlook input, same real-records-only contract.
// Completions come from annualCompletions() itself, run once per
// year present in baseline dates / event stamps / periods, so the
// outlook total always agrees with the annual page count. Only the
// completion day and category leave this function, never titles.
export function annualData(
  log: EventRow[],
  base: Baseline = fixtureBaseline,
): AnnualInput | undefined {
  if (!log.length) return undefined
  const years = new Set<number>()
  for (const t of base.tasks) if (validDay(t.date)) years.add(+t.date.slice(0, 4))
  for (const e of effective(log)) {
    const day = e.task.period || tokyo(Date.parse(e.stamp))
    if (validDay(day)) years.add(+day.slice(0, 4))
  }
  const completions: { day: string; cat: number }[] = []
  for (const y of [...years].sort((a, b) => a - b))
    for (const t of annualCompletions(log, String(y), base))
      if (validDay(t.date)) completions.push({ day: t.date, cat: t.cat })
  completions.sort((a, b) => a.day.localeCompare(b.day))
  return { completions }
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
  base: Baseline=fixtureBaseline,
): ModuleData | undefined {
  if (!log.length) return undefined
  const b = bike(all,base)
  const expenses = expenseRows(all)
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


// 6.2 save outlook input, same real-records-only contract. REV is
// the raw log length the slot card shows; event days and the record
// count come from effective(log) (post-restore view), reduced to
// Tokyo days and a distinct-id count only, titles/ids never leave
// this function. The audit state is audit() itself; backupDay is
// the real latest backup day the caller read from /api?backups=1
// (latestBackupDay), never derived from the audit stamp.
export function saveData(
  log: EventRow[],
  backupDay: string | null,
  today: string = tokyo(),
): SaveInput | undefined {
  if (!log.length) return undefined
  const entries = effective(log)
  const check = audit(log, today)
  const checkedMs = check.checkedAt ? Date.parse(check.checkedAt) : NaN
  return {
    rev: log.length,
    events: entries.length,
    records: new Set(entries.map((e) => e.task.id)).size,
    days: entries.map((e) => tokyo(Date.parse(e.stamp))),
    backupDay: backupDay && validDay(backupDay) ? backupDay : null,
    audit: {
      checkedDay: Number.isNaN(checkedMs) ? null : tokyo(checkedMs),
      pending: check.pending,
      reset: check.reset,
      current: check.current,
    },
  }
}

// 6.2 explore outlook input, same real-records-only contract. The
// visited list is the explore record's (r2-8) `next` field, parsed
// exactly as widgets.tsx Explore parses it, so the outlook count
// agrees with the x / 47 card on the same page. An empty `next`
// mirrors the page's built-in starting set [11, 12, 13] and is
// flagged recorded=false so it is never shown as a saved fact.
// Only prefecture indices leave this function, never the note text.
export function exploreData(
  all: Task[],
  log: EventRow[],
): ExploreInput | undefined {
  if (!log.length) return undefined
  const record = all.find((t) => t.id === "r2-8")
  if (!record) return undefined
  if (!record.next) return { visited: [11, 12, 13], recorded: false }
  return { visited: record.next.split(",").map(Number), recorded: true }
}

// 6.2 achievement outlook input, same real-records-only contract.
// Records are section 3, not archived — the exact rows page.tsx
// hands AchievementHall — and every figure comes from
// achievement-logic's own achievementStats/badgeStates, so the
// outlook cannot disagree with the hall below it. Settlement days
// are the shared first-award events (restore()口径). Only counts,
// series progress pairs and days leave this function; titles, notes
// and badge names never do. The settled-task list achievementStats
// also reports on is not part of the outlook, hence the empty list.
export function achievementData(
  all: Task[],
  log: EventRow[],
  base: Baseline = fixtureBaseline,
): AchievementInput | undefined {
  if (!log.length) return undefined
  const records = all.filter((t) => t.section === 3 && !t.arch)
  const badges = badgeStates(all, restore(log, tokyo(), base).paid,base)
  const stats = achievementStats(records, badges, effective(log), [])
  const years = records
    .filter((t) => validDay(t.date))
    .map((t) => +t.date.slice(0, 4))
  return {
    total: stats.total,
    byKind: stats.byKind,
    byRank: RANKS.map((r) => stats.byRank[r] || 0) as AchievementInput["byRank"],
    series: stats.series.map((x) => ({
      done: x.progress.done,
      total: x.progress.total,
    })),
    badgesUnlocked: stats.badgesUnlocked,
    badgesTotal: stats.badgesTotal,
    settlements: awardEvents(log, base)
      .map((a) => a.day)
      .sort(),
    datedCount: years.length,
    earliestYear: years.length ? Math.min(...years) : null,
    latestYear: years.length ? Math.max(...years) : null,
  }
}

// 6.2 memoir outlook input, same real-records-only contract. The
// event set mirrors collection.tsx Memoir exactly: hand-written
// section-15 entries plus completed non-recurring quests (dated by
// first transition into status 2, baseline-completed quests keep their
// recorded date), plus the timeline's two built-in marks when no
// matching entry exists. Only the day and written/photo flags leave
// this function, never titles, notes or media ids. Entries whose
// derived day is not a real calendar day are dropped here (the
// timeline would sort them as raw strings); the outlook then counts
// only dated events instead of guessing.
export function memoirData(
  all: Task[],
  log: EventRow[],
  base: Baseline = fixtureBaseline,
): MemoirInput | undefined {
  if (!log.length) return undefined
  const completedIds = new Set(
    log.filter((e) => e.task.status === 2).map((e) => e.task.id),
  )
  const entries = all.filter(
    (t) =>
      !t.arch &&
      (t.section === 15 ||
        (t.section === 0 &&
          t.status === 2 &&
          !recurring(t, base) &&
          (t.date || completedIds.has(t.id)))),
  )
  const firstDone = new Map<string, string>()
  for (const e of effective(log))
    if (e.task.status === 2 && !firstDone.has(e.task.id))
      firstDone.set(e.task.id, tokyo(Date.parse(e.stamp)))
  const seedDone = new Set(base.tasks.filter((a) => a.status === 2).map((a) => a.id))
  const events = entries.map((t) => ({
    day:
      t.section === 15
        ? t.date
        : firstDone.has(t.id) && !seedDone.has(t.id)
          ? firstDone.get(t.id)!
          : t.date,
    written: t.section === 15,
    photo: t.section === 15 && !!t.next,
  }))
  const marks=base.profilePresentation?.adapterMarks??[]
  for (const [day, title] of marks)
    if (!entries.some((t) => t.date === day && t.title === title))
      events.push({ day, written: false, photo: false })
  return { events: events.filter((e) => validDay(e.day)),...(base.profilePresentation?{chapterBounds:base.profilePresentation.memoirChapters}:{}) }
}

// 6.2 history outlook input, same real-records-only contract. The
// history page lists the raw log, so this counts the raw log too
// (no effective() collapsing) and categories mirror history-page.ts
// historyIndices exactly: 任务 section 0, 车库 sections 7/11/16,
// 财务 section 10, 存档 sections 9/14, the rest 其他. Only the
// Tokyo day, category number and award flag leave this function,
// never titles, notes or amounts. Rows whose stamp is not a real
// day stay in totalRaw as undated instead of being guessed.
export function historyData(log: EventRow[]): HistoryInput | undefined {
  if (!log.length) return undefined
  const categoryOf = (section: number): 0 | 1 | 2 | 3 | 4 =>
    section === 0
      ? 0
      : [7, 11, 16].includes(section)
        ? 1
        : section === 10
          ? 2
          : [9, 14].includes(section)
            ? 3
            : 4
  const events: HistoryInput["events"] = []
  for (const e of log) {
    const stamp = Date.parse(e.stamp)
    if (Number.isNaN(stamp)) continue
    const day = tokyo(stamp)
    if (!validDay(day)) continue
    events.push({
      day,
      category: categoryOf(e.task.section),
      award: !!(e.award && e.award > 0),
    })
  }
  return { events, totalRaw: log.length }
}
