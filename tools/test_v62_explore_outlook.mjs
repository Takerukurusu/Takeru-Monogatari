// 6.2 explore outlook: pure logic + adapter + page wiring.
// Invented data only; never touches a save.
// Run: node --import ./tools/ts-resolve-hook.mjs --test tools/test_v62_explore_outlook.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import {
  exploreOutlook,
  exploreSummary,
  EXPLORE_REGIONS,
} from "../sites-v23/app/explore-logic.ts"
import { exploreData } from "../sites-v23/app/module-adapter.ts"
import { blank } from "../sites-v23/app/data.ts"

test("region rows partition all 47 prefectures exactly once", () => {
  const flat = EXPLORE_REGIONS.flat()
  assert.equal(flat.length, 47)
  assert.deepEqual([...flat].sort((a, b) => a - b), [...Array(47).keys()])
})

test("counts, regions, closest region and milestone", () => {
  // Kanto 11,12,13 (Chiba/Tokyo/Kanagawa) + Hokkaido 0.
  const v = exploreOutlook({ visited: [11, 12, 13, 0], recorded: true })
  assert.equal(v.visited, 4)
  assert.equal(v.remaining, 43)
  assert.equal(v.percent, 8.5)
  assert.equal(v.regionsStarted, 2)
  assert.equal(v.regionsComplete, 1) // Hokkaido is a one-prefecture region
  assert.equal(v.regionsUntouched, 6)
  assert.equal(v.regions[2].visited, 3)
  assert.equal(v.regions[2].total, 7)
  // Kanto and Shikoku both have 4 left; ties keep region order.
  assert.equal(v.closestRegion.index, 2)
  assert.equal(v.closestRegion.remaining, 4)
  assert.equal(v.nextMilestone, 10)
  assert.equal(v.toMilestone, 6)
})

test("complete and empty extremes", () => {
  const all = exploreOutlook({ visited: [...Array(47).keys()], recorded: true })
  assert.equal(all.remaining, 0)
  assert.equal(all.percent, 100)
  assert.equal(all.regionsComplete, 8)
  assert.equal(all.closestRegion, null)
  assert.equal(all.nextMilestone, null)
  assert.equal(all.toMilestone, null)
  const none = exploreOutlook({ visited: [], recorded: false })
  assert.equal(none.visited, 0)
  assert.equal(none.regionsUntouched, 8)
  assert.equal(none.closestRegion.index, 0) // Hokkaido, 1 left
  assert.equal(none.nextMilestone, 10)
})

test("duplicate or out-of-range indices refuse to render", () => {
  assert.equal(exploreOutlook({ visited: [11, 11], recorded: true }), null)
  assert.equal(exploreOutlook({ visited: [47], recorded: true }), null)
  assert.equal(exploreOutlook({ visited: [-1], recorded: true }), null)
  assert.equal(exploreOutlook({ visited: [1.5], recorded: true }), null)
  assert.equal(exploreOutlook({ visited: [11], recorded: "yes" }), null)
  assert.equal(exploreOutlook(null), null)
})

test("adapter mirrors Explore parsing and flags the unsaved default", () => {
  const task = (patch) => ({ ...blank, ...patch })
  const log = [{ task: task({ id: "x" }), stamp: "2026-12-22T01:00:00Z" }]
  assert.equal(exploreData([], []), undefined)
  assert.equal(exploreData([task({ id: "other" })], log), undefined)
  const unsaved = exploreData([task({ id: "r2-8", next: "", note: "secret-note" })], log)
  assert.deepEqual(unsaved, { visited: [11, 12, 13], recorded: false })
  const saved = exploreData(
    [task({ id: "r2-8", next: "11,12,13,0", note: "secret-note" })],
    log,
  )
  assert.deepEqual(saved, { visited: [11, 12, 13, 0], recorded: true })
  assert.ok(!JSON.stringify(saved).includes("secret"))
  // A corrupted record flows through and the logic refuses it.
  const bad = exploreData([task({ id: "r2-8", next: "11,11" })], log)
  assert.equal(exploreOutlook(bad), null)
})

test("collapsed summary distinguishes unsaved preset from saved record", () => {
  // Same lit set either way (the preset mirrors Chiba/Tokyo/Kanagawa);
  // the folded row must not read identically before expanding.
  const preset = exploreOutlook({ visited: [11, 12, 13], recorded: false })
  const saved = exploreOutlook({ visited: [11, 12, 13], recorded: true })
  assert.equal(
    exploreSummary(saved),
    "探索展望 · 日本 3 / 47 · 还差 44 个",
  )
  assert.equal(
    exploreSummary(preset),
    "探索展望 · 预置起始点亮（未保存） 日本 3 / 47 · 还差 44 个",
  )
  assert.equal(
    exploreSummary(saved, true),
    "探索見通し · 日本 3 / 47 · 残り 44",
  )
  assert.equal(
    exploreSummary(preset, true),
    "探索見通し · 初期表示（未保存） 日本 3 / 47 · 残り 44",
  )
  assert.notEqual(exploreSummary(preset), exploreSummary(saved))
  assert.notEqual(exploreSummary(preset, true), exploreSummary(saved, true))
  // The component renders the summary from this helper, not inline.
  const tsx = readFileSync(
    new URL("../sites-v23/app/explore-outlook.tsx", import.meta.url),
    "utf8",
  )
  assert.ok(tsx.includes("const summary = exploreSummary(v, ja)"))
})

test("page wiring: explore page renders outlook with real data only", () => {
  const page = readFileSync(
    new URL("../sites-v23/app/page.tsx", import.meta.url),
    "utf8",
  )
  assert.ok(page.includes('import {ExploreOutlook} from "./explore-outlook"'))
  assert.ok(page.includes("ready?exploreData(all,log):undefined"))
  assert.ok(
    page.includes(
      "view===11?<><ExploreOutlook ja={ja} data={exploreOutlookData}/><Explore",
    ),
  )
})
