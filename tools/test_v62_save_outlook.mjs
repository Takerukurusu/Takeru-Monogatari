// 6.2 save outlook: pure logic + adapter + page wiring.
// Invented data only; never touches a save.
// Run: node --import ./tools/ts-resolve-hook.mjs --test tools/test_v62_save_outlook.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { saveOutlook } from "../sites-v23/app/save-logic.ts"
import { saveData } from "../sites-v23/app/module-adapter.ts"
import { audit, blank } from "../sites-v23/app/data.ts"

const input = (patch = {}) => ({
  rev: 5,
  events: 5,
  records: 3,
  days: ["2026-12-22", "2026-12-21", "2026-12-16", "2026-11-25", "2026-11-24"],
  backupDay: "2026-12-21",
  audit: { checkedDay: "2026-12-22", pending: 0, reset: false, current: true },
  ...patch,
})

test("backup age states and write pace windows", () => {
  const v = saveOutlook(input(), "2026-12-22")
  assert.equal(v.backupAgeDays, 1)
  assert.equal(v.backupState, "fresh")
  assert.equal(v.events7, 3) // 12-22, 12-21, 12-16 (within 7 days)
  assert.equal(v.events28, 4) // 11-24 is 28 days back, excluded
  assert.equal(v.activeDays28, 4)
  assert.equal(v.lastEventDay, "2026-12-22")
  assert.equal(v.daysSinceLastEvent, 0)
  assert.equal(saveOutlook(input({ backupDay: "2026-12-15" }), "2026-12-22").backupState, "aging")
  assert.equal(saveOutlook(input({ backupDay: "2026-12-14" }), "2026-12-22").backupState, "stale")
})

test("unknown backup never fabricated; future/invalid days distrusted", () => {
  const none = saveOutlook(input({ backupDay: null }), "2026-12-22")
  assert.equal(none.backupState, "unknown")
  assert.equal(none.backupAgeDays, null)
  const future = saveOutlook(input({ backupDay: "2027-01-01" }), "2026-12-22")
  assert.equal(future.backupState, "unknown")
  assert.equal(future.backupDay, null)
  const bad = saveOutlook(
    input({ days: ["2026-13-01", "2027-01-01", "bad", "2026-12-20", "2026-12-20"] }),
    "2026-12-22",
  )
  assert.equal(bad.events7, 2)
  assert.equal(bad.lastEventDay, "2026-12-20")
  assert.equal(bad.daysSinceLastEvent, 2)
})

test("mismatched or invalid input refuses to render", () => {
  assert.equal(saveOutlook(input({ events: 4 }), "2026-12-22"), null)
  assert.equal(saveOutlook(input({ rev: -1 }), "2026-12-22"), null)
  assert.equal(saveOutlook(input(), "not-a-day"), null)
  assert.equal(
    saveOutlook(input({ audit: { checkedDay: null, pending: -1, reset: false, current: false } }), "2026-12-22"),
    null,
  )
})

test("adapter agrees with audit() and hides titles/ids", () => {
  const task = (patch) => ({ ...blank, ...patch })
  const ev = (t, stamp) => ({ task: t, stamp })
  assert.equal(saveData([], null, "2026-12-22"), undefined)
  const log = [
    ev(task({ id: "secret-1", title: "secret-title" }), "2026-12-20T01:00:00Z"),
    ev(task({ id: "secret-1", note: "edited" }), "2026-12-21T16:30:00Z"), // 12-22 JST
    ev(task({ id: "sync-check", date: "2026-12-22" }), "2026-12-22T01:00:00Z"),
  ]
  const d = saveData(log, "2026-12-21", "2026-12-22")
  assert.equal(d.rev, 3)
  assert.equal(d.events, 3)
  assert.equal(d.records, 2)
  assert.deepEqual(d.days, ["2026-12-20", "2026-12-22", "2026-12-22"])
  const check = audit(log, "2026-12-22")
  assert.equal(d.audit.pending, check.pending)
  assert.equal(d.audit.current, check.current)
  assert.equal(d.audit.checkedDay, "2026-12-22")
  assert.ok(!JSON.stringify(d).includes("secret"))
  assert.equal(saveData(log, "not-a-day", "2026-12-22").backupDay, null)
})

test("page wiring: save centre renders outlook with real data only", () => {
  const page = readFileSync(
    new URL("../sites-v23/app/page.tsx", import.meta.url),
    "utf8",
  )
  assert.ok(page.includes('import {SaveOutlook} from "./save-outlook"'))
  assert.ok(page.includes("ready?saveData(log,backupDay,today):undefined"))
  assert.ok(page.includes("<SaveOutlook ja={ja} today={today} data={saveOutlookData}/>"))
})
