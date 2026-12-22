// Module-adapter synthetic tests: real save shapes -> ModuleData.
// Invented data only; never touches a save. Run: node --test tools/test_module_adapter.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { moduleData, completionDays } from "../sites-v23/app/module-adapter.ts"
import { blank } from "../sites-v23/app/data.ts"

const task = (patch) => ({ ...blank, ...patch })
const ev = (t, stamp) => ({ task: t, stamp })

test("empty log means not loaded: panel stays hidden, no seed figures", () => {
  assert.equal(moduleData([], []), undefined)
  assert.equal(moduleData([task({ id: "x" })], []), undefined)
})

test("odometer and oil baseline come from bike(), remain matches panel math", () => {
  const all = [
    task({ id: "g1", section: 7, kind: 0, date: "2027-01-10", km: 16000 }),
    task({ id: "g2", section: 7, kind: 1, date: "2027-01-05", km: 15500 }),
    task({ id: "g3", section: 7, kind: 0, date: "2027-01-01", km: 15000, arch: true }),
  ]
  const d = moduleData(all, [ev(task({ id: "q1", status: 2 }), "2027-01-10T01:00:00Z")])
  assert.equal(d.nowKm, 16000)
  assert.equal(d.lastKm, 15500)
  assert.equal(d.lastKm + 1500 - d.nowKm, 1000)
})

test("expenses are section 10 kind 7 only; income, detached and bad rows excluded", () => {
  const all = [
    task({ id: "e1", section: 10, kind: 7, date: "2027-01-03", cost: 1200 }),
    task({ id: "e2", section: 10, kind: 6, date: "2027-01-03", cost: 90000 }),
    task({ id: "linked-g", section: 10, kind: 7, date: "2027-01-04", cost: 3000, arch: true }),
    task({ id: "linked-h", section: 10, kind: 7, date: "2027-01-05", cost: 4000, arch: true, code: "detached" }),
    task({ id: "e3", section: 10, kind: 7, date: "2027-02-31", cost: 500 }),
    task({ id: "e4", section: 10, kind: 7, date: "2027-01-06", cost: Number.NaN }),
    task({ id: "g9", section: 7, kind: 2, date: "2027-01-06", cost: 6000, km: 16100 }),
  ]
  const d = moduleData(all, [ev(task({ id: "q1", status: 2 }), "2027-01-10T01:00:00Z")])
  assert.deepEqual(d.expenses, [
    { date: "2027-01-03", amount: 1200 },
    { date: "2027-01-04", amount: 3000 },
  ])
})

test("completion days: transitions only, Tokyo day, recurring new period counts", () => {
  const log = [
    ev(task({ id: "a", status: 1 }), "2027-01-01T00:00:00Z"),
    // 2027-01-01T16:00Z is already 2027-01-02 in Tokyo
    ev(task({ id: "a", status: 2 }), "2027-01-01T16:00:00Z"),
    // later edit of the same completed quest must not extend the streak
    ev(task({ id: "a", status: 2, note: "edited" }), "2027-01-05T01:00:00Z"),
    // recurring quest: period wins over stamp, new period counts again
    ev(task({ id: "r", status: 2, kind: 1, period: "2027-01-03" }), "2027-01-03T01:00:00Z"),
    ev(task({ id: "r", status: 2, kind: 1, period: "2027-01-04" }), "2027-01-04T01:00:00Z"),
    // section rows and kind 7 are not quest completions
    ev(task({ id: "s", status: 2, section: 10, kind: 7 }), "2027-01-06T01:00:00Z"),
    ev(task({ id: "k", status: 2, kind: 7 }), "2027-01-07T01:00:00Z"),
  ]
  assert.deepEqual(completionDays(log), ["2027-01-02", "2027-01-03", "2027-01-04"])
})

test("backup time is never fabricated; invalid values become null", () => {
  const log = [ev(task({ id: "q1", status: 2 }), "2027-01-10T01:00:00Z")]
  assert.equal(moduleData([], log).lastBackupAt, null)
  assert.equal(moduleData([], log, "not-a-date").lastBackupAt, null)
  assert.equal(
    moduleData([], log, "2027-01-09T00:00:00Z").lastBackupAt,
    "2027-01-09T00:00:00Z",
  )
})
