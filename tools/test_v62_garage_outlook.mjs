// 6.2 garage outlook: pure logic + adapter + page wiring.
// Invented data only; never touches a save.
// Run: node --import ./tools/ts-resolve-hook.mjs --test tools/test_v62_garage_outlook.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { garageOutlook } from "../sites-v23/app/garage-logic.ts"
import { garageData } from "../sites-v23/app/module-adapter.ts"
import { blank } from "../sites-v23/app/data.ts"

const entry = (date, kind, km, cost = 0, litres = 0, full = false) => ({
  date,
  kind,
  km,
  cost,
  litres,
  full,
})
const base = (entries, extra = {}) => ({
  km: 15000,
  oilKm: 14500,
  oilDueKm: 16000,
  entries,
  maintAlerts: 0,
  maintNearestLeftKm: null,
  maintNearestDueDays: null,
  ...extra,
})

test("oil remain, recent pace and ETA from odometer readings", () => {
  const v = garageOutlook(
    base([
      entry("2026-12-08", 0, 14720),
      entry("2026-12-15", 2, 14860, 900, 5, true),
      entry("2026-12-22", 0, 15000),
    ]),
    "2026-12-22",
  )
  assert.equal(v.oilRemainKm, 1000)
  assert.equal(v.recentKm, 280) // 15000 - 14720 over 14 days
  assert.equal(v.recentDays, 14)
  assert.equal(v.kmPerDay, 20)
  assert.equal(v.oilEtaDays, 50) // 1000 / 20
})

test("no ETA when readings span under a week or show no gain", () => {
  const short = garageOutlook(
    base([entry("2026-12-20", 0, 14900)]),
    "2026-12-22",
  )
  assert.equal(short.kmPerDay, null)
  assert.equal(short.oilEtaDays, null)
  const flat = garageOutlook(
    base([entry("2026-12-01", 0, 15000)]),
    "2026-12-22",
  )
  assert.equal(flat.oilEtaDays, null)
})

test("overdue oil reports negative remain and zero ETA", () => {
  const v = garageOutlook(
    base([entry("2026-12-08", 0, 15900)], {
      km: 16100,
      oilKm: 14500,
      oilDueKm: 16000,
    }),
    "2026-12-22",
  )
  assert.equal(v.oilRemainKm, -100)
  assert.equal(v.oilEtaDays, 0)
})

test("identity guard refuses figures that break due = oil + 1500", () => {
  assert.equal(
    garageOutlook(base([], { oilDueKm: 15999 }), "2026-12-22"),
    null,
  )
  assert.equal(garageOutlook(base([], { km: 0 }), "2026-12-22"), null)
  assert.equal(garageOutlook(base([]), "2026-13-01"), null)
  assert.equal(garageOutlook(null, "2026-12-22"), null)
})

test("fuel: last fill, price per litre, full-to-full consumption", () => {
  const v = garageOutlook(
    base([
      entry("2026-11-20", 2, 14400, 1000, 6, true),
      entry("2026-12-05", 2, 14700, 900, 5, true), // 300km / 5L = 60
      entry("2026-12-18", 2, 14950, 750, 5, true), // 250km / 5L = 50
      entry("2026-12-21", 2, 14990, 320, 2, false), // partial, no consumption
    ]),
    "2026-12-22",
  )
  assert.equal(v.lastFill.date, "2026-12-21")
  assert.equal(v.lastFill.pricePerLitre, 160)
  assert.equal(v.consumptionKmPerLitre, 50)
  assert.equal(v.consumptionAvgKmPerLitre, 55) // 550km / 10L
})

test("consumption stays null without two full fills", () => {
  const v = garageOutlook(
    base([entry("2026-12-18", 2, 14950, 750, 5, true)]),
    "2026-12-22",
  )
  assert.equal(v.consumptionKmPerLitre, null)
  assert.equal(v.consumptionAvgKmPerLitre, null)
  const none = garageOutlook(base([]), "2026-12-22")
  assert.equal(none.lastFill, null)
})

test("spend windows exclude future and invalid rows", () => {
  const v = garageOutlook(
    base([
      entry("2026-11-24", 3, 0, 4000), // 28 days before 12-22: outside
      entry("2026-11-25", 3, 0, 1000), // window start: inside
      entry("2026-12-10", 4, 0, 2500),
      entry("2026-12-23", 3, 0, 99999), // future never counts
      entry("2026-13-01", 3, 0, 8888), // invalid never counts
      entry("2026-12-11", 9, 0, 7777), // unknown kind never counts
    ]),
    "2026-12-22",
  )
  assert.equal(v.spend28, 3500)
  assert.equal(v.spend28Count, 2)
  assert.equal(v.spendMonth, 2500)
})

test("maintenance summary passes through, junk normalizes", () => {
  const v = garageOutlook(
    base([], {
      maintAlerts: 2,
      maintNearestLeftKm: 180,
      maintNearestDueDays: 12,
    }),
    "2026-12-22",
  )
  assert.equal(v.maintAlerts, 2)
  assert.equal(v.maintNearestLeftKm, 180)
  assert.equal(v.maintNearestDueDays, 12)
  const junk = garageOutlook(
    base([], { maintAlerts: -1, maintNearestLeftKm: NaN }),
    "2026-12-22",
  )
  assert.equal(junk.maintAlerts, 0)
  assert.equal(junk.maintNearestLeftKm, null)
})

test("adapter: bike()/maintenance() figures, numeric fields only", () => {
  const row = (id, kind, date, km, extra = {}) => ({
    ...blank,
    id,
    section: 7,
    kind,
    date,
    km,
    title: "secret-title",
    note: "secret-note",
    ...extra,
  })
  const all = [
    row("g1", 1, "2026-12-01", 14500, { cost: 3000 }),
    row("g2", 0, "2026-12-20", 15000),
    row("g3", 2, "2026-12-18", 14950, { cost: 750, litres: 5, full: true }),
    row("g4", 0, "2026-12-21", 99999, { arch: true }), // archived: excluded
    { ...blank, id: "q1", section: 0, kind: 0, date: "2026-12-20", km: 88888 },
  ]
  const log = [{ task: all[0], stamp: "2026-12-01T00:00:00Z" }]
  const data = garageData(all, log)
  assert.equal(data.km, 15000)
  assert.equal(data.oilKm, 14500)
  assert.equal(data.oilDueKm, 16000)
  assert.equal(data.entries.length, 3)
  assert.ok(!JSON.stringify(data).includes("secret"))
  assert.equal(typeof data.maintAlerts, "number")
  assert.equal(garageData(all, []), undefined) // not loaded: hidden
})

test("page wiring: garage view renders outlook with ready-gated data", () => {
  const page = readFileSync(
    new URL("../sites-v23/app/page.tsx", import.meta.url),
    "utf8",
  )
  assert.match(page, /import \{GarageOutlook\} from "\.\/garage-outlook"/)
  assert.match(page, /ready\?garageData\(all,log,baseline\):undefined/)
  assert.match(
    page,
    /view===6\?<><GarageOutlook ja=\{ja\} today=\{today\} data=\{garageOutlookData\} reveal=\{reveal\} onReveal=\{Z\}\/><GaragePanel /,
  )
})
