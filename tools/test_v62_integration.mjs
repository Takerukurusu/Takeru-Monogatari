// 6.2 integrated candidate: every outlook + music wired in one page.
// Static wiring assertions only; invented data, never touches a save.
// Run: node --import ./tools/ts-resolve-hook.mjs --test tools/test_v62_integration.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"

const page = readFileSync("sites-v23/app/page.tsx", "utf8")
const adapter = readFileSync("sites-v23/app/module-adapter.ts", "utf8")

const outlooks = [
  ["WeeklyReview", "weekly-review", "weeklyData"],
  ["LevelOutlook", "level-outlook", "levelData"],
  ["FinanceOutlook", "finance-outlook", "financeData"],
  ["GarageOutlook", "garage-outlook", "garageData"],
  ["AnnualOutlook", "annual-outlook", "annualData"],
  ["SaveOutlook", "save-outlook", "saveData"],
  ["ExploreOutlook", "explore-outlook", "exploreData"],
  ["AchievementOutlook", "achievement-outlook", "achievementData"],
]

test("all eight outlooks imported, fed by adapter, rendered once", () => {
  for (const [name, file, data] of outlooks) {
    assert.ok(page.includes(`import {${name}} from "./${file}"`), name + " import")
    assert.ok(adapter.includes(`export function ${data}`), data + " export")
    assert.equal(page.split(`<${name} `).length - 1, 1, name + " rendered once")
    assert.ok(existsSync(`sites-v23/app/${file}.tsx`), file + " exists")
  }
})

test("music player coexists with achievement outlook (sibling branches unified)", () => {
  assert.ok(page.includes('import {MusicPlayer} from "./music-player"'))
  assert.equal(page.split("<MusicPlayer ja={ja}/>").length - 1, 1)
  assert.ok(page.includes("<AchievementOutlook "))
  assert.ok(existsSync("sites-v23/app/music-logic.ts"))
  assert.ok(existsSync("sites-v23/public/yoru-narita-8bit.mp3.b64.txt"))
  assert.ok(existsSync("sites-v23/public/yoru-narita-cover.webp.b64.txt"))
  // No autoplay anywhere in the player wiring.
  const player = readFileSync("sites-v23/app/music-player.tsx", "utf8")
  assert.ok(!player.includes("autoPlay"))
})

test("outlook data only derives after ready (real records, no mock fallback)", () => {
  for (const [, , data] of outlooks) {
    assert.ok(page.includes(`ready?${data}(`), data + " gated on ready")
  }
})

test("candidate carries 6.2 version marks", () => {
  assert.ok(page.includes("<span>6.2</span>"))
  const layout = readFileSync("sites-v23/app/layout.tsx", "utf8")
  assert.ok(layout.includes("猛物語 6.2"))
})
