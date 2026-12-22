// Panel privacy-mode tests: privacy masked month expense and reminder
// titles, but exact maintenance km, backup day/age and reminder
// dates/days stayed readable. Now exact figures mask while urgency
// status words and counts stay visible. Source guards, as with the
// other panel render tests; invented data only, never touches a save.
// Run: node --import ./tools/ts-resolve-hook.mjs --test tools/test_panel_privacy.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const src = readFileSync(
  new URL("../sites-v23/app/modules.tsx", import.meta.url),
  "utf8",
)

test("privacy masks exact maintenance km, keeps status words", () => {
  assert.match(src, /const km = \(n: number\) => \(privacy \? "•••" : String\(n\)\)/)
  assert.match(src, /车辆保养 已超期 \$\{km\(-v\.kmLeft\)\} km/)
  assert.match(src, /车辆保养还剩 \$\{km\(v\.kmLeft\)\} km（即将到期）/)
  assert.match(src, /車両整備 \$\{km\(-v\.kmLeft\)\} km 超過/)
  // No unmasked km interpolation remains.
  assert.doesNotMatch(src, /\$\{-?v\.kmLeft\} km/)
})

test("privacy masks backup day and age, keeps stale suggestion", () => {
  assert.match(src, /privacy && data\.lastBackupAt/)
  assert.match(src, /"存档备份 •••（建议重新备份）"/)
  assert.match(src, /"セーブのバックアップ •••（再バックアップ推奨）"/)
  assert.match(src, /"存档备份 •••"/)
  // Unrecorded stays unrecorded, never masked into a fake recorded day.
  assert.match(src, /data\.lastBackupAt \?\? "未记录"/)
})

test("privacy masks reminder date and exact days, keeps level category", () => {
  assert.match(src, /\{privacy \? "•••" : r\.date\}/)
  assert.match(src, /t\("（已逾期）", "（超過）"\)/)
  assert.match(src, /t\("（7 天内）", "（7 日以内）"\)/)
  // Exact-day wording only in the non-privacy branch of reminderWhen.
  const when = src.slice(src.indexOf("const reminderWhen"))
  const privacyBranch = when.slice(0, when.indexOf(": r.level"))
  assert.doesNotMatch(privacyBranch, /daysLeft/)
})

test("non-privacy rendering and counts are unchanged", () => {
  assert.match(src, /`（已逾期 \$\{-r\.daysLeft\} 天）`/)
  assert.match(src, /`（还有 \$\{r\.daysLeft\} 天）`/)
  assert.match(src, /\$\{v\.backupAgeDays\} 天前，建议重新备份/)
  assert.match(src, /privacy \? "•••" : "¥" \+ v\.monthExpense/)
  assert.match(src, /还有 \$\{v\.remindersHidden\} 条未显示/)
})
