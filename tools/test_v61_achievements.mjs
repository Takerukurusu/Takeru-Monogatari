// 6.1 suite tests: achievement hall logic + page wiring.
// Invented data only; never touches a save.
// Run: node --import ./tools/ts-resolve-hook.mjs --test tools/test_v61_achievements.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import {
  achievementStats,
  badgeStates,
  filterAchievements,
  isEquipped,
  kindOf,
  rankOf,
  rankOfAward,
  recentUnlocks,
  seriesProgress,
} from "../sites-v23/app/achievement-logic.ts"
import { blank } from "../sites-v23/app/data.ts"

const task = (patch) => ({ ...blank, section: 3, ...patch })
const records = [
  task({ id: "r3-0", title: "生活基盤確立", note: "新居可用。" }),
  task({ id: "r3-1", title: "千万の残響", kind: 1, code: "rank-ss-ab12cd34", note: "SS · 千万播放" }),
  task({ id: "r3-2", title: "異文化創造者", kind: 1, note: "跨国经历" }),
  task({ id: "r3-4", title: "系列记录 · 日本探索", kind: 2, note: "千叶、东京、神奈川 · 3 / 47" }),
  task({ id: "r3-5", title: "隐藏记录", kind: 3, note: "待核对" }),
  task({ id: "x1", title: "怪值记录", kind: 9, date: "2026-12-01" }),
]
const all = [
  ...records,
  { ...blank, id: "s5", title: "肉肉抵达", status: 1, due: "2026-12-29" },
  { ...blank, id: "s6", title: "NURO 开通", status: 2 },
  // s13 deliberately missing: badge must stay locked, never crash.
]
const entries = [
  { task: { ...blank, id: "q1", title: "小任务" }, stamp: "2026-12-20T01:00:00Z", award: 30 },
  { task: { ...blank, id: "q2", title: "大任务" }, stamp: "2026-12-21T01:00:00Z", award: 500 },
  { task: { ...blank, id: "q2", title: "大任务" }, stamp: "2026-12-21T02:00:00Z", award: 500 },
  { task: { ...blank, id: "q3", title: "无奖励编辑" }, stamp: "2026-12-21T03:00:00Z" },
]

test("kind falls back to normal for stray values", () => {
  assert.equal(kindOf(records[1]), 1)
  assert.equal(kindOf(records[5]), 0)
})

test("rank comes from code only, never from note prose", () => {
  assert.equal(rankOf(records[1]), "SS")
  assert.equal(rankOf(task({ id: "n", note: "SS · 只是备注" })), null)
  assert.equal(rankOf(task({ id: "n2", code: "rank-b" })), "B")
  assert.equal(rankOf(task({ id: "n3", code: "rank-zz-1" })), null)
  assert.equal(rankOfAward(2000), "SS")
  assert.equal(rankOfAward(80), "B")
  assert.equal(rankOfAward(123), null)
})

test("series progress parses done/total and rejects junk", () => {
  assert.deepEqual(seriesProgress(records[3]), { done: 3, total: 47, pct: 6 })
  assert.deepEqual(seriesProgress(task({ id: "a", note: "8 / 12 · Demo" })), {
    done: 8,
    total: 12,
    pct: 67,
  })
  assert.equal(seriesProgress(task({ id: "b", note: "2026/12/21 完成" })), null)
  assert.equal(seriesProgress(task({ id: "c", note: "5 / 3 不可能" })), null)
  assert.equal(seriesProgress(task({ id: "d", note: "没有进度" })), null)
})

test("badges unlock from settlement or completion; missing quest stays locked", () => {
  const badges = badgeStates(all, new Set(["s5"]))
  assert.deepEqual(
    badges.map((b) => [b.id, b.unlocked]),
    [
      ["s5", true], // settled
      ["s6", true], // completed
      ["s13", false], // quest missing
    ],
  )
  assert.equal(badges[2].quest, undefined)
  assert.equal(badges[0].quest.due, "2026-12-29")
})

test("recent unlocks dedupe by quest, newest first, skip awardless rows", () => {
  const recent = recentUnlocks(entries)
  assert.deepEqual(
    recent.map((r) => [r.task.id, r.award, r.rank]),
    [
      ["q2", 500, "S"],
      ["q1", 30, "C"],
    ],
  )
  assert.equal(recentUnlocks(entries, 1).length, 1)
  assert.equal(recentUnlocks([], 5).length, 0)
})

test("stats aggregate kinds, ranks, series and settlements honestly", () => {
  const stats = achievementStats(records, badgeStates(all, new Set()), entries, [
    { ...blank, id: "q1", xp: 30 },
    { ...blank, id: "q2", xp: 500 },
  ])
  assert.equal(stats.total, 6)
  assert.deepEqual(stats.byKind, [2, 2, 1, 1])
  assert.deepEqual(stats.byRank, { SS: 1 })
  assert.equal(stats.seriesDone, 3)
  assert.equal(stats.seriesTotal, 47)
  assert.equal(stats.badgesUnlocked, 1)
  assert.equal(stats.badgesTotal, 3)
  assert.equal(stats.settledCount, 2)
  assert.equal(stats.settledExp, 530) // duplicate q2 award counted once
  assert.equal(stats.majorCount, 1)
})

test("series sort puts closest-to-complete first, finished last", () => {
  const recs = [
    task({ id: "a", kind: 2, title: "甲", note: "1 / 10" }),
    task({ id: "b", kind: 2, title: "乙", note: "9 / 10" }),
    task({ id: "c", kind: 2, title: "丙", note: "10 / 10" }),
  ]
  const stats = achievementStats(recs, [], [], [])
  assert.deepEqual(
    stats.series.map((s) => s.task.id),
    ["b", "a", "c"],
  )
})

test("filter by kind, ranked first", () => {
  assert.deepEqual(
    filterAchievements(records, 1).map((t) => t.id),
    ["r3-1", "r3-2"],
  )
  assert.equal(filterAchievements(records, -1).length, 6)
  assert.equal(filterAchievements(records, -1)[0].id, "r3-1") // SS leads
  assert.deepEqual(filterAchievements(records, 3).map((t) => t.id), ["r3-5"])
})

test("equipped title matches with or without the SS suffix", () => {
  assert.equal(isEquipped(records[1], "千万の残響（SS）"), true)
  assert.equal(isEquipped(records[2], "千万の残響（SS）"), false)
  assert.equal(isEquipped(records[2], ""), false)
})

test("page wires the achievement hall and drops the old flat list", () => {
  const page = readFileSync(new URL("../sites-v23/app/page.tsx", import.meta.url), "utf8")
  assert.match(page, /import \{AchievementHall\} from "\.\/achievements"/)
  assert.match(page, /<AchievementHall baseline=\{baseline\} records=\{rows\} all=\{all\} paid=\{paid\} entries=\{effective\(log\)\}/)
  assert.doesNotMatch(page, /function unlocks\(\)/)
  const hall = readFileSync(
    new URL("../sites-v23/app/achievements.tsx", import.meta.url),
    "utf8",
  )
  // Read-only: the hall opens records through the existing editor and
  // never calls a save/award path itself.
  assert.doesNotMatch(hall, /save\(|fetch\(/)
  assert.match(hall, /open\(t\)/)
  const css = readFileSync(new URL("../sites-v23/app/globals.css", import.meta.url), "utf8")
  assert.match(css, /\.achStats\{display:grid/)
  assert.match(css, /\.rankBadge\{/)
})
