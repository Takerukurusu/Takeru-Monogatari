// 6.2 history outlook: pure logic + adapter + page wiring.
// Invented data only; never touches a save.
// Run: node --import ./tools/ts-resolve-hook.mjs --test tools/test_v62_history_outlook.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { historyOutlook } from "../sites-v23/app/history-outlook-logic.ts"
import { historyData } from "../sites-v23/app/module-adapter.ts"
import { blank } from "../sites-v23/app/data.ts"

const ev = (day, category = 0, award = false) => ({ day, category, award })
const base = {
  totalRaw: 8,
  events: [
    ev("2026-12-01", 0, true),
    ev("2026-12-01", 1),
    ev("2026-12-01", 2),
    ev("2026-12-20", 0, true),
    ev("2026-12-21", 3),
    ev("2026-12-22", 4),
    ev("2027-01-05", 0), // future-dated
  ],
}

test("counts, categories, busiest, streak and milestone", () => {
  const v = historyOutlook(base, "2026-12-22")
  assert.equal(v.total, 8)
  assert.equal(v.dated, 7)
  assert.equal(v.undated, 1)
  assert.deepEqual(v.byCategory, [3, 1, 1, 1, 1])
  assert.equal(v.awards, 2)
  assert.equal(v.activeDays, 5)
  assert.equal(v.busiestDay, "2026-12-01")
  assert.equal(v.busiestDayCount, 3)
  assert.equal(v.monthsCovered, 2)
  assert.equal(v.busiestMonth, "2026-12")
  assert.equal(v.busiestMonthCount, 6)
  assert.equal(v.earliest, "2026-12-01")
  assert.equal(v.latest, "2027-01-05")
  assert.equal(v.spanDays, 35)
  assert.equal(v.recent7, 3) // window is (today-7, today]
  assert.equal(v.recent28, 6)
  assert.equal(v.futureDated, 1) // never recent
  assert.equal(v.daysSinceLatest, 0) // never negative
  assert.equal(v.streakDays, 3) // 12-20, 12-21, 12-22
  assert.equal(v.longestGapDays, 19)
  assert.equal(v.nextMilestone, 100)
  assert.equal(v.toMilestone, 92)
})

test("streak anchors on yesterday; empty log invents nothing", () => {
  const v = historyOutlook(
    { totalRaw: 2, events: [ev("2026-12-20"), ev("2026-12-21")] },
    "2026-12-22",
  )
  assert.equal(v.streakDays, 2)
  assert.equal(v.daysSinceLatest, 1)
  const stale = historyOutlook(
    { totalRaw: 1, events: [ev("2026-12-01")] },
    "2026-12-22",
  )
  assert.equal(stale.streakDays, 0)
  const empty = historyOutlook({ totalRaw: 0, events: [] }, "2026-12-22")
  assert.equal(empty.total, 0)
  assert.equal(empty.busiestDay, null)
  assert.equal(empty.earliest, null)
  assert.equal(empty.daysSinceLatest, null)
  assert.equal(empty.longestGapDays, null)
})

test("inconsistent snapshots refuse to render", () => {
  assert.equal(historyOutlook(null, "2026-12-22"), null)
  assert.equal(historyOutlook(base, "2026-13-01"), null)
  assert.equal(
    historyOutlook({ totalRaw: 1, events: [ev("2026-12-01"), ev("2026-12-02")] }, "2026-12-22"),
    null,
  )
  assert.equal(
    historyOutlook({ totalRaw: 1, events: [ev("2026-02-30")] }, "2026-12-22"),
    null,
  )
  assert.equal(
    historyOutlook({ totalRaw: 1, events: [ev("2026-12-01", 5)] }, "2026-12-22"),
    null,
  )
  assert.equal(
    historyOutlook({ totalRaw: 1, events: [{ day: "2026-12-01", category: 0, award: 1 }] }, "2026-12-22"),
    null,
  )
})

test("adapter mirrors history-page categories and keeps undated rows", () => {
  assert.equal(historyData([]), undefined)
  const row = (section, stamp, award) => ({
    task: { ...blank, id: "x" + section, section },
    stamp,
    award,
  })
  const log = [
    row(0, "2026-12-21T15:30:00.000Z", 10), // Tokyo 2026-12-22
    row(7, "2026-12-21T01:00:00.000Z"),
    row(11, "2026-12-21T02:00:00.000Z"),
    row(16, "2026-12-21T03:00:00.000Z"),
    row(10, "2026-12-21T04:00:00.000Z", 0),
    row(9, "2026-12-21T05:00:00.000Z"),
    row(14, "2026-12-21T06:00:00.000Z"),
    row(5, "2026-12-21T07:00:00.000Z"),
    row(0, "not-a-stamp"),
  ]
  const input = historyData(log)
  assert.equal(input.totalRaw, 9)
  assert.equal(input.events.length, 8)
  assert.equal(input.events[0].day, "2026-12-22")
  assert.equal(input.events[0].award, true)
  assert.equal(input.events[4].award, false) // zero award is not a settlement
  const v = historyOutlook(input, "2026-12-22")
  assert.deepEqual(v.byCategory, [1, 3, 1, 2, 1])
  assert.equal(v.undated, 1)
  // Only days, categories and flags leave the adapter.
  for (const e of input.events)
    assert.deepEqual(Object.keys(e).sort(), ["award", "category", "day"])
})

test("page wiring: history page top, ready-gated, rendered once", () => {
  const page = readFileSync("sites-v23/app/page.tsx", "utf8")
  assert.ok(page.includes('import {HistoryOutlook} from "./history-outlook"'))
  assert.ok(page.includes("ready?historyData(log)"))
  assert.equal(page.split("<HistoryOutlook ").length - 1, 1)
  assert.ok(
    page.includes(
      "view===8?<><HistoryOutlook ja={ja} today={today} data={historyOutlookData}/>{history()}</>",
    ),
  )
})
