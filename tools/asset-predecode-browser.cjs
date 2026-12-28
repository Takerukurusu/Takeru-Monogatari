// Real WebKit regression for per-walker Pixi texture ownership (#257, 6.8).
// Two overlapping scene walkers share the same cached decoded atlases; each
// walker must own its Pixi texture/source (Texture.from(img, true) skips
// Pixi's shared resource cache), so releasing the first walker -- which
// destroys its textures with destroy(true) -- must not blank the second.
// A third walker recreated from the same cache after both releases must
// also render. Fictional fixture, existing public artwork only; no save
// data is read or written.
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict")
const tool = require("node:module").createRequire(path.resolve(__dirname, "browser-lab/package.json"))
const {build} = tool("esbuild"), {webkit} = tool("playwright"), {PNG} = tool("pngjs")
const app = path.resolve(__dirname, "../sites-v23/app"), pub = path.resolve(app, "../public")
const fixture = `
import {createSceneWalker} from "./walk-scene-runtime"
const options = {id: "naritasan-park", vertical: 1, suit: 9, cat: "motuan", motion: false, hour: 12, weather: 7, sound: false, volume: 0, ja: false}
window.walkers = {}
window.mountWalker = async (name) => {
  const host = document.getElementById(name)
  const abort = new AbortController()
  const release = await createSceneWalker(host, () => options, abort.signal)
  window.walkers[name] = {abort, release}
  return host.dataset.walkerReady === "true" && !!host.querySelector("canvas")
}
window.unmountWalker = (name) => {
  const walker = window.walkers[name]
  if (!walker) return false
  walker.abort.abort()
  walker.release()
  delete window.walkers[name]
  return true
}
window.rerenderWalker = (name) => document.getElementById(name).dispatchEvent(new Event("walker-options"))
`
// Count painted (non near-white) pixels in an element screenshot. The page
// background is white and the Pixi canvas is transparent, so hero/cat/shadow
// art is the only non-white content in a walker host.
function paintedPixels(buffer) {
  const png = PNG.sync.read(buffer)
  let painted = 0
  for (let i = 0; i < png.data.length; i += 4) {
    if (png.data[i] < 240 || png.data[i + 1] < 240 || png.data[i + 2] < 240) painted += 1
  }
  return painted
}
async function main() {
  const bundle = (await build({stdin: {contents: fixture, resolveDir: app, loader: "ts"}, bundle: true, write: false, loader: {".css": "empty"}})).outputFiles[0].text
  const browser = await webkit.launch()
  const cases = []
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, reducedMotion: "no-preference"})
    const errors = []
    page.on("pageerror", (e) => errors.push(String(e)))
    await page.route("**/*", (r) => {
      const u = new URL(r.request().url())
      if (u.origin === "https://predecode.invalid") {
        if (u.pathname === "/") return r.fulfill({contentType: "text/html", body: '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#fff}.host{position:relative;width:390px;height:420px;overflow:hidden}</style><div class="host" id="a"></div><div class="host" id="b"></div><script src="/fixture.js"></script>'})
        if (u.pathname === "/fixture.js") return r.fulfill({contentType: "application/javascript", body: bundle})
        const file = path.resolve(pub, "." + decodeURIComponent(u.pathname))
        if (file.startsWith(pub + path.sep) && fs.existsSync(file) && /\.(webp|png|svg|jpg|jpeg|gif|avif)$/.test(file)) return r.fulfill({path: file})
      }
      return r.abort()
    })
    await page.goto("https://predecode.invalid/")
    // Mount two overlapping walkers with identical art: the second acquires
    // the same cached decoded images the first is already drawing from.
    assert.equal(await page.evaluate(() => window.mountWalker("a")), true)
    assert.equal(await page.evaluate(() => window.mountWalker("b")), true)
    const sample = async (name) => {
      await page.evaluate((n) => window.rerenderWalker(n), name)
      await page.waitForTimeout(150)
      return paintedPixels(await page.locator("#" + name).screenshot())
    }
    const before = await sample("b")
    assert.ok(before > 200, "second walker painted too little before release: " + before)
    cases.push("overlapping walkers both render from shared cached atlases")
    // Release the first walker: its destroy(true) must not destroy the
    // second walker's texture source.
    assert.equal(await page.evaluate(() => window.unmountWalker("a")), true)
    const after = await sample("b")
    assert.ok(after > 200 && after >= before * 0.5, "second walker blanked after first release: before=" + before + " after=" + after)
    cases.push("second walker still renderable after first release")
    // Recreate from the same cache after every walker released: the cached
    // decoded images themselves must survive texture destruction.
    assert.equal(await page.evaluate(() => window.unmountWalker("b")), true)
    assert.equal(await page.evaluate(() => window.mountWalker("b")), true)
    const recreated = await sample("b")
    assert.ok(recreated > 200, "recreated walker painted too little: " + recreated)
    assert.equal(await page.evaluate(() => window.unmountWalker("b")), true)
    cases.push("walker recreated from cache after all releases renders")
    assert.deepEqual(errors, [])
    console.log(JSON.stringify({engine: "webkit", version: browser.version(), before, after, recreated, cases}))
  } finally {
    await browser.close()
  }
}
main().catch((e) => { console.error(e); process.exitCode = 1 })
