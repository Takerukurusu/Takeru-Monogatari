// 6.2 monthly finance outlook: pure logic + adapter + page wiring.
// Invented data only; never touches a save.
// Run: node --import ./tools/ts-resolve-hook.mjs --test tools/test_v62_finance_outlook.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { financeOutlook } from "../sites-v23/app/finance-logic.ts"
import { financeData } from "../sites-v23/app/module-adapter.ts"
import { blank } from "../sites-v23/app/data.ts"

const flow = (date, kind, amount) => ({ date, kind, amount })

test("month totals, net, daily pace and month-end projection", () => {
  const v = financeOutlook(
    {
      flows: [
        flow("2026-12-01", 6, 100000),
        flow("2026-12-02", 7, 3000),
        flow("2026-12-10", 7, 7000),
        flow("2026-12-22", 7, 2000), // today counts
        flow("2026-12-23", 7, 99999), // future never counts
        flow("2026-11-30", 7, 5000),
      ],
    },
    "2026-12-22",
  )
  assert.equal(v.month, "2026-12")
  assert.equal(v.dayOfMonth, 22)
  assert.equal(v.daysInMonth, 31)
  assert.equal(v.daysLeft, 9)
  assert.equal(v.income, 100000)
  assert.equal(v.expense, 12000)
  assert.equal(v.net, 88000)
  assert.equal(v.expenseCount, 3)
  assert.equal(v.dailyExpense, Math.round(12000 / 22))
  assert.equal(v.projectedExpense, Math.round((12000 * 31) / 22))
})

test("prev-month same period clamps to prev month length; full prev kept", () => {
  // Jan 31: prev same period is all of December (31 days).
  const jan = financeOutlook(
    {
      flows: [
        flow("2026-12-31", 7, 3100),
        flow("2026-12-01", 6, 5000),
        flow("2027-01-31", 7, 6200),
      ],
    },
    "2027-01-31",
  )
  assert.equal(jan.prevSameExpense, 3100)
  assert.equal(jan.prevFullExpense, 3100)
  assert.equal(jan.prevSameIncome, 5000)
  assert.equal(jan.expenseDelta, 3100)
  assert.equal(jan.daysLeft, 0)
  // Mar 31: prev same period is all of February; leap year Feb has 29.
  const mar = financeOutlook(
    {
      flows: [
        flow("2028-02-29", 7, 2900),
        flow("2028-03-01", 7, 100),
      ],
    },
    "2028-03-31",
  )
  assert.equal(mar.prevSameExpense, 2900)
  assert.equal(mar.prevFullExpense, 2900)
  // Mid-month: prev rows after the same day count only in prev full.
  const mid = financeOutlook(
    {
      flows: [
        flow("2026-11-10", 7, 1000),
        flow("2026-11-20", 7, 2000),
        flow("2026-12-10", 7, 1500),
      ],
    },
    "2026-12-10",
  )
  assert.equal(mid.prevSameExpense, 1000)
  assert.equal(mid.prevFullExpense, 3000)
  assert.equal(mid.expenseDelta, 500)
})

test("projection withheld early in month or without expense; junk ignored", () => {
  const early = financeOutlook(
    { flows: [flow("2026-12-01", 7, 9000)] },
    "2026-12-02",
  )
  assert.equal(early.projectedExpense, null)
  assert.equal(early.expense, 9000)
  const none = financeOutlook(
    { flows: [flow("2026-12-01", 6, 9000)] },
    "2026-12-20",
  )
  assert.equal(none.projectedExpense, null)
  assert.equal(none.dailyExpense, 0)
  const junk = financeOutlook(
    {
      flows: [
        flow("junk", 7, 100),
        flow("2026-12-05", 3, 100), // balance kind never enters
        flow("2026-12-05", 7, -100),
        flow("2026-12-05", 7, NaN),
        flow("2026-02-31", 7, 100),
      ],
    },
    "2026-12-20",
  )
  assert.equal(junk.expense, 0)
  assert.equal(junk.expenseCount, 0)
  assert.equal(financeOutlook(null, "2026-12-20"), null)
  assert.equal(financeOutlook({ flows: [] }, "2026-02-31"), null)
})

test("adapter: cashflow rules, balances excluded, empty log hides panel", () => {
  const task = (patch) => ({ ...blank, ...patch })
  const log = [{ task: task({ id: "x1" }), stamp: "2026-12-22T01:00:00Z" }]
  const all = [
    task({ id: "f1", section: 10, kind: 6, date: "2026-12-01", cost: 50000, title: "虚构收入" }),
    task({ id: "f2", section: 10, kind: 7, date: "2026-12-03", cost: 4000 }),
    task({ id: "f3", section: 10, kind: 0, date: "2026-12-03", cost: 999999 }), // balance
    task({ id: "f4", section: 10, kind: 7, date: "2026-12-04", cost: 1000, arch: true }),
    task({ id: "linked-g1", section: 10, kind: 7, date: "2026-12-05", cost: 2000, arch: true }),
    task({ id: "linked-g2", section: 10, kind: 7, date: "2026-12-06", cost: 3000, arch: true, code: "detached" }),
    task({ id: "f5", section: 7, kind: 2, date: "2026-12-07", cost: 5000 }), // garage row, not flow
    task({ id: "f6", section: 10, kind: 7, date: "2026-13-01", cost: 1000 }),
    task({ id: "f7", section: 10, kind: 7, date: "2026-12-08", cost: 0 }),
  ]
  const d = financeData(all, log)
  assert.deepEqual(d.flows, [
    { date: "2026-12-01", kind: 6, amount: 50000 },
    { date: "2026-12-03", kind: 7, amount: 4000 },
    { date: "2026-12-05", kind: 7, amount: 2000 },
  ])
  assert.equal(financeData(all, []), undefined)
})

test("page wiring: real-data only, on assets page, amounts collapsed", () => {
  const page = readFileSync(new URL("../sites-v23/app/page.tsx", import.meta.url), "utf8")
  assert.ok(page.includes('import {FinanceOutlook} from "./finance-outlook"'))
  assert.ok(page.includes("ready?financeData(all,log):undefined"))
  assert.ok(page.includes("<FinanceOutlook ja={ja} today={today} data={finance} reveal={reveal} budget={monthBudget?.cost}"))
  const comp = readFileSync(new URL("../sites-v23/app/finance-outlook.tsx", import.meta.url), "utf8")
  assert.ok(comp.includes("if (!data) return null"))
  assert.ok(comp.includes("useState(false)"))
  assert.ok(comp.includes("aria-expanded"))
})
