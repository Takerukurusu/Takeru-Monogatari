// 6.1 suite tests: global search + month calendar + page wiring.
// Invented data only; never touches a save.
// Run: node --import ./tools/ts-resolve-hook.mjs --test tools/test_v61_search_calendar.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { searchRecords, normalizeQuery } from "../sites-v23/app/search-logic.ts"
import { monthGrid, shiftMonth } from "../sites-v23/app/calendar-logic.ts"
import { blank } from "../sites-v23/app/data.ts"

const task = (patch) => ({ ...blank, ...patch })
const records = [
  task({ id: "s5", title: "肉肉抵达成田机场", jTitle: "肉肉の成田到着", code: "T06", date: "2026-12-29", note: "核对检疫材料" }),
  task({ id: "a1", section: 3, title: "同行者", note: "肉肉抵达纪念徽章", date: "2026-12-29" }),
  task({ id: "g1", section: 7, title: "加油", date: "2026-12-20", km: 16000, cost: 3000 }),
  task({ id: "e1", section: 10, kind: 7, title: "车辆支出", date: "2026-12-20", cost: 3000, note: "余额 987654" }),
  task({ id: "linked-g1", section: 10, kind: 7, title: "车辆支出", date: "2026-12-20" }),
  task({ id: "sp-plan", section: 8, title: "培养方向", note: "肉肉" }),
  task({ id: "old", title: "肉肉旧记录", arch: true, date: "2026-11-01" }),
  task({ id: "done", title: "肉肉证书", status: 2, date: "2026-12-24" }),
]

test("search ranks title hits above note hits, across sections", () => {
  const hits = searchRecords(records, "肉肉")
  assert.equal(hits[0].task.id, "s5") // title prefix
  assert.ok(hits.some((h) => h.task.id === "a1")) // achievement found via note
  assert.ok(hits.findIndex((h) => h.task.id === "a1") > hits.findIndex((h) => h.task.id === "done"))
})

test("search matches Japanese, exact code, and full-width input", () => {
  assert.equal(searchRecords(records, "成田到着")[0].task.id, "s5")
  assert.equal(searchRecords(records, "t06")[0].task.id, "s5")
  assert.equal(searchRecords(records, "Ｔ０６")[0].task.id, "s5")
  assert.equal(normalizeQuery(" Ｔ０６ "), "t06")
})

test("multi-token search is AND across fields", () => {
  assert.deepEqual(searchRecords(records, "肉肉 检疫").map((h) => h.task.id), ["s5"])
  assert.equal(searchRecords(records, "肉肉 不存在词").length, 0)
  assert.equal(searchRecords(records, "   ").length, 0)
})

test("finance notes never match; internal and linked rows hidden", () => {
  assert.equal(searchRecords(records, "987654").length, 0)
  assert.deepEqual(searchRecords(records, "车辆支出").map((h) => h.task.id), ["e1"])
  assert.ok(!searchRecords(records, "培养方向").length)
})

test("archived and completed stay findable but rank below open", () => {
  const ids = searchRecords(records, "肉肉").map((h) => h.task.id)
  assert.ok(ids.includes("old") && ids.includes("done"))
  assert.ok(ids.indexOf("s5") < ids.indexOf("done"))
  assert.ok(ids.indexOf("done") < ids.indexOf("old"))
})

test("search limit caps results", () => {
  const many = Array.from({ length: 40 }, (_, i) => task({ id: "m" + i, title: "共同标题" + i }))
  assert.equal(searchRecords(many, "共同标题").length, 30)
  assert.equal(searchRecords(many, "共同标题", 5).length, 5)
})

test("month grid is Monday-first with correct month span", () => {
  // 2026-12-01 is a Tuesday, so the first cell is Mon 2026-11-30.
  const weeks = monthGrid("2026-12", "2026-12-21", [])
  assert.equal(weeks.length, 6)
  assert.equal(weeks[0][0].date, "2026-11-30")
  assert.equal(weeks[0][1].date, "2026-12-01")
  assert.equal(weeks[0][1].inMonth, true)
  assert.equal(weeks[0][0].inMonth, false)
  const flat = weeks.flat()
  assert.equal(flat.filter((c) => c.inMonth).length, 31)
  assert.equal(flat.find((c) => c.isToday).date, "2026-12-21")
})

test("leap February and month shifting across years", () => {
  const feb = monthGrid("2028-02", "2028-02-01", []).flat()
  assert.equal(feb.filter((c) => c.inMonth).length, 29)
  assert.equal(shiftMonth("2026-12", 1), "2027-01")
  assert.equal(shiftMonth("2027-01", -1), "2026-12")
  assert.deepEqual(monthGrid("bogus", "2026-12-21", []), [])
})

test("calendar counts events and flags only unfinished overdue", () => {
  const weeks = monthGrid("2026-12", "2026-12-21", [
    { date: "2026-12-20" },
    { date: "2026-12-20", done: true },
    { date: "2026-12-29" },
    { date: "2026-02-31" },
    { date: "junk" },
  ])
  const flat = weeks.flat()
  const d20 = flat.find((c) => c.date === "2026-12-20")
  assert.equal(d20.count, 2)
  assert.equal(d20.overdue, 1)
  assert.equal(flat.find((c) => c.date === "2026-12-29").overdue, 0)
})

test("page wires search, calendar and directional transition", () => {
  const page = readFileSync(new URL("../sites-v23/app/page.tsx", import.meta.url), "utf8")
  const widgets = readFileSync(new URL("../sites-v23/app/page-widgets.tsx", import.meta.url), "utf8")
  assert.match(page, /import \{GlobalSearch,MonthCalendar\} from "\.\/search-calendar"/)
  assert.match(page, /<GlobalSearch records=\{all\}/)
  assert.match(page, /<MonthCalendar items=\{calItems\} today=\{today\}/)
  // Cmd/Ctrl+K opens search only on a loaded save with no editor open.
  assert.match(widgets, /\(e\.metaKey\|\|e\.ctrlKey\)&&e\.key\.toLowerCase\(\)==="k"/)
  assert.match(page, /useSearchShortcut\(ready&&!edit&&!report/)
  // Direction is set in go() and applied only when motion is on.
  assert.match(page, /Dir\(i>view\?1:i<view\?-1:0\)/)
  assert.match(page, /motion\?\(dir>0\?" slideFwd":dir<0\?" slideBack":""\)/)
  const css = readFileSync(new URL("../sites-v23/app/globals.css", import.meta.url), "utf8")
  assert.match(css, /@keyframes pageFwd/)
  assert.match(css, /prefers-reduced-motion:reduce\)\{main\.slideFwd/)
  assert.match(css, /\.calGrid\{display:grid;grid-template-columns:repeat\(7,1fr\)/)
})
