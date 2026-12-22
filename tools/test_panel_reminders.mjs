// Due-reminder tests: real-record shapes -> moduleData -> panelView.
// Invented data only; never touches a save.
// Run: node --import ./tools/ts-resolve-hook.mjs --test tools/test_panel_reminders.mjs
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
const view = (all) => panelView(moduleData(all, log), now)

test("overdue/today/soon within 7 Tokyo days, soonest first, capped at 5", () => {
  const all = [
    task({ id: "a", title: "三天后", status: 1, date: "2026-12-24" }),
    task({ id: "b", title: "已逾期", status: 1, due: "2026-12-19", date: "2026-12-30" }),
    task({ id: "c", title: "今天", status: 0, date: "2026-12-21" }),
    task({ id: "d", title: "七天整", status: 3, date: "2026-12-28" }),
    task({ id: "e", title: "八天外不提醒", status: 1, date: "2026-12-29" }),
    task({ id: "f", title: "明天", status: 1, date: "2026-12-22", jTitle: "明日" }),
    task({ id: "g", title: "后天", status: 1, date: "2026-12-23" }),
    task({ id: "h", title: "第六条被截断", status: 1, date: "2026-12-25" }),
  ]
  const v = view(all)
  assert.deepEqual(
    v.reminders.map((r) => [r.title, r.daysLeft, r.level]),
    [
      ["已逾期", -2, "overdue"], // due wins over the later planned date
      ["今天", 0, "today"],
      ["明天", 1, "soon"],
      ["后天", 2, "soon"],
      ["三天后", 3, "soon"],
    ],
  )
  assert.equal(v.reminders[2].jTitle, "明日")
})

test("completed/archived/section/kind7/undated/invalid never remind", () => {
  const all = [
    task({ id: "a", title: "已完成", status: 2, date: "2026-12-22" }),
    task({ id: "b", title: "已归档", status: 1, arch: true, date: "2026-12-22" }),
    task({ id: "c", title: "非任务区", section: 10, kind: 7, status: 1, date: "2026-12-22" }),
    task({ id: "d", title: "无日期", status: 1 }),
    task({ id: "e", title: "坏日期", status: 1, due: "2026-02-31", date: "not-a-day" }),
    task({ id: "f", title: "  ", status: 1, date: "2026-12-22" }),
  ]
  assert.deepEqual(view(all).reminders, [])
  // Bad due falls back to a valid planned date instead of vanishing.
  const v = view([task({ id: "g", title: "坏due好date", status: 1, due: "2026-02-31", date: "2026-12-22" })])
  assert.equal(v.reminders[0].date, "2026-12-22")
})

test("Tokyo boundary: UTC evening already counts as next Tokyo day", () => {
  const data = moduleData([task({ id: "a", title: "元旦", status: 1, date: "2027-01-01" })], log)
  // 2026-12-31T15:30Z is 2027-01-01 00:30 JST: due today, not tomorrow.
  const v = panelView(data, new Date("2026-12-31T15:30:00Z"))
  assert.deepEqual(v.reminders.map((r) => r.level), ["today"])
})

test("panel renders reminders bilingually and masks titles in privacy mode", () => {
  const src = readFileSync(new URL("../sites-v23/app/modules.tsx", import.meta.url), "utf8")
  assert.match(src, /到期提醒/)
  assert.match(src, /期限リマインダー/)
  assert.match(src, /privacy \? "•••"/)
  assert.match(src, /v\.reminders\.length > 0/)
})
