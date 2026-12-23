// 6.5 AI assist core (Muse ②③): goal splitting + settlement guard +
// narrative drafts. Invented inputs only; never touches a save.
// Run: node --import ./tools/ts-resolve-hook.mjs --test tools/test_v65_ai_assist.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import {
  RANK_EXP,
  splitGoal,
  suggestRank,
  canSettle,
  chapterNarrative,
} from "../sites-v23/app/ai-assist-logic.ts"

test("splitGoal: dictation separators, filler trim, drafts unconfirmed", () => {
  const d = splitGoal("我要去买菜，然后写报告，还有跑步", "voice")
  assert.deepEqual(d.map((x) => x.title), ["去买菜", "写报告", "跑步"])
  assert.ok(d.every((x) => x.confirmed === false && x.source === "voice"))
  assert.ok(d.every((x) => x.exp === RANK_EXP[x.rank]))
})

test("splitGoal: dedupe, bounds, non-string safety", () => {
  assert.equal(splitGoal("跑步，跑步， 跑步 ").length, 1)
  assert.deepEqual(splitGoal(null), [])
  assert.deepEqual(splitGoal(42), [])
  assert.deepEqual(splitGoal(""), [])
  assert.equal(splitGoal(Array(30).fill("任务x").map((s, i) => s + i).join("，")).length, 12)
  assert.deepEqual(splitGoal("好"), [])
})

test("suggestRank caps voice drafts at B", () => {
  assert.equal(suggestRank("准备签证申请材料"), "B")
  assert.equal(suggestRank("整理房间把所有东西分类放好再拍照记录并上传备份存档"), "C")
  assert.equal(suggestRank("买菜"), "D")
})

test("canSettle: owner confirmation required, no double award", () => {
  assert.equal(canSettle({ ownerConfirmedDone: true }), true)
  assert.equal(canSettle({ ownerConfirmedDone: false }), false)
  assert.equal(canSettle({}), false)
  assert.equal(canSettle({ ownerConfirmedDone: true, settledAt: "2026-12-24" }), false)
  assert.equal(canSettle(null), false)
})

test("chapterNarrative: template draft, empty input null", () => {
  const n = chapterNarrative("成田新生活篇", ["买菜", "写报告", ""])
  assert.equal(n.confirmed, false)
  assert.match(n.body, /完成了2件事/)
  assert.match(n.body, /买菜、写报告/)
  assert.equal(chapterNarrative("x", []), null)
  assert.equal(chapterNarrative("x", "nope"), null)
  assert.equal(chapterNarrative(null, ["跑步"]).title, "新章")
})
