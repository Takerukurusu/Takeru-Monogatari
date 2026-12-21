// Collapsed-panel alert badge tests: urgent counts must surface on the
// closed button, counted before the 5-item display cap.
// Invented data only; never touches a save.
// Run: node --import ./tools/ts-resolve-hook.mjs --test tools/test_panel_alerts.mjs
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
const view = (all, backup = null) => panelView(moduleData(all, log, backup), now)

test("badge counts overdue+today before the display cap; soon does not badge", () => {
  const all = [
    ...Array.from({ length: 8 }, (_, i) =>
      task({ id: "o" + i, title: "逾期" + i, status: 1, date: "2026-12-20" })),
    task({ id: "t", title: "今天", status: 1, date: "2026-12-21" }),
    task({ id: "s", title: "三天后", status: 1, date: "2026-12-24" }),
    task({ id: "done", title: "已完成逾期不算", status: 2, date: "2026-12-19" }),
  ]
  const v = view(all)
  assert.equal(v.reminders.length, 5) // display still capped
  assert.deepEqual(v.alerts, { overdue: 8, today: 1, total: 9 })
})

test("overdue maintenance and stale backup each add one; fresh/unknown add none", () => {
  // bike(): km = max section-7 km (>=14302), oil = max kind-1 km.
  const bikeRows = [
    task({ id: "km", section: 7, kind: 0, km: 17000, date: "2026-12-20" }),
    task({ id: "oil", section: 7, kind: 1, km: 15000, date: "2026-11-01" }),
  ]
  // kmLeft = 15000 + 1500 - 17000 = -500 -> maintenance overdue.
  assert.equal(view(bikeRows).alerts.total, 1)
  assert.equal(view(bikeRows, "2026-12-01").alerts.total, 2) // backup 20d stale
  assert.equal(view(bikeRows, "2026-12-20").alerts.total, 1) // backup fresh
  assert.equal(view([]).alerts.total, 0) // nothing urgent, no badge
})

test("closed button renders the badge bilingually with an aria-label", () => {
  const src = readFileSync(new URL("../sites-v23/app/modules.tsx", import.meta.url), "utf8")
  assert.match(src, /v\.alerts\.total > 0/)
  assert.match(src, /提醒 \$\{v\.alerts\.total\}/)
  assert.match(src, /リマインダー \$\{v\.alerts\.total\}/)
  assert.match(src, /aria-label=/)
  // panelView must run before the collapsed branch, not only when open.
  assert.ok(src.indexOf("panelView(data") < src.indexOf("if (!open)"))
})
