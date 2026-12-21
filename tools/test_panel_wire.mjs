// Panel wiring integration tests: real-record shapes -> moduleData ->
// panelView end to end, plus page.tsx wiring assertions.
// Invented data only; never touches a save.
// Run: node --import ./tools/ts-resolve-hook.mjs --test tools/test_panel_wire.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { moduleData } from "../sites-v23/app/module-adapter.ts"
import { panelView } from "../sites-v23/app/modules-logic.ts"
import { blank } from "../sites-v23/app/data.ts"

const task = (patch) => ({ ...blank, ...patch })
const ev = (t, stamp) => ({ task: t, stamp })

test("records flow through adapter into the Tokyo panel view", () => {
  const all = [
    task({ id: "g1", section: 7, kind: 0, date: "2027-01-10", km: 16900 }),
    task({ id: "g2", section: 7, kind: 1, date: "2027-01-01", km: 15500 }),
    task({ id: "e1", section: 10, kind: 7, date: "2027-01-03", cost: 1200 }),
    task({ id: "e2", section: 10, kind: 7, date: "2026-12-31", cost: 900 }),
    task({ id: "e3", section: 10, kind: 6, date: "2027-01-03", cost: 90000 }),
  ]
  const log = [
    ev(task({ id: "a", status: 2, period: "2027-01-08" }), "2027-01-08T01:00:00Z"),
    ev(task({ id: "b", status: 2, period: "2027-01-09" }), "2027-01-09T01:00:00Z"),
    ev(task({ id: "c", status: 2, period: "2027-01-10" }), "2027-01-10T01:00:00Z"),
  ]
  const data = moduleData(all, log)
  assert.ok(data)
  const v = panelView(data, new Date("2027-01-10T03:00:00Z")) // 12:00 JST
  assert.equal(v.month, "2027-01")
  assert.equal(v.monthExpense, 1200) // December row and income excluded
  assert.equal(v.streakDays, 3)
  assert.equal(v.kmLeft, 100) // 15500 + 1500 - 16900
  assert.equal(v.maintenance, "due-soon")
  assert.equal(v.backup, "unknown") // no backup timestamp in save: not invented
})

test("not loaded yet: adapter hides the panel instead of seed figures", () => {
  assert.equal(moduleData([], []), undefined)
})

test("page.tsx wires the panel with real data only, memoized, language-aware", () => {
  const page = readFileSync(
    new URL("../sites-v23/app/page.tsx", import.meta.url),
    "utf8",
  )
  assert.match(page, /import \{ModulePanel\} from "\.\/modules"/)
  assert.match(page, /import \{moduleData\} from "\.\/module-adapter"/)
  // Only after a successful real load (ready), recomputed when records change.
  assert.match(
    page,
    /const panelData=useMemo\(\(\)=>ready\?moduleData\(all,log\):undefined,\[all,log,ready\]\)/,
  )
  assert.match(page, /<ModulePanel ja=\{ja\} data=\{panelData\}\/>/)
  // Exactly one render site, at the top of the quests view.
  assert.equal(page.split("<ModulePanel").length - 1, 1)
  assert.match(
    page,
    /function quests\(\)\{return <><ModulePanel ja=\{ja\} data=\{panelData\}\/><Calendar/,
  )
})

test("modules.tsx stays default-closed and bilingual", () => {
  const src = readFileSync(
    new URL("../sites-v23/app/modules.tsx", import.meta.url),
    "utf8",
  )
  assert.match(src, /const \[open, setOpen\] = useState\(false\)/)
  assert.match(src, /if \(!data\) return null/)
  assert.match(src, /aria-expanded=\{false\}/)
  assert.match(src, /モジュール/)
  assert.match(src, /今月の支出/)
})
