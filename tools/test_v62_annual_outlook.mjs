// 6.2 annual outlook: pure logic + adapter + page wiring.
// Invented data only; never touches a save.
// Run: node --import ./tools/ts-resolve-hook.mjs --test tools/test_v62_annual_outlook.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { annualOutlook } from "../sites-v23/app/annual-logic.ts"
import { annualData } from "../sites-v23/app/module-adapter.ts"
import { annualCompletions, blank } from "../sites-v23/app/data.ts"

const c = (day, cat = 0) => ({ day, cat })

test("monthly distribution, best month, streak, top category", () => {
  const v = annualOutlook(
    {
      completions: [
        c("2026-01-01", 2),
        c("2026-01-02", 2),
        c("2026-01-03", 5),
        c("2026-03-10", 2),
        c("2026-03-10", 5),
        c("2025-06-01", 1),
      ],
    },
    2026,
    "2026-12-22",
  )
  assert.equal(v.total, 5)
  assert.deepEqual(v.monthly, [3, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0])
  assert.equal(v.bestMonth, 1)
  assert.equal(v.bestMonthCount, 3)
  assert.equal(v.activeDays, 4)
  assert.equal(v.longestStreak, 3)
  assert.equal(v.topCat, 2)
  assert.equal(v.topCatCount, 3)
})

test("current year: same-period comparison and pace projection", () => {
  const completions = []
  for (let i = 1; i <= 10; i++)
    completions.push(c(`2026-01-${String(i).padStart(2, "0")}`))
  completions.push(c("2025-01-05"), c("2025-12-31"))
  const v = annualOutlook({ completions }, 2026, "2026-01-31")
  assert.equal(v.elapsedDays, 31)
  assert.equal(v.remainingDays, 334)
  assert.equal(v.projectedTotal, Math.round((10 / 31) * 365))
  // 2025-12-31 is after the same-period cutoff, so only 1 counts.
  assert.equal(v.prevTotal, 1)
  assert.equal(v.prevSamePeriod, true)
})

test("no projection before 30 days, past year compares full years", () => {
  const early = annualOutlook({ completions: [c("2026-01-02")] }, 2026, "2026-01-10")
  assert.equal(early.projectedTotal, null)
  assert.equal(early.remainingDays, 355)
  const past = annualOutlook(
    { completions: [c("2025-05-01"), c("2024-12-31"), c("2024-01-01")] },
    2025,
    "2026-12-22",
  )
  assert.equal(past.prevTotal, 2)
  assert.equal(past.prevSamePeriod, false)
  assert.equal(past.elapsedDays, null)
  assert.equal(past.projectedTotal, null)
})

test("future year and invalid input refuse or stay empty", () => {
  const future = annualOutlook({ completions: [c("2027-01-01")] }, 2027, "2026-12-22")
  assert.equal(future.prevTotal, null)
  assert.equal(future.projectedTotal, null)
  assert.equal(annualOutlook({ completions: [] }, 2026, "not-a-day"), null)
  assert.equal(annualOutlook({ completions: [] }, 1999, "2026-12-22"), null)
  const empty = annualOutlook(
    { completions: [c("2026-13-01"), c("bad"), { day: "2026-02-01", cat: 99 }] },
    2026,
    "2026-12-22",
  )
  assert.equal(empty.total, 1) // invalid days dropped, bad cat still counts
  assert.equal(empty.topCat, null)
})

test("leap day same-period cutoff clamps to Feb 28", () => {
  const v = annualOutlook(
    { completions: [c("2024-02-29"), c("2023-02-28"), c("2023-03-01")] },
    2024,
    "2024-02-29",
  )
  assert.equal(v.prevTotal, 1)
  assert.equal(v.elapsedDays, 60)
  assert.equal(v.remainingDays, 306)
})

test("adapter agrees with annualCompletions and hides titles", () => {
  const task = (patch) => ({ ...blank, ...patch })
  const ev = (t, stamp) => ({ task: t, stamp })
  assert.equal(annualData([]), undefined)
  const log = [
    ev(task({ id: "a1", status: 2, cat: 3, title: "secret-a" }), "2027-02-01T01:00:00Z"),
    ev(task({ id: "a1", status: 2, cat: 3, note: "edited" }), "2027-02-05T01:00:00Z"),
    ev(task({ id: "a2", status: 2, cat: 3 }), "2027-03-01T01:00:00Z"),
    ev(task({ id: "a3", status: 2, section: 10, kind: 7 }), "2027-03-02T01:00:00Z"),
  ]
  const d = annualData(log)
  const inYear = d.completions.filter((x) => x.day.startsWith("2027"))
  assert.equal(inYear.length, annualCompletions(log, "2027").length)
  assert.deepEqual(inYear, [
    { day: "2027-02-01", cat: 3 },
    { day: "2027-03-01", cat: 3 },
  ])
  assert.ok(!JSON.stringify(d).includes("secret"))
})

test("page wiring: annual page renders outlook with real data only", () => {
  const page = readFileSync(
    new URL("../sites-v23/app/page.tsx", import.meta.url),
    "utf8",
  )
  assert.ok(page.includes('import {AnnualOutlook} from "./annual-outlook"'))
  assert.ok(page.includes("ready?annualData(log,baseline):undefined"))
  assert.ok(page.includes("<AnnualOutlook ja={ja} today={today} year={year} labels={labels} data={annualOutlookData}/>"))
})
