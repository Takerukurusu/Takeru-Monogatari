// 6.2 weekly review: pure logic + adapter + page wiring.
// Invented data only; never touches a save.
// Run: node --import ./tools/ts-resolve-hook.mjs --test tools/test_v62_weekly_review.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { weeklyReview } from "../sites-v23/app/weekly-logic.ts"
import { weeklyData, completionDays } from "../sites-v23/app/module-adapter.ts"
import { blank, seed } from "../sites-v23/app/data.ts"

const task = (patch) => ({ ...blank, ...patch })
const ev = (t, stamp, award) => ({ task: t, stamp, ...(award ? { award } : {}) })

test("week is Monday-Sunday containing Tokyo today", () => {
  const v = weeklyReview({ completions: [], exp: [], expenses: [] }, "2026-12-22")
  assert.equal(v.start, "2026-12-21")
  assert.equal(v.end, "2026-12-27")
  assert.equal(v.days.length, 7)
  const sun = weeklyReview({ completions: [], exp: [], expenses: [] }, "2026-12-20")
  assert.equal(sun.start, "2026-12-14")
  assert.equal(sun.end, "2026-12-20")
  const ny = weeklyReview({ completions: [], exp: [], expenses: [] }, "2027-01-01")
  assert.equal(ny.start, "2026-12-28")
  assert.equal(ny.end, "2027-01-03")
})

test("completions count per day; future, past-week and invalid excluded", () => {
  const v = weeklyReview(
    {
      completions: [
        { day: "2026-12-21" },
        { day: "2026-12-21" },
        { day: "2026-12-22" },
        { day: "2026-12-25" }, // future plan, not a result
        { day: "2026-12-20" }, // last week
        { day: "2026-02-31" }, // impossible date
        { day: "junk" },
      ],
      exp: [],
      expenses: [],
    },
    "2026-12-22",
  )
  assert.equal(v.completions, 3)
  assert.equal(v.activeDays, 2)
  assert.deepEqual(v.days.map((d) => d.count), [2, 1, 0, 0, 0, 0, 0])
})

test("exp sums positive awards in week only", () => {
  const v = weeklyReview(
    {
      completions: [],
      exp: [
        { day: "2026-12-21", amount: 80 },
        { day: "2026-12-22", amount: 30 },
        { day: "2026-12-22", amount: -50 },
        { day: "2026-12-14", amount: 200 },
        { day: "2026-12-23", amount: 200 },
      ],
      expenses: [],
    },
    "2026-12-22",
  )
  assert.equal(v.exp, 110)
})

test("expense delta compares same elapsed span last week", () => {
  const v = weeklyReview(
    {
      completions: [],
      exp: [],
      expenses: [
        { date: "2026-12-21", amount: 1000 },
        { date: "2026-12-22", amount: 500 },
        { date: "2026-12-14", amount: 700 }, // last Mon: in span
        { date: "2026-12-15", amount: 300 }, // last Tue: in span
        { date: "2026-12-18", amount: 9999 }, // last Fri: beyond span
        { date: "2026-12-24", amount: 8888 }, // future
      ],
    },
    "2026-12-22",
  )
  assert.equal(v.expense, 1500)
  assert.equal(v.lastExpense, 1000)
  assert.equal(v.expenseDelta, 500)
})

test("invalid today yields null; empty input yields zeros", () => {
  assert.equal(weeklyReview({ completions: [], exp: [], expenses: [] }, "2026-13-01"), null)
  assert.equal(weeklyReview(null, "2026-12-22").completions, 0)
})

test("adapter: transitions, recurring periods, first-award-only EXP", () => {
  const q = task({ id: "w1", title: "虚构任务" })
  const log = [
    ev(task({ ...q, status: 1 }), "2026-12-21T01:00:00Z"),
    ev(task({ ...q, status: 2 }), "2026-12-21T02:00:00Z", 80),
    ev(task({ ...q, status: 2, note: "编辑" }), "2026-12-21T03:00:00Z", 80),
    ev(task({ id: "w2", title: "虚构周常", kind: 2, status: 2, period: "2026-12-21" }), "2026-12-22T01:00:00Z", 30),
    ev(task({ id: "w2", title: "虚构周常", kind: 2, status: 2, period: "2026-12-28" }), "2026-12-22T02:00:00Z", 30),
    ev(task({ id: "x1", section: 10, kind: 7, status: 2 }), "2026-12-22T03:00:00Z", 500),
  ]
  const all = [
    task({ id: "e1", section: 10, kind: 7, date: "2026-12-22", cost: 1200 }),
    task({ id: "e2", section: 10, kind: 6, date: "2026-12-22", cost: 5000 }),
    task({ id: "e3", section: 10, kind: 7, date: "2026-12-22", cost: 900, arch: true }),
  ]
  const d = weeklyData(all, log)
  assert.deepEqual(d.completions, [{ day: "2026-12-21" }, { day: "2026-12-21" }, { day: "2026-12-28" }])
  // w1 second award and w2 second award ignored (first award per quest);
  // section-10 award row still counts as an award event like restore().
  assert.deepEqual(d.exp, [
    { day: "2026-12-21", amount: 80 },
    { day: "2026-12-22", amount: 30 },
    { day: "2026-12-22", amount: 500 },
  ])
  assert.deepEqual(d.expenses, [{ date: "2026-12-22", amount: 1200 }])
  assert.deepEqual(completionDays(log), ["2026-12-21", "2026-12-28"])
})

test("adapter: seed-completed quests are pre-paid; empty log hides panel", () => {
  const done = seed.find((t) => !t.section && t.status === 2)
  const d = weeklyData([], [ev(task({ ...done }), "2026-12-22T01:00:00Z", 80)])
  assert.deepEqual(d.exp, [])
  assert.equal(weeklyData([], []), undefined)
})

test("page wiring: real-data only, next to module panel, current release version", () => {
  const page = readFileSync(new URL("../sites-v23/app/page.tsx", import.meta.url), "utf8")
  assert.ok(page.includes('import {WeeklyReview} from "./weekly-review"'))
  assert.ok(page.includes("ready?weeklyData(all,log,baseline):undefined"))
  assert.ok(page.includes("<ModulePanel ja={ja} data={panelData} reveal={reveal} onReveal={Z}/><WeeklyReview ja={ja} today={today} data={weekly} reveal={reveal}/>"))
  assert.ok(page.includes("<span>6.5</span>"))
  assert.ok(!page.includes("6.0"))
  const layout = readFileSync(new URL("../sites-v23/app/layout.tsx", import.meta.url), "utf8")
  assert.ok(layout.includes("猛物語 6.5"))
  assert.ok(!layout.includes("6.0"))
  const comp = readFileSync(new URL("../sites-v23/app/weekly-review.tsx", import.meta.url), "utf8")
  assert.ok(comp.includes("if (!data) return null"))
})
