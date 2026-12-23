// 6.2 level outlook: pure logic + adapter + page wiring.
// Invented data only; never touches a save.
// Run: node --import ./tools/ts-resolve-hook.mjs --test tools/test_v62_level_outlook.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { levelOutlook } from "../sites-v23/app/level-logic.ts"
import { levelData } from "../sites-v23/app/module-adapter.ts"
import { blank, seed, PUBLIC_FIXTURE_XP } from "../sites-v23/app/data.ts"

const task = (patch) => ({ ...blank, ...patch })
const ev = (t, stamp, award) => ({ task: t, stamp, ...(award ? { award } : {}) })
const base = { lv: 2, exp: 150, progress: 50, awards: [], potential: 0, potentialCount: 0 }

test("remainder follows restore() identity: need lv*100, progress earned", () => {
  const v = levelOutlook(base, "2026-12-22")
  assert.equal(v.need, 200)
  assert.equal(v.remaining, 150)
  assert.equal(v.pct, 25)
  assert.equal(v.nextLv, 3)
  // A higher-level synthetic example, unrelated to any player history.
  const s = levelOutlook({ ...base, lv: 8, exp: 3150, progress: 350 }, "2035-12-22")
  assert.equal(s.remaining, 450)
  assert.equal(s.pct, 43)
})

test("inconsistent exp/lv/progress refuses to render", () => {
  assert.equal(levelOutlook({ ...base, exp: 151 }, "2026-12-22"), null)
  assert.equal(levelOutlook({ ...base, progress: 200, exp: 300 }, "2026-12-22"), null)
  assert.equal(levelOutlook({ ...base, lv: 0 }, "2026-12-22"), null)
  assert.equal(levelOutlook(base, "2026-02-31"), null)
  assert.equal(levelOutlook(null, "2026-12-22"), null)
})

test("recent windows are 7/28 Tokyo days including today, boundaries exact", () => {
  const v = levelOutlook(
    {
      ...base,
      awards: [
        { day: "2026-12-22", amount: 10 }, // today: both
        { day: "2026-12-16", amount: 20 }, // t-6: both
        { day: "2026-12-15", amount: 40 }, // t-7: 28 only
        { day: "2026-11-25", amount: 80 }, // t-27: 28 only
        { day: "2026-11-24", amount: 160 }, // t-28: neither
        { day: "2026-12-23", amount: 320 }, // future: never
        { day: "2026-12-22", amount: -5 },
        { day: "junk", amount: 640 },
      ],
    },
    "2026-12-22",
  )
  assert.equal(v.recent7, 30)
  assert.equal(v.recent28, 150)
})

test("ETA is pace over 28 days; none without recent awards or when too slow", () => {
  const fast = levelOutlook(
    { ...base, awards: [{ day: "2026-12-22", amount: 280 }] },
    "2026-12-22",
  )
  assert.equal(fast.etaDays, 15) // 150 remaining at 10/day
  assert.equal(fast.etaDate, "2027-01-06")
  const none = levelOutlook(base, "2026-12-22")
  assert.equal(none.etaDays, null)
  assert.equal(none.etaDate, null)
  const slow = levelOutlook(
    { ...base, awards: [{ day: "2026-12-22", amount: 1 }] },
    "2026-12-22",
  )
  assert.ok(slow.etaDays > 730)
  assert.equal(slow.etaDate, null)
})

test("potential covers flag compares preset total with remainder", () => {
  assert.equal(levelOutlook({ ...base, potential: 150, potentialCount: 2 }, "2026-12-22").potentialCovers, true)
  assert.equal(levelOutlook({ ...base, potential: 149, potentialCount: 2 }, "2026-12-22").potentialCovers, false)
  const junk = levelOutlook({ ...base, potential: -10, potentialCount: 1.5 }, "2026-12-22")
  assert.equal(junk.potential, 0)
  assert.equal(junk.potentialCount, 0)
})

test("adapter: level state from restore(), first awards only, potential rules", () => {
  const log = [
    ev(task({ id: "a1", title: "虚构任务", status: 2, xp: 80 }), "2026-12-21T01:00:00Z", 80),
    ev(task({ id: "a1", title: "虚构任务", status: 2, xp: 80, note: "编辑" }), "2026-12-22T01:00:00Z", 80),
  ]
  const all = [
    task({ id: "a1", status: 2, xp: 80 }), // already paid
    task({ id: "p1", status: 1, xp: 80 }), // counts
    task({ id: "p2", status: 0, xp: 30, kind: 2 }), // recurring: pays 0
    task({ id: "p3", status: 1, xp: 200, arch: true }),
    task({ id: "p4", status: 3, xp: 200, kind: 7 }), // cancelled
    task({ id: "p5", status: 1, xp: 200, section: 3 }),
    task({ id: "p6", status: 1, xp: 0 }),
  ]
  const d = levelData(all, log)
  assert.equal(d.exp, PUBLIC_FIXTURE_XP + 80)
  assert.equal(d.lv, 2)
  assert.equal(d.progress, 130)
  assert.deepEqual(d.awards, [{ day: "2026-12-21", amount: 80 }])
  assert.equal(d.potential, 80)
  assert.equal(d.potentialCount, 1)
})

test("adapter: seed-completed pre-paid; empty log hides panel", () => {
  const done = seed.find((t) => !t.section && t.status === 2)
  const d = levelData([], [ev(task({ ...done }), "2026-12-22T01:00:00Z", 80)])
  assert.deepEqual(d.awards, [])
  assert.equal(d.exp, PUBLIC_FIXTURE_XP)
  assert.equal(levelData([], []), undefined)
})

test("page wiring: real-data only, on character page", () => {
  const page = readFileSync(new URL("../sites-v23/app/page.tsx", import.meta.url), "utf8")
  assert.ok(page.includes('import {LevelOutlook} from "./level-outlook"'))
  assert.ok(page.includes("ready?levelData(all,log,baseline):undefined"))
  assert.ok(page.includes("<LevelOutlook ja={ja} today={today} data={level}/>"))
  const comp = readFileSync(new URL("../sites-v23/app/level-outlook.tsx", import.meta.url), "utf8")
  assert.ok(comp.includes("if (!data) return null"))
  assert.ok(comp.includes('role="progressbar"'))
})
