import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("ai draft inputs are distinguishable by index", () => {
  const src = read("sites-v23/app/ai-assist.tsx");
  assert.match(src, /aria-label=\{l\("草案任务 " \+ \(i \+ 1\), "下書き " \+ \(i \+ 1\)\)\}/);
  assert.match(src, /aria-label=\{l\("草案日期 " \+ \(i \+ 1\), "下書き日付 " \+ \(i \+ 1\)\)\}/);
});

test("trip field error hint is describedby-linked", () => {
  const src = read("sites-v23/app/garage-trip-panel.tsx");
  assert.match(src, /aria-describedby=\{invalid \? "trip-" \+ key \+ "-warn" : undefined\}/);
  assert.match(src, /<span id=\{"trip-" \+ key \+ "-warn"\} className=\{css\.warn\}>/);
});

test("showcase errors are announced and start button typed", () => {
  const src = read("sites-v23/app/showcase.tsx");
  assert.match(src, /\{msg && <span role="status">\{msg\}<\/span>\}/);
  assert.match(src, /\{error && <span role="alert">\{l\("退出码有误"/);
  assert.match(src, /<button type="button" className="gold" disabled=\{!\/\^\\d\{6,8\}\$\/\.test\(pin\)\}/);
});

test("annual story buttons all declare type", () => {
  const src = read("sites-v23/app/annual-story.tsx");
  const buttons = src.match(/<button\b[^>]*>/g) ?? [];
  assert.ok(buttons.length > 0);
  for (const b of buttons) assert.match(b, /type="button"/, b);
});

test("collection/advisor/showcase buttons all declare type", () => {
  for (const p of ["sites-v23/app/collection.tsx", "sites-v23/app/motuan-advisor.tsx", "sites-v23/app/showcase.tsx"]) {
    const src = read(p);
    const all = src.match(/<button\b/g) ?? [];
    const typed = src.match(/<button type="button"/g) ?? [];
    assert.ok(all.length > 0, p);
    assert.equal(typed.length, all.length, p + ": " + typed.length + "/" + all.length + " typed");
  }
});

test("collection filter chips expose pressed state", () => {
  const src = read("sites-v23/app/collection.tsx");
  assert.match(src, /aria-pressed=\{i===part\}/);
  assert.match(src, /aria-pressed=\{i===group\}/);
  assert.match(src, /aria-pressed=\{y===year\}/);
});

test("achievements/garage buttons all declare type", () => {
  for (const p of ["sites-v23/app/achievements.tsx", "sites-v23/app/garage.tsx"]) {
    const src = read(p);
    const all = src.match(/<button\b/g) ?? [];
    const typed = src.match(/type="button"/g) ?? [];
    assert.ok(all.length > 0, p);
    assert.equal((src.match(/type="button"/g) ?? []).length, all.length, p + ": duplicate type attr");
    assert.equal(typed.length, all.length, p + ": " + typed.length + "/" + all.length + " typed");
  }
});

test("achievements/garage toggle chips expose pressed state", () => {
  const ach = read("sites-v23/app/achievements.tsx");
  assert.match(ach, /aria-pressed=\{filter < 0\}/);
  assert.match(ach, /aria-pressed=\{filter === i\}/);
  const gar = read("sites-v23/app/garage.tsx");
  assert.match(gar, /aria-pressed=\{!real\}/);
  assert.match(gar, /aria-pressed=\{real\}/);
  assert.match(gar, /aria-pressed=\{i===tab\}/);
  assert.match(gar, /aria-pressed=\{photo\}/);
});

test("street scene buttons all declare type", () => {
  const src = read("sites-v23/app/Street.tsx");
  const all = src.match(/<button\b/g) ?? [];
  const typed = src.match(/<button type="button"/g) ?? [];
  assert.ok(all.length > 0);
  assert.equal((src.match(/type="button"/g) ?? []).length, all.length, "duplicate type attr");
  assert.equal(typed.length, all.length, typed.length + "/" + all.length + " typed");
});

test("street ignition toggle exposes pressed state", () => {
  const src = read("sites-v23/app/Street.tsx");
  assert.match(src, /aria-pressed=\{ignition\}/);
});

test("growth chart svg label carries weekly xp points", () => {
  const src = read("sites-v23/app/visual-growth.tsx");
  assert.match(src, /aria-label=\{l\("每七日新增经验","7日ごとの獲得経験値"\)\+": "\+weeks\.map\(w=>w\.end\.slice\(5\)\+" \+"\+w\.xp\+" EXP"\)\.join\(", "\)\}/);
});

test("oil gauge svg label carries odometer reading", () => {
  const src = read("sites-v23/app/visual-drive.tsx");
  assert.match(src, /aria-label=\{l\("机油周期剩余","オイル交換まで"\)\+" "\+Math\.round\(v\.ratio\*100\)\+"%, "\+l\("里程表","走行距離"\)\+" "\+car\.km\+" km"\}/);
});

test("weekly challenge day cells announce weekday and done state", () => {
  const src = read("sites-v23/app/visual-week.tsx");
  assert.match(src, /role="img" aria-label=\{l\("周一,周二,周三,周四,周五,周六,周日","月曜日,火曜日,水曜日,木曜日,金曜日,土曜日,日曜日"\)\.split\(","\)\[i\]\+" "\+\(ok\?l\("已完成","達成済み"\):l\("未完成","未達成"\)\)\}/);
  assert.match(src, /<span aria-hidden="true">\{l\("一二三四五六日","月火水木金土日"\)\[i\]\}<\/span><b aria-hidden="true">/);
});

test("labelled plain divs expose group role so label is announced", () => {
  const weekly = read("sites-v23/app/weekly-review.tsx");
  assert.match(weekly, /<div role="group" aria-label=\{t\("每日完成数", "日別クリア数"\)\}>/);
  const zoom = read("sites-v23/app/map-camera-view.tsx");
  assert.match(zoom, /<div className="sceneMapZoom" role="group" aria-label=\{ja\?"地図の拡大縮小":"地图缩放"\}>/);
  const room = read("sites-v23/app/room-art-layer.tsx");
  assert.match(room, /role="group" aria-label=\{ja\?"自室":"我的房间"\}/);
});

test("handheld pad and library buttons keep a visible keyboard focus ring", () => {
  const css = read("sites-v23/app/a11y.css");
  // .handheld .pad button / .deck .library button set outline:none (higher
  // specificity than the global button:focus-visible rule) and are clip-path
  // shaped, so the focus ring must be an inset shadow on :focus-visible.
  assert.match(css, /\.handheld \.pad button:focus-visible,\.deck \.library button:focus-visible\{box-shadow:inset 0 0 0 2px var\(--g\)\}/);
  // globals.css is size-budgeted (#95), so these overrides live in a11y.css,
  // imported last in layout.tsx to keep the same cascade win.
  const layout = read("sites-v23/app/layout.tsx");
  assert.match(layout, /import "\.\/globals\.css"\nimport "\.\/map-wall\.css"\nimport "\.\/a11y\.css"/);
});

test("module panel section label follows app language like other outlooks", () => {
  const src = read("sites-v23/app/modules.tsx");
  assert.match(src, /<section ref=\{sectionRef\} tabIndex=\{-1\} aria-label=\{t\("模块", "モジュール"\)\}>/);
  assert.doesNotMatch(src, /aria-label="modules"/);
});

test("radar chart svg label carries all nine stat grades", () => {
  const src = read("sites-v23/app/widgets.tsx");
  assert.match(src, /aria-label=\{l\("九维评级","9項目のランク"\)\+": "\+axes\.map\(i=>l\(stats\[i\],statsJ\[i\]\)\+" "\+levels\[i\]\)\.join\(", "\)\}/);
});

test("garage record cards are keyboard operable buttons with visible focus", () => {
  const src = read("sites-v23/app/collection.tsx");
  // Whole-card click opens the record; keyboard/screen-reader users need the
  // same affordance: focusable, button role named by the record title, and
  // Enter/Space activation (Space must not scroll the page).
  assert.match(src, /<section key=\{t\.id\} tabIndex=\{0\} role="button" aria-label=\{l\("打开记录：","記録を開く："\)\+\(ja\?jp\(t,"title",baseline\):t\.title\)\} onClick=\{\(\)=>open\(t\)\} onKeyDown=\{e=>\{if\(e\.key==="Enter"\|\|e\.key===" "\)\{e\.preventDefault\(\);open\(t\)\}\}\}>/);
  const css = read("sites-v23/app/a11y.css");
  // Global :focus-visible outline only lists native controls; a role=button
  // card needs the same gold ring or keyboard focus is invisible.
  assert.match(css, /\[role="button"\]:focus-visible\{outline:2px solid var\(--g\);outline-offset:1px\}/);
});

test("atlas svg label names the marked places", () => {
  const src = read("sites-v23/app/widgets.tsx");
  // Pins for the four marked places are text inside a role="img" svg, so the
  // label itself must name them or screen readers only hear the generic title.
  assert.match(src, /aria-label=\{l\("东亚至澳洲探索示意图","東アジア・豪州の探索図"\)\+": "\+l\("南京、台湾、成田、墨尔本","南京、台湾、成田、メルボルン"\)\}/);
});

test("album photo upload status is announced like vehicle photo status", () => {
  const src = read("sites-v23/app/collection.tsx");
  assert.match(src, /<small role="status">\{status\|\|l\("选择后即上传到私人空间/);
});

test("weather link toggle exposes pressed state like other toggles", () => {
  const src = read("sites-v23/app/collection.tsx");
  assert.match(src, /<button type="button" className="line" aria-pressed=\{on\} onClick=\{set\}><CloudSun\/>/);
});

test("decorative track bars are hidden from screen readers everywhere", () => {
  // Values are always in adjacent text; achievements/hero-player already hide
  // their .track bars. The remaining files must match so no bar is announced
  // as an unnamed element.
  for (const p of [
    "sites-v23/app/achievements.tsx",
    "sites-v23/app/annual-outlook.tsx",
    "sites-v23/app/garage.tsx",
    "sites-v23/app/hero-player.tsx",
    "sites-v23/app/life.tsx",
    "sites-v23/app/showcase.tsx",
    "sites-v23/app/widgets.tsx",
  ]) {
    const src = read(p);
    const all = src.match(/className="track"/g) ?? [];
    const hidden = src.match(/className="track" aria-hidden="true"/g) ?? [];
    assert.ok(all.length > 0, p);
    assert.equal(hidden.length, all.length, p + ": " + hidden.length + "/" + all.length + " hidden");
  }
});

test("fuel table headers declare column scope", () => {
  const src = read("sites-v23/app/garage.tsx");
  // The fuel log is the only data table; without scope="col" screen readers
  // cannot associate each cell (km/L etc.) with its column header.
  assert.match(src, /<th key=\{a\} scope="col">\{a\}<\/th>/);
  assert.doesNotMatch(src, /<th key=\{a\}>\{a\}<\/th>/);
});

test("map zoom output names the current scale", () => {
  const src = read("sites-v23/app/map-camera-view.tsx");
  // The zoom readout is a bare "1.4x" output; without a label screen readers
  // announce the number with no context for what it measures.
  assert.match(src, /<output aria-label=\{\(ja\?"現在の拡大率 ":"当前缩放 "\)\+view\.scale\.toFixed\(1\)\+\(ja\?"倍":"×"\)\}>/);
  assert.doesNotMatch(src, /<output>\{view\.scale\.toFixed\(1\)\}×<\/output>/);
});

test("room calendar svg label names the calendar, not just the date", () => {
  const src = read("sites-v23/app/room-art-layer.tsx");
  // The wall calendar ink svg is labelled with the bare ISO date; without a
  // noun screen readers announce a date with no context for what it is.
  assert.match(src, /<svg role="img" aria-label=\{\(ja\?"カレンダー ":"挂历 "\)\+today\}/);
  assert.doesNotMatch(src, /aria-label=\{today\}/);
});

test("fuel chart bars announce odometer and km/L per bar", () => {
  const src = read("sites-v23/app/collection.tsx");
  // Each bar only shows a bare km/L value above and odometer below; without
  // a chart label screen readers read the numbers with no pairing or unit.
  assert.match(src, /<div className="bars" role="img" aria-label=\{l\("油耗走势：","燃費推移："\)\+data\.map\(\(\{km,x\}\)=>km\+" km "\+x\.toFixed\(2\)\+" km\/L"\)\.join\(", "\)\}>/);
  assert.doesNotMatch(src, /<h3>\{l\("油耗走势","燃費推移"\)\}<em>km\/L<\/em><\/h3><div className="bars">/);
});

test("attached record photo preview has alt text, not empty", () => {
  const src = read("sites-v23/app/collection.tsx");
  // The preview next to the unlink button is the only sign a photo is
  // attached; alt="" hides that from screen readers entirely.
  assert.match(src, /className="album" src=\{"\/media\?id="\+t\.next\} alt=\{l\("已关联的照片","関連付けた写真"\)\}\/><button type="button" onClick=\{\(\)=>change\(\{next:""\}\)\}>/);
});

test("year xp bars are decorative; the text line below carries the data", () => {
  const src = read("sites-v23/app/life.tsx");
  // The bars only show bare month numbers; the <small> line right below
  // already lists each nonzero month with its EXP, so the bars must not
  // be read out as a stray run of numbers before that text.
  assert.match(src, /<h3>\{l\("经验变化","経験値の推移"\)\}<\/h3><div className="bars" aria-hidden="true">/);
  assert.match(src, /xp\.map\(\(x,i\)=>x\?\(i\+1\)\+"月 \+"\+x\+" EXP":""\)/);
});

test("vehicle view toggle exposes pressed state like ignition", () => {
  const src = read("sites-v23/app/Street.tsx");
  // The view button flips left/right and shows the current side, but unlike
  // the ignition toggle beside it, it never announces its pressed state.
  assert.match(src, /<button type="button" className="line" aria-pressed=\{left\} onClick=\{\(\)=>\{Park\(false\);L\(!left\)\}\}>/);
});

test("home ambient and entrance motion respect reduced-motion", () => {
  const src = read("sites-v23/app/a11y.css");
  // Scenery sky/mist, the passing plane and falling petals/rain run on the
  // in-app motion flag alone; unlike the music disc, companion and angel
  // rules they have no system reduced-motion override, and the page/dialog
  // entrance animations are likewise uncovered (only slide variants are).
  assert.match(src, /@media\(prefers-reduced-motion:reduce\)\{\.move \.sky,\.move \.sky:after,main,dialog\[open\]\{animation:none!important\}\.flight,\.fx\{display:none\}\}/);
});

test("external weather link announces it opens a new window", () => {
  const src = read("sites-v23/app/collection.tsx");
  // The Open-Meteo credit link is the only target=_blank link in the queue;
  // it opens a new window with no warning in its accessible name, so a
  // screen-reader user is moved without being told. Name starts with the
  // visible text to keep label-in-name intact.
  assert.match(src, /<a href="https:\/\/open-meteo\.com\/" target="_blank" rel="noreferrer" aria-label=\{l\("Open-Meteo（在新窗口打开）","Open-Meteo（新しいウィンドウで開く）"\)\}>Open-Meteo<\/a>/);
});
