// Panel streak-at-risk tests: a streak anchored to yesterday still
// shows its day count, but today has no completion yet, so it breaks
// at Tokyo midnight. The panel now says so, and from 18:00 JST the
// collapsed badge counts it (morning would nag every day).
// Invented data only; never touches a save.
// Run: node --import ./tools/ts-resolve-hook.mjs --test tools/test_panel_streak.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { panelView } from "../sites-v23/app/modules-logic.ts"

const base = {
  lastKm: 10000,
  nowKm: 10500, // maintenance ok
  dates: [],
  expenses: [],
  lastBackupAt: "2026-12-21", // fresh, never badges
}
const noon = new Date("2026-12-21T03:00:00Z") // 12:00 JST
const evening = new Date("2026-12-21T09:00:00Z") // 18:00 JST
const view = (dates, now = noon, extra = {}) =>
  panelView({ ...base, dates, ...extra }, now)

test("today completed: streak safe, never badges", () => {
  const dates = ["2026-12-19", "2026-12-20", "2026-12-21"]
  const v = view(dates, evening)
  assert.equal(v.streakDays, 3)
  assert.equal(v.streakAtRisk, false)
  assert.equal(v.alerts.total, 0)
})

test("anchored to yesterday: at risk, badges only from 18:00 JST", () => {
  const dates = ["2026-12-19", "2026-12-20"]
  const midday = view(dates, noon)
  assert.equal(midday.streakDays, 2)
  assert.equal(midday.streakAtRisk, true)
  assert.equal(midday.alerts.total, 0) // no morning nag
  assert.equal(view(dates, new Date("2026-12-21T08:59:00Z")).alerts.total, 0) // 17:59 JST
  assert.equal(view(dates, evening).alerts.total, 1) // 18:00 JST
  assert.equal(view(dates, new Date("2026-12-21T14:30:00Z")).alerts.total, 1) // 23:30 JST
})

test("no streak to lose: not at risk, no evening badge", () => {
  for (const dates of [[], ["2026-12-18", "2026-12-19"]]) {
    const v = view(dates, evening)
    assert.equal(v.streakDays, 0)
    assert.equal(v.streakAtRisk, false)
    assert.equal(v.alerts.total, 0)
  }
})

test("future or invalid dates never fake a completion today", () => {
  const v = view(["2026-12-20", "2026-12-25", "junk", "2026-02-31"], evening)
  assert.equal(v.streakDays, 1)
  assert.equal(v.streakAtRisk, true)
  assert.equal(v.alerts.total, 1)
  // A duplicated today still counts as done.
  assert.equal(view(["2026-12-20", "2026-12-21", "2026-12-21"], evening).streakAtRisk, false)
})

test("evening streak alert adds to, not replaces, other alerts", () => {
  const v = view(["2026-12-20"], evening, {
    reminders: [{ title: "逾期任务", date: "2026-12-20" }],
  })
  assert.equal(v.alerts.overdue, 1)
  assert.equal(v.alerts.total, 2)
})

test("panel renders at-risk / done wording bilingually", () => {
  const src = readFileSync(new URL("../sites-v23/app/modules.tsx", import.meta.url), "utf8")
  assert.match(src, /v\.streakAtRisk/)
  assert.match(src, /（今天还没续上）/)
  assert.match(src, /（今日はまだ）/)
  assert.match(src, /（今天已续上）/)
  assert.match(src, /（今日達成済み）/)
  // Wording only when a streak exists; zero streak stays plain.
  assert.match(src, /v\.streakDays > 0 &&/)
})
