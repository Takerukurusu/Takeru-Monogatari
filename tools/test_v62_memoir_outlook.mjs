// 6.2 memoir outlook: pure logic + adapter + page wiring.
// Invented data only; never touches a save.
// Run: node --import ./tools/ts-resolve-hook.mjs --test tools/test_v62_memoir_outlook.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { memoirOutlook } from "../sites-v23/app/memoir-logic.ts"
import { memoirData } from "../sites-v23/app/module-adapter.ts"
import { blank } from "../sites-v23/app/data.ts"

const ev = (day, written = false, photo = false) => ({ day, written, photo })
const base = {
  events: [
    ev("2025-03-01", true, true),
    ev("2026-07-01"), // 初到成田 chapter
    ev("2026-11-05", true),
    ev("2026-11-20", true, true),
    ev("2027-01-25"),
  ],
}

test("counts, chapters, months, span and milestone", () => {
  const v = memoirOutlook(base, "2027-01-29")
  assert.equal(v.total, 5)
  assert.equal(v.written, 3)
  assert.equal(v.fromQuests, 2)
  assert.equal(v.photos, 2)
  assert.deepEqual(v.chapters, [1, 1, 2, 1])
  assert.equal(v.monthsCovered, 4)
  assert.equal(v.busiestMonth, "2026-11")
  assert.equal(v.busiestMonthCount, 2)
  assert.equal(v.earliest, "2025-03-01")
  assert.equal(v.latest, "2027-01-25")
  assert.equal(v.spanDays, 695)
  assert.equal(v.recent28, 1) // window is (today-28, today]
  assert.equal(v.futureDated, 0)
  assert.equal(v.daysSinceLatest, 4)
  assert.equal(v.nextMilestone, 10)
  assert.equal(v.toMilestone, 5)
  assert.ok(v.longestGapDays > 400)
})

test("empty timeline and future-dated entries: no invented figures", () => {
  const empty = memoirOutlook({ events: [] }, "2027-01-29")
  assert.equal(empty.total, 0)
  assert.equal(empty.earliest, null)
  assert.equal(empty.busiestMonth, null)
  assert.equal(empty.daysSinceLatest, null)
  assert.equal(empty.longestGapDays, null)
  assert.equal(empty.nextMilestone, 10)
  const future = memoirOutlook(
    { events: [ev("2027-01-20", true), ev("2027-06-01", true)] },
    "2027-01-29",
  )
  assert.equal(future.futureDated, 1)
  assert.equal(future.recent28, 1) // future entry is not recent
  assert.equal(future.daysSinceLatest, 9) // never negative
  assert.equal(future.latest, "2027-06-01")
})

test("inconsistent snapshots refuse to render", () => {
  const t = "2027-01-29"
  assert.equal(memoirOutlook({ events: [ev("2027-13-01")] }, t), null)
  assert.equal(memoirOutlook({ events: [ev("2027-01-01", false, true)] }, t), null)
  assert.equal(
    memoirOutlook({ events: [{ day: "2027-01-01", written: "yes", photo: false }] }, t),
    null,
  )
  assert.equal(memoirOutlook(base, "2027-02-30"), null)
  assert.equal(memoirOutlook(null, t), null)
})

test("adapter mirrors the Memoir timeline and emits days/flags only", () => {
  const task = (patch) => ({ ...blank, ...patch })
  const all = [
    task({ id: "m1", section: 15, date: "2026-11-05", title: "secret-title", next: "media-1" }),
    task({ id: "m2", section: 15, date: "2026-12-01", arch: true }),
    task({ id: "m3", section: 15, date: "not-a-day" }),
    task({ id: "q1", section: 0, status: 2, kind: 3, date: "2026-01-01", title: "secret-quest" }),
    task({ id: "q2", section: 0, status: 1, kind: 3, date: "2026-02-01" }),
    task({ id: "q3", section: 0, status: 2, kind: 1, date: "2026-03-01" }), // recurring kind
  ]
  const log = [
    { task: task({ id: "q1", status: 2, kind: 3 }), stamp: "2027-01-20T01:00:00Z" },
    { task: task({ id: "x1", status: 0 }), stamp: "2027-01-21T01:00:00Z" },
  ]
  assert.equal(memoirData(all, []), undefined)
  const d = memoirData(all, log)
  // m1 written+photo; q1 dated by first completion (Tokyo day), not
  // its recorded date; archived/invalid/open/recurring rows excluded;
  // both built-in marks added since no matching entry exists.
  assert.deepEqual(
    [...d.events].sort((a, b) => a.day.localeCompare(b.day)),
    [
      { day: "2026-09-02", written: false, photo: false },
      { day: "2026-11-05", written: true, photo: true },
      { day: "2026-12-19", written: false, photo: false },
      { day: "2027-01-20", written: false, photo: false },
    ],
  )
  assert.ok(!JSON.stringify(d).includes("secret"))
  assert.ok(!JSON.stringify(d).includes("media-1"))
  // A matching hand-written entry suppresses its built-in mark.
  const withMark = memoirData(
    [...all, task({ id: "m9", section: 15, date: "2026-09-02", title: "购入 V125S" })],
    log,
  )
  assert.equal(withMark.events.filter((e) => e.day === "2026-09-02").length, 1)
  assert.equal(
    withMark.events.find((e) => e.day === "2026-09-02").written,
    true,
  )
})

test("page wiring: memoir page renders outlook with real data only", () => {
  const page = readFileSync(
    new URL("../sites-v23/app/page.tsx", import.meta.url),
    "utf8",
  )
  assert.ok(page.includes('import {MemoirOutlook} from "./memoir-outlook"'))
  assert.ok(page.includes("ready?memoirData(all,log):undefined"))
  assert.ok(
    page.includes(
      "<MemoirOutlook ja={ja} today={today} data={memoirOutlookData}/><Memoir {...props}/>",
    ),
  )
})
