// Reminder overflow tests: the expanded list caps at 5, so it must say
// how many in-window reminders are hidden instead of truncating silently
// (badge may say 8 while the list shows 5).
// Invented data only; never touches a save.
// Run: node --import ./tools/ts-resolve-hook.mjs --test tools/test_panel_overflow.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { moduleData } from "../sites-v23/app/module-adapter.ts"
import { panelView } from "../sites-v23/app/modules-logic.ts"
import { blank } from "../sites-v23/app/data.ts"

const task = (patch) => ({ ...blank, ...patch })
const log = [{ task: task({ id: "seed-ev", status: 2, period: "2026-12-20" }), stamp: "2026-12-20T01:00:00Z" }]
// 2026-12-21 12:00 JST
const now = new Date("2026-12-21T03:00:00Z")
const view = (all) => panelView(moduleData(all, log, null), now)
const overdue = (n) =>
  Array.from({ length: n }, (_, i) =>
    task({ id: "q" + i, title: "Quest " + i, due: "2026-12-20" }))

test("overflow counts hidden reminders beyond the 5-item cap", () => {
  const v = view(overdue(8))
  assert.equal(v.reminders.length, 5)
  assert.equal(v.remindersTotal, 8)
  assert.equal(v.remindersHidden, 3)
  // Badge and list now agree: 8 urgent = 5 shown + 3 hidden.
  assert.equal(v.alerts.total, v.reminders.length + v.remindersHidden)
})

test("exactly at or under the cap hides nothing", () => {
  for (const n of [0, 1, 5]) {
    const v = view(overdue(n))
    assert.equal(v.remindersTotal, n)
    assert.equal(v.remindersHidden, 0)
  }
})

test("soon reminders count toward total/hidden; far-future do not", () => {
  const all = [
    ...overdue(4),
    task({ id: "s1", title: "Soon 1", due: "2026-12-25" }),
    task({ id: "s2", title: "Soon 2", due: "2026-12-26" }),
    task({ id: "far", title: "Far", due: "2027-02-01" }),
  ]
  const v = view(all)
  assert.equal(v.remindersTotal, 6)
  assert.equal(v.remindersHidden, 1)
})

test("panel renders bilingual overflow line only when hidden > 0", () => {
  const src = readFileSync(new URL("../sites-v23/app/modules.tsx", import.meta.url), "utf8")
  assert.match(src, /v\.remindersHidden > 0/)
  assert.match(src, /还有 \$\{v\.remindersHidden\} 条未显示（共 \$\{v\.remindersTotal\} 条）/)
  assert.match(src, /他 \$\{v\.remindersHidden\} 件は未表示（全 \$\{v\.remindersTotal\} 件）/)
})
