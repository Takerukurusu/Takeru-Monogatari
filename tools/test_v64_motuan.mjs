// 6.4 Motuan status companion: pure state mapping + manifest parity +
// page/CSS wiring. Invented inputs only; never touches a save.
// Run: node --import ./tools/ts-resolve-hook.mjs --test tools/test_v64_motuan.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import {
  MOTUAN_ROWS,
  motuanFrame,
  motuanLabel,
  resolveMotuanState,
} from "../sites-v23/app/motuan-logic.ts"

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8")

test("state priority: celebrate > typing > review > waiting > idle", () => {
  assert.equal(resolveMotuanState({}), "idle")
  assert.equal(resolveMotuanState(null), "idle")
  assert.equal(resolveMotuanState(undefined), "idle")
  assert.equal(resolveMotuanState({ waiting: true }), "waiting")
  assert.equal(resolveMotuanState({ waiting: true, reviewing: true }), "review")
  assert.equal(
    resolveMotuanState({ waiting: true, reviewing: true, busy: true }),
    "typing",
  )
  assert.equal(
    resolveMotuanState({
      waiting: true,
      reviewing: true,
      busy: true,
      celebrating: true,
    }),
    "celebrate",
  )
})

test("rows and frame counts match manifest.json v1.1.1 exactly", () => {
  const manifest = JSON.parse(read("sites-v23/public/motuan/manifest.json"))
  assert.equal(manifest.version, "1.1.1")
  const byId = Object.fromEntries(manifest.atlas.rows.map((r) => [r.id, r]))
  // celebrate deliberately reuses the manifest "jump" row (no level-up row).
  const expect = {
    idle: "idle",
    typing: "typing",
    celebrate: "jump",
    review: "review",
    waiting: "waiting",
  }
  for (const [state, id] of Object.entries(expect)) {
    assert.equal(MOTUAN_ROWS[state].row, byId[id].row, `${state} row`)
    assert.equal(MOTUAN_ROWS[state].frames, byId[id].frames, `${state} frames`)
  }
  assert.equal(byId.idle.neutralColumn, 6)
})

test("frames loop inside the row and position math matches the atlas", () => {
  // typing: row 7 -> y 70%; frame 3 -> x 300/7 %.
  assert.deepEqual(motuanFrame("typing", 3, true), {
    state: "typing",
    row: 7,
    frame: 3,
    backgroundPosition: `${300 / 7}% 70%`,
  })
  assert.equal(motuanFrame("typing", 6, true).frame, 0)
  assert.equal(motuanFrame("celebrate", 5, true).frame, 0)
  assert.equal(motuanFrame("celebrate", 4, true).backgroundPosition, `${400 / 7}% 40%`)
  assert.equal(motuanFrame("idle", -1, true).frame, 5)
  assert.equal(motuanFrame("idle", Number.NaN, true).frame, 0)
})

test("motion off holds still: idle neutral column, others first frame", () => {
  assert.equal(motuanFrame("idle", 99, false).frame, 6)
  assert.equal(motuanFrame("idle", 99, false).backgroundPosition, `${600 / 7}% 0%`)
  assert.equal(motuanFrame("typing", 99, false).frame, 0)
  assert.equal(motuanFrame("celebrate", 99, false).frame, 0)
  // Unknown state degrades to idle instead of a wrong row.
  assert.equal(motuanFrame("bogus", 0, true).state, "idle")
})

test("labels exist in both languages", () => {
  for (const state of Object.keys(MOTUAN_ROWS)) {
    assert.ok(motuanLabel(state, false).length > 0, state)
    assert.ok(motuanLabel(state, true).length > 0, state)
  }
})

test("page wires real app state into the companion and the reward box", () => {
  const page = read("sites-v23/app/page.tsx")
  assert.match(page, /import \{CompanionAvatar\} from "\.\/companion-avatar"/)
  const avatar=read("sites-v23/app/companion-avatar.tsx")
  assert.match(avatar,/id==="motuan"\)return <DigitalMotuan[^>]+>\{action==="rest"&&state==="idle"\?<MotuanSleep[^>]+\/>:<MotuanStatus state=\{state\}/)
  assert.match(page, /import \{resolveMotuanState\} from "\.\/motuan-logic"/)
  // Companion shows only for non-idle busy/review and never over readNotice:
  // idle has no second resident cat, offline/warn waiting lives in the notice.
  assert.match(page, /\(busy\|\|uncertain\)&&!offline&&!warn&&<div className="motuanCompanion"/)
  assert.match(page, /resolveMotuanState\(\{busy,reviewing:uncertain\}\)/)
  assert.match(page, /className="readNotice"><CompanionAvatar id=\{companion.selected\} state="waiting"/)
  // Reward / LEVEL UP box shows the celebrate row.
  assert.match(page, /<CompanionAvatar id=\{companion.selected\} state="celebrate"/)
  // The companion must not intercept taps meant for the game.
  const css = read("sites-v23/app/globals.css")
  assert.match(css, /\.motuanCompanion\{[^}]*pointer-events:none/)
  assert.match(css, /\.motuanStatus\{[^}]*background:var\(--motuan-art,url\(\/motuan\.webp\?v=23\)\)[^}]*800% 1100%/)
  assert.match(css, /prefers-reduced-motion:reduce\)\{\.motuanStatus\{animation:none/)
})
