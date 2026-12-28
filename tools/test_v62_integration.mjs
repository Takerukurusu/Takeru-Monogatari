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

test("version marks agree with package and do not lag the released version", () => {
  const released=readFileSync("CHANGELOG.md","utf8").match(/^## (\d+)\.(\d+)\.(\d+)/m)
  assert.ok(released,"CHANGELOG latest heading carries a x.y.z version")
  const cmp=(a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]
  // Pure predicate so negative fixtures can prove the gate bites: every
  // visible x.y mark must agree, package major.minor must equal that mark
  // (a jointly bumped dev version ahead of the release is allowed, package
  // alone ahead is not), and the mark must not lag the released x.y.
  const versionProblems=({marks,pkgVersion,releasedXY,sw})=>{
    const problems=[]
    const distinct=[...new Set(marks)]
    if(distinct.length!==1)problems.push(`version marks disagree: ${distinct.join(",")}`)
    const mark=distinct[0]
    if(cmp([...mark.split(".").map(Number),0],[...releasedXY,0])<0)
      problems.push(`version mark ${mark} lags released ${releasedXY.join(".")}`)
    const pkgXY=pkgVersion.split(".").slice(0,2).join(".")
    if(!distinct.includes(pkgXY)||distinct.length!==1)
      problems.push(`package version ${pkgVersion} does not match visible marks ${distinct.join(",")}`)
    // Cache name carries the same x.y without the dot; its numeric suffix may
    // bump for same-name asset changes without editing this gate.
    if(sw&&!sw.includes(`-v${mark.replace(".","")}-`))
      problems.push(`service worker cache name does not carry version mark ${mark}`)
    return problems
  }
  // Collect ALL intentional labels per surface with exact counts, so a stale
  // secondary label (loading/notification/offline, metadata, reader title)
  // or a vanished label fails instead of hiding behind the first .match.
  const allMarks=(label,text,pattern,expected)=>{
    const found=[...text.matchAll(pattern)].map(m=>m[1])
    assert.equal(found.length,expected,
      `${label}: expected ${expected} version marks, found ${found.length} (${found.join(",")})`)
    return found
  }
  const brand=/titleBrand[\s\S]{0,400}?<span>(\d+\.\d+)<\/span>/g
  const named=/猛物語 (\d+\.\d+)/g
  const manifest=JSON.parse(readFileSync("sites-v23/public/manifest.webmanifest","utf8"))
  const sw=readFileSync("sites-v23/public/mou-sw.js","utf8")
  const marks=[
    ...allMarks("page titleBrand",page,brand,1),
    ...allMarks("page labels",page,named,3),
    ...allMarks("showcase titleBrand",readFileSync("sites-v23/app/showcase.tsx","utf8"),brand,1),
    ...allMarks("layout metadata",readFileSync("sites-v23/app/layout.tsx","utf8"),named,3),
    ...allMarks("map page",readFileSync("sites-v23/app/map/page.tsx","utf8"),named,1),
    ...allMarks("manifest name",manifest.name,/(\d+\.\d+)/g,1),
    ...allMarks("manifest short_name",manifest.short_name,/(\d+\.\d+)/g,1),
    ...allMarks("service worker",sw,named,1),
    ...allMarks("offline reader",readFileSync("sites-v23/public/reader.html","utf8"),named,2),
  ]
  const releasedXY=released.slice(1,3).map(Number)
  const pkgVersion=JSON.parse(readFileSync("sites-v23/package.json","utf8")).version
  assert.deepEqual(versionProblems({marks,pkgVersion,releasedXY,sw}),[],
    `version gate: marks=${marks.join(",")} package=${pkgVersion}`)
  // Negative fixtures: one stale secondary label, and package bumped alone
  // while every visible mark stays behind, must both be rejected; package
  // and marks bumped together ahead of the release must pass.
  const stale=[...marks]; stale[stale.length-1]="0.0"
  assert.ok(versionProblems({marks:stale,pkgVersion,releasedXY,sw}).length>0,
    "stale secondary label must fail the gate")
  assert.ok(versionProblems({marks,pkgVersion:"99.0.0",releasedXY,sw}).length>0,
    "package ahead of visible marks must fail the gate")
  assert.deepEqual(versionProblems({
    marks:marks.map(()=>"99.0"),pkgVersion:"99.0.0",releasedXY,
    sw:sw.replace(/-v\d+-/,"-v990-")}),[],
    "jointly bumped dev version ahead of release must pass")
  // Package identity must not lag the latest released version in CHANGELOG
  // (it sat at 6.5.0 after the 6.5.1 release); a dev bump ahead is allowed.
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
