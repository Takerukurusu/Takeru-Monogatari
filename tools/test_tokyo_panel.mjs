// Tokyo-panel synthetic tests: Tokyo month boundary, anchored streak, backup
// freshness, maintenance status. Invented data only; never touches a save.
import { test } from "node:test"
import assert from "node:assert/strict"
import { tokyoDate, streakDays, panelView } from "../sites-v23/app/modules-logic.ts"

const base = {
  lastKm: 10000,
  nowKm: 10500,
  dates: [],
  expenses: [],
  lastBackupAt: null,
}

test("tokyoDate rolls over at JST midnight, not UTC midnight", () => {
  // 2026-12-31T14:59Z = 23:59 JST (still December in Tokyo)
  assert.equal(tokyoDate(new Date("2026-12-31T14:59:00Z")), "2026-12-31")
  // 2026-12-31T15:00Z = 2027-01-01 00:00 JST (January in Tokyo, December in UTC)
  assert.equal(tokyoDate(new Date("2026-12-31T15:00:00Z")), "2027-01-01")
  assert.equal(tokyoDate(new Date("2026-12-21T09:36:00Z")), "2026-12-21")
})

test("month expense uses the Tokyo month and ignores bad rows", () => {
  const v = panelView(
    {
      ...base,
      expenses: [
        { date: "2026-12-31", amount: 900 },
        { date: "2027-01-01", amount: 1200 },
        { date: "2027-01-15", amount: Number.NaN },
        { date: "2027-02-31", amount: 500 },
        { date: "2026-11-30", amount: 700 },
      ],
    },
    new Date("2026-12-31T15:30:00Z"), // 2027-01-01 00:30 JST
  )
  assert.equal(v.month, "2027-01")
  assert.equal(v.monthExpense, 1200)
})

test("streak is anchored to today; yesterday counts, older does not", () => {
  const today = "2026-12-21"
  assert.equal(streakDays(["2026-12-19", "2026-12-20", "2026-12-21"], today), 3)
  assert.equal(streakDays(["2026-12-19", "2026-12-20"], today), 2)
  assert.equal(streakDays(["2026-12-18", "2026-12-19"], today), 0)
  assert.equal(
    streakDays(["2026-12-21", "2026-12-21", "2026-12-25", "junk", "2026-02-31"], today),
    1,
  )
  assert.equal(streakDays([], today), 0)
})

test("maintenance status: ok / due-soon / overdue / unknown", () => {
  const now = new Date("2026-12-21T03:00:00Z")
  assert.equal(panelView({ ...base, nowKm: 10500 }, now).maintenance, "ok")
  assert.equal(panelView({ ...base, nowKm: 11400 }, now).maintenance, "due-soon")
  const over = panelView({ ...base, nowKm: 11600 }, now)
  assert.equal(over.maintenance, "overdue")
  assert.equal(over.kmLeft, -100)
  assert.equal(panelView({ ...base, nowKm: Number.NaN }, now).maintenance, "unknown")
})

test("backup freshness: fresh within 7 days, stale after, unknown if absent", () => {
  const now = new Date("2026-12-21T03:00:00Z") // 2026-12-21 JST
  assert.deepEqual(
    (({ backup, backupAgeDays }) => ({ backup, backupAgeDays }))(
      panelView({ ...base, lastBackupAt: "2026-12-21" }, now),
    ),
    { backup: "fresh", backupAgeDays: 0 },
  )
  assert.equal(panelView({ ...base, lastBackupAt: "2026-12-14" }, now).backup, "fresh")
  assert.equal(panelView({ ...base, lastBackupAt: "2026-12-13" }, now).backup, "stale")
  assert.equal(panelView({ ...base, lastBackupAt: null }, now).backup, "unknown")
  assert.equal(panelView({ ...base, lastBackupAt: "2026-12-25" }, now).backup, "unknown")
})
