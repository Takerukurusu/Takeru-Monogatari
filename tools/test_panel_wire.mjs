// Panel wiring integration tests: real-record shapes -> moduleData ->
// panelView end to end, plus page.tsx wiring assertions.
// Invented data only; never touches a save.
// Run: node --import ./tools/ts-resolve-hook.mjs --test tools/test_panel_wire.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { moduleData, latestBackupDay } from "../sites-v23/app/module-adapter.ts"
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
  // 6.2 outlooks extend this import; moduleData/latestBackupDay must stay first.
  assert.match(page, /import \{moduleData,latestBackupDay(?:,[^}]*)?\} from "\.\/module-adapter"/)
  // Only after a successful real load (ready), recomputed when records change.
  assert.match(
    page,
    /const panelData=useMemo\(\(\)=>ready\?moduleData\(all,log,backupDay,baseline\):undefined,\[all,log,ready,backupDay,baseline\]\)/,
  )
  assert.match(page, /<ModulePanel ja=\{ja\} data=\{panelData\} reveal=\{reveal\} onReveal=\{Z\}\/>/)
  // Exactly one render site, at the top of the quests view.
  assert.equal(page.split("<ModulePanel").length - 1, 1)
  // 6.2 weekly review sits between the panel and the calendar; panel stays first.
  assert.match(
    page,
    /function quests\(\)\{return <><ModulePanel ja=\{ja\} data=\{panelData\} reveal=\{reveal\} onReveal=\{Z\}\/><WeeklyReview [^>]*reveal=\{reveal\}\/><Calendar/,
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

test("latestBackupDay takes max valid past day, never fabricates", () => {
  const today = "2027-01-10"
  // Same shape as GET /api?backups=1 / vault.tsx: [{day, rev}], any order.
  assert.equal(
    latestBackupDay(
      [{ day: "2027-01-03", rev: 40 }, { day: "2027-01-09", rev: 55 }, { day: "2026-12-31", rev: 9 }],
      today,
    ),
    "2027-01-09",
  )
  assert.equal(latestBackupDay([{ day: "2027-01-10", rev: 56 }], today), "2027-01-10")
  // Future, impossible and malformed rows are ignored, not shown.
  assert.equal(latestBackupDay([{ day: "2027-01-11", rev: 57 }], today), null)
  assert.equal(
    latestBackupDay(
      [{ day: "2027-02-31" }, { day: "x" }, {}, null, { day: 20270109 }, { day: "2027-01-05" }],
      today,
    ),
    "2027-01-05",
  )
  assert.equal(latestBackupDay([], today), null)
  assert.equal(latestBackupDay(null, today), null)
  assert.equal(latestBackupDay("2027-01-09", today), null)
  assert.equal(latestBackupDay([{ day: "2027-01-09" }], "bad"), null)
})

test("backup day flows into panel freshness; absent stays unknown", () => {
  const log = [ev(task({ id: "a", status: 2, period: "2027-01-10" }), "2027-01-10T01:00:00Z")]
  const now = new Date("2027-01-10T03:00:00Z") // 12:00 JST
  const fresh = panelView(moduleData([], log, latestBackupDay([{ day: "2027-01-09", rev: 55 }], "2027-01-10")), now)
  assert.equal(fresh.backup, "fresh")
  assert.equal(fresh.backupAgeDays, 1)
  const stale = panelView(moduleData([], log, "2026-12-20"), now)
  assert.equal(stale.backup, "stale")
  assert.equal(stale.backupAgeDays, 21)
  const unknown = panelView(moduleData([], log, latestBackupDay([], "2027-01-10")), now)
  assert.equal(unknown.backup, "unknown")
  assert.equal(unknown.backupAgeDays, null)
  // Impossible date passed directly is also rejected by the adapter.
  assert.equal(moduleData([], log, "2027-02-31").lastBackupAt, null)
})

test("page.tsx fetches real backup days only after ready, failure = unknown", () => {
  const page = readFileSync(
    new URL("../sites-v23/app/page.tsx", import.meta.url),
    "utf8",
  )
  // Same endpoint/shape the Vault (存档中心) already uses; no new API.
  assert.match(page, /fetch\("\/api\?backups=1",\{cache:"no-store"\}\)/)
  assert.match(page, /if\(!ready\)return/)
  assert.match(page, /BackupDay\(latestBackupDay\(days\)\)/)
  // Fetch failure clears to null (未记录), never a guessed date.
  assert.match(page, /\.catch\(\(\)=>\{if\(live\)BackupDay\(null\)\}\)/)
  // Refetch when the save revision changes, like vault.tsx does on rev.
  assert.match(page, /\},\[ready,log\.length,onDenied\]\)/)
  // A definite authorization denial must unmount the current private game.
  assert.match(page, /if\(live&&\(r\.status===401\|\|r\.status===403\)\)\{onDenied\(\);return\}/)
  assert.match(page, /old\.kind==="ready"&&old\.entry===current\?\{kind:"denied"\}:old/)
})
