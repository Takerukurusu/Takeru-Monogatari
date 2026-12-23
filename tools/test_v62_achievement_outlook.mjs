// 6.2 achievement outlook: pure logic + adapter + page wiring.
// Invented data only; never touches a save.
// Run: node --import ./tools/ts-resolve-hook.mjs --test tools/test_v62_achievement_outlook.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { achievementOutlook } from "../sites-v23/app/achievement-outlook-logic.ts"
import { achievementData } from "../sites-v23/app/module-adapter.ts"
import { blank } from "../sites-v23/app/data.ts"

const base = {
  total: 12,
  byKind: [7, 2, 2, 1],
  byRank: [1, 2, 3, 1, 1, 0],
  series: [
    { done: 3, total: 47 },
    { done: 5, total: 5 },
  ],
  badgesUnlocked: 1,
  badgesTotal: 3,
  settlements: ["2027-01-02", "2027-01-20", "2027-01-25"],
  datedCount: 9,
  earliestYear: 2019,
  latestYear: 2027,
}

test("counts, ranks, series, badges and milestones", () => {
  const v = achievementOutlook(base, "2027-01-29")
  assert.equal(v.total, 12)
  assert.equal(v.ranked, 8)
  assert.equal(v.rankedPercent, 66.7)
  assert.equal(v.highestRank, 4) // S
  assert.equal(v.nextCollectionMilestone, 20)
  assert.equal(v.toCollectionMilestone, 8)
  assert.equal(v.seriesCount, 2)
  assert.equal(v.seriesComplete, 1)
  assert.equal(v.seriesDone, 8)
  assert.equal(v.seriesTotal, 52)
  assert.equal(v.seriesPercent, 15.4)
  assert.deepEqual(v.closestSeries, { done: 3, total: 47, remaining: 44 })
  assert.equal(v.badgesRemaining, 2)
  assert.equal(v.settledTotal, 3)
  assert.equal(v.settled28, 3) // window is (today-28, today]
  assert.equal(v.daysSinceLastSettlement, 4)
  assert.equal(v.nextSettlementMilestone, 10)
  assert.equal(v.toSettlementMilestone, 7)
  // 7 left at 3 per 28 days -> ceil(7 / (3/28)) = 66 days.
  assert.equal(v.etaDays, 66)
  assert.equal(v.etaDate, "2027-04-05")
})

test("empty hall and no recent settlement: no invented pace", () => {
  const v = achievementOutlook(
    {
      total: 0,
      byKind: [0, 0, 0, 0],
      byRank: [0, 0, 0, 0, 0, 0],
      series: [],
      badgesUnlocked: 0,
      badgesTotal: 3,
      settlements: ["2026-01-01"],
      datedCount: 0,
      earliestYear: null,
      latestYear: null,
    },
    "2027-01-29",
  )
  assert.equal(v.rankedPercent, null)
  assert.equal(v.highestRank, null)
  assert.equal(v.seriesPercent, null)
  assert.equal(v.closestSeries, null)
  assert.equal(v.settled28, 0)
  assert.equal(v.etaDays, null)
  assert.equal(v.etaDate, null)
  assert.equal(v.nextCollectionMilestone, 10)
})

test("inconsistent snapshots refuse to render", () => {
  const t = "2027-01-29"
  assert.equal(achievementOutlook({ ...base, total: 11 }, t), null)
  assert.equal(
    achievementOutlook({ ...base, byRank: [9, 9, 0, 0, 0, 0] }, t),
    null,
  )
  assert.equal(
    achievementOutlook({ ...base, series: [{ done: 6, total: 5 }] }, t),
    null,
  )
  assert.equal(achievementOutlook({ ...base, badgesUnlocked: 4 }, t), null)
  assert.equal(
    achievementOutlook({ ...base, settlements: ["2027-02-01"] }, t),
    null,
  )
  assert.equal(
    achievementOutlook(
      { ...base, settlements: ["2027-01-20", "2027-01-02"] },
      t,
    ),
    null,
  )
  assert.equal(achievementOutlook({ ...base, datedCount: 13 }, t), null)
  assert.equal(achievementOutlook(base, "2027-13-01"), null)
  assert.equal(achievementOutlook(null, t), null)
})

test("adapter mirrors hall rows and emits numbers only", () => {
  const task = (patch) => ({ ...blank, ...patch })
  const all = [
    task({ id: "a1", section: 3, kind: 0, code: "rank-s-x", date: "2020-05-01", title: "secret-title" }),
    task({ id: "a2", section: 3, kind: 2, note: "secret-note 3 / 47", date: "2027-01-01" }),
    task({ id: "a3", section: 3, kind: 1, arch: true, date: "2018-01-01" }),
    task({ id: "a4", section: 4, kind: 0, date: "2017-01-01" }),
    task({ id: "s5", section: 0, status: 2 }),
  ]
  const log = [
    { task: task({ id: "q1", status: 2 }), stamp: "2027-01-20T01:00:00Z", award: 80 },
    // duplicate award for the same quest counts once (restore口径)
    { task: task({ id: "q1", status: 2 }), stamp: "2027-01-21T01:00:00Z", award: 80 },
    { task: task({ id: "q2", status: 2 }), stamp: "2027-01-25T16:00:00Z", award: 10 },
  ]
  assert.equal(achievementData(all, []), undefined)
  const d = achievementData(all, log)
  assert.equal(d.total, 2) // archived and other-section rows excluded
  assert.deepEqual(d.byKind, [1, 0, 1, 0])
  assert.deepEqual(d.byRank, [0, 0, 0, 0, 1, 0])
  assert.deepEqual(d.series, [{ done: 3, total: 47 }])
  assert.equal(d.badgesUnlocked, 1) // s5 completed
  assert.equal(d.badgesTotal, 3)
  // 2027-01-25T16:00Z is already 2027-01-26 in Tokyo.
  assert.deepEqual(d.settlements, ["2027-01-20", "2027-01-26"])
  assert.equal(d.datedCount, 2)
  assert.equal(d.earliestYear, 2020)
  assert.equal(d.latestYear, 2027)
  assert.ok(!JSON.stringify(d).includes("secret"))
})

test("page wiring: achievement page renders outlook with real data only", () => {
  const page = readFileSync(
    new URL("../sites-v23/app/page.tsx", import.meta.url),
    "utf8",
  )
  assert.ok(
    page.includes('import {AchievementOutlook} from "./achievement-outlook"'),
  )
  assert.ok(page.includes("ready?achievementData(all,log,baseline):undefined"))
  assert.ok(
    page.includes(
      "<AchievementOutlook ja={ja} today={today} data={achievementOutlookData}/><AchievementHall",
    ),
  )
})
