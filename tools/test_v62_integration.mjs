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
  ["MemoirOutlook", "memoir-outlook", "memoirData"],
  ["HistoryOutlook", "history-outlook", "historyData"],
]

test("all ten outlooks imported, fed by adapter, rendered once", () => {
  for (const [name, file, data] of outlooks) {
    assert.ok(page.includes(`import {${name}} from "./${file}"`), name + " import")
    assert.ok(adapter.includes(`export function ${data}`), data + " export")
    assert.equal(page.split(`<${name} `).length - 1, 1, name + " rendered once")
    assert.ok(existsSync(`sites-v23/app/${file}.tsx`), file + " exists")
  }
})

test("music player coexists with achievement outlook (sibling branches unified)", () => {
  assert.ok(page.includes('import {MusicPlayer} from "./music-player"'))
  assert.equal(page.split("<MusicPlayer ").length - 1, 1)
  assert.ok(page.includes("<AchievementOutlook "))
  assert.ok(existsSync("sites-v23/app/music-logic.ts"))
  assert.ok(existsSync("sites-v23/public/yoru-narita-8bit.mp3"))
  assert.ok(existsSync("sites-v23/public/yoru-narita-cover.webp"))
  // No autoplay anywhere in the player wiring.
  const player = readFileSync("sites-v23/app/music-player.tsx", "utf8")
  assert.ok(!player.includes("autoPlay"))
})

test("outlook data only derives after ready (real records, no mock fallback)", () => {
  for (const [, , data] of outlooks) {
    assert.ok(page.includes(`ready?${data}(`), data + " gated on ready")
  }
})

test("version marks agree and do not lag the released version", () => {
  const released=readFileSync("CHANGELOG.md","utf8").match(/^## (\d+)\.(\d+)\.(\d+)/m)
  assert.ok(released,"CHANGELOG latest heading carries a x.y.z version")
  const cmp=(a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]
  // Every user-visible x.y mark must agree with the others and not lag the
  // released x.y (a dev bump ahead is allowed). Hardcoding the current mark
  // here let a forgotten surface pass silently after a release; showcase
  // and the map page carried marks this gate never checked.
  const mark=(label,text,pattern)=>{
    const found=text.match(pattern)
    assert.ok(found,`${label} carries a version mark`)
    return found[1]
  }
  const manifest=JSON.parse(readFileSync("sites-v23/public/manifest.webmanifest","utf8"))
  const sw=readFileSync("sites-v23/public/mou-sw.js","utf8")
  const marks={
    page:mark("page",page,/<span>(\d+\.\d+)<\/span>/),
    showcase:mark("showcase",readFileSync("sites-v23/app/showcase.tsx","utf8"),/<span>(\d+\.\d+)<\/span>/),
    layout:mark("layout",readFileSync("sites-v23/app/layout.tsx","utf8"),/猛物語 (\d+\.\d+)/),
    map:mark("map page",readFileSync("sites-v23/app/map/page.tsx","utf8"),/猛物語 (\d+\.\d+)/),
    manifestName:mark("manifest name",manifest.name,/(\d+\.\d+)/),
    manifestShort:mark("manifest short_name",manifest.short_name,/(\d+\.\d+)/),
    swOffline:mark("service worker",sw,/猛物語 (\d+\.\d+)/),
    reader:mark("offline reader",readFileSync("sites-v23/public/reader.html","utf8"),/猛物語 (\d+\.\d+)/),
  }
  const distinct=[...new Set(Object.values(marks))]
  assert.equal(distinct.length,1,`version marks disagree: ${JSON.stringify(marks)}`)
  const releasedXY=released.slice(1,3).map(Number)
  assert.ok(cmp([...distinct[0].split(".").map(Number),0],[...releasedXY,0])>=0,
    `version mark ${distinct[0]} lags released ${releasedXY.join(".")}`)
  // Cache name carries the same x.y without the dot; its numeric suffix may
  // bump for same-name asset changes without editing this gate.
  assert.ok(sw.includes(`-v${distinct[0].replace(".","")}-`),
    `service worker cache name does not carry version mark ${distinct[0]}`)
  // Package identity must not lag the latest released version in CHANGELOG
  // (it sat at 6.5.0 after the 6.5.1 release); a dev bump ahead is allowed.
  const pkgVersion=JSON.parse(readFileSync("sites-v23/package.json","utf8")).version
  const lock=JSON.parse(readFileSync("sites-v23/package-lock.json","utf8"))
  assert.equal(lock.version,pkgVersion,"lock root version matches package.json")
  assert.equal(lock.packages[""].version,pkgVersion,"lock packages[\"\"] version matches package.json")
  assert.ok(cmp(pkgVersion.split(".").map(Number),released.slice(1).map(Number))>=0,
    `package version ${pkgVersion} lags released ${released[0].slice(3)}`)
  // The team board's current-version pointers must not lag either
  // (COMMUNICATION.md still said v6.5.1 after the 6.6.0 release).
  const releasedVersion=released.slice(1).join(".")
  const board=readFileSync("COMMUNICATION.md","utf8")
  const currentSection=board.split(/^## /m).find(s=>s.startsWith("当前版本"))??""
  const boardVersions=[...currentSection.matchAll(/v(\d+\.\d+\.\d+)/g)].map(m=>m[1])
  assert.ok(boardVersions.length>0,"COMMUNICATION current-version section names a version")
  assert.ok(boardVersions.every(v=>v===releasedVersion),
    `COMMUNICATION current version ${boardVersions.join(",")} lags released ${releasedVersion}`)
  const banner=readFileSync("assets/brand/monogatari.svg","utf8")
  assert.ok(!/aria-label="6\.\d+"/.test(banner)&&banner.includes('aria-label="TAKERU MONOGATARI"'))
})

test("explore preset label fix and memoir coexist with music (unified candidate)", () => {
  const logic = readFileSync("sites-v23/app/explore-logic.ts", "utf8")
  assert.ok(logic.includes("exploreSummary"))
  const explore = readFileSync("sites-v23/app/explore-outlook.tsx", "utf8")
  assert.ok(explore.includes("exploreSummary(v, ja)"))
  assert.ok(logic.includes("预置起始点亮（未保存）"))
  assert.ok(logic.includes("初期表示（未保存）"))
  assert.ok(page.includes("<MemoirOutlook ja={ja} today={today} data={memoirOutlookData}/><Memoir {...props}/>"))
  assert.ok(page.includes("<MusicPlayer ja={ja} sceneLocation={locationSlot} sceneId={newId}>") && page.includes("</MusicPlayer>"))
})
