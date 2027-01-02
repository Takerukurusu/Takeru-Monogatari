import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const room = readFileSync(new URL("../sites-v23/app/home-room.tsx", import.meta.url), "utf8");
const page = readFileSync(new URL("../sites-v23/app/page.tsx", import.meta.url), "utf8");
const widgets = readFileSync(new URL("../sites-v23/app/page-widgets.tsx", import.meta.url), "utf8");
const world = readFileSync(new URL("../sites-v23/app/World.tsx", import.meta.url), "utf8");
const language = readFileSync(new URL("../sites-v23/app/language.ts", import.meta.url), "utf8");
const hub = readFileSync(new URL("../sites-v23/app/narita-hub.tsx", import.meta.url), "utf8");

test("room dialog announces itself, focus enters and returns to the entry button", () => {
  // Opening the room must not strand keyboard/screen-reader users: the entry
  // button says it opens a dialog, focus lands on the back button inside, and
  // closing returns focus to the entry button instead of the page top.
  assert.match(room, /<button ref=\{entryRef\} type="button" className="roomEntry" aria-haspopup="dialog" aria-expanded=\{shown\}/);
  assert.match(room, /const close=\(\)=>\{Show\(false\);requestAnimationFrame\(\(\)=>entryRef\.current\?\.focus\(\)\)\}/);
  assert.match(room, /onClose=\{close\}/);
  assert.match(room, /const backRef=useRef<HTMLButtonElement>\(null\)/);
  assert.match(room, /if\(el&&!el\.open\)\{el\.showModal\(\);backRef\.current\?\.focus\(\)\}/);
  assert.match(room, /<button ref=\{backRef\} type="button" className="gold" onClick=\{onClose\}>/);
});

test("edit/report dialog is named by its heading and focus never lands on close first", () => {
  // The main edit/report <dialog> had no accessible name, and without a
  // data-quick-focus field native showModal put focus on the close (X) button.
  // Name it from the visible heading, fall back to the first field, and
  // restore focus to whatever opened it when it closes.
  assert.match(page, /<dialog ref=\{modal\} aria-labelledby="edit-dialog-title" onCancel=/);
  assert.match(page, /<h3 id="edit-dialog-title">/);
  assert.match(page, /useModalFocus\(modal,modalOpen\)/);
  assert.match(widgets, /export function useModalFocus/);
  assert.match(widgets, /opener\.current=document\.activeElement instanceof HTMLElement\?document\.activeElement:null/);
  assert.match(widgets, /querySelector<HTMLElement>\('\[data-quick-focus="true"\],input,select,textarea'\)\?\.focus\(\)/);
  assert.match(widgets, /else\{modal\.current\?\.close\(\);opener\.current\?\.focus\(\);opener\.current=null\}/);
  assert.match(page, /<button type="button" aria-label=\{l\("关闭","閉じる"\)\} onClick=\{\(\)=>close\(\)\}>/);
});

test("choosing a companion returns focus to the picker toggle instead of dropping it", () => {
  // The picker chips unmount as soon as a companion is chosen (or brought
  // home), so the focused chip disappears and keyboard/screen-reader focus
  // falls back to the page top inside the modal room. Hand focus back to
  // the "伙伴跟随" toggle, which stays mounted.
  assert.match(room, /const pickerRef=useRef<HTMLButtonElement>\(null\)/);
  assert.match(room, /const choose=\(id:CompanionId\)=>\{stop\(\);Pet\(null\);dispatchCompanion\(\{kind:"take",id\}\);Picker\(false\);pickerRef\.current\?\.focus\(\)\}/);
  assert.match(room, /const returnHome=\(\)=>\{stop\(\);Pet\(null\);dispatchCompanion\(\{kind:"return"\}\);Picker\(false\);pickerRef\.current\?\.focus\(\)\}/);
  assert.match(room, /<button ref=\{pickerRef\} type="button" className="gold" aria-expanded=\{picker\} aria-controls="room-picker" onClick=\{\(\)=>Picker\(v=>!v\)\}>/);
});

test("bottom navigation names itself and announces the current page", () => {
  // The main bottom nav marked the current page only with the visual "on"
  // class, so screen-reader users heard five plain buttons with no hint
  // which page they were on, and the nav landmark itself was unnamed.
  // The nav lives in page-widgets.tsx: page.tsx is under a shrink-only
  // size ratchet (#95), so the labelled nav is split out instead of
  // growing page.tsx past its budget.
  assert.match(widgets, /export function BottomNav/);
  assert.match(widgets, /<nav aria-label=\{l\("主导航","メインナビ"\)\}>/);
  assert.match(widgets, /<button className=\{view===i\?"on":""\} aria-current=\{view===i\?"page":undefined\} key=\{i\} onClick=\{\(\)=>go\(i\)\}>/);
  assert.match(page, /\{!selected\.length&&<BottomNav view=\{view\} go=\{go\} l=\{l\}\/>\}/);
});

test("away tabby button says why it is disabled, like the visitor button", () => {
  // When Motuan is out, his pet button is disabled and relabelled
  // "墨团正在同行", so the reason is visible and read out. The tabby
  // button was only greyed out and still said "摸摸…", leaving keyboard
  // and screen-reader users with a dead-looking button and no reason.
  assert.match(room, /disabled=\{!tabbyHome\} onClick=\{\(\)=>petCat\("tabby"\)\}>\{tabbyHome\?l\("摸摸"\+tabbyName,tabbyName\+"をなでる"\):l\(tabbyName\+"正在同行",tabbyName\+"は同行中"\)\}/);
});

test("away angel button stays visible disabled with reason, like the other cats", () => {
  // Motuan and the tabby keep a disabled, relabelled pet button while out,
  // but the angel button vanished entirely, so the three companions did
  // not read consistently and there was no visible reason the angel could
  // not be petted. Keep the button mounted, disabled, and relabelled.
  assert.match(room, /<button type="button" className="line" disabled=\{!angelHome\} onClick=\{\(\)=>petCat\("angel"\)\}>\{angelHome\?l\("摸摸"\+angelName,angelName\+"に触れる"\):l\(angelName\+"正在同行",angelName\+"は同行中"\)\}<\/button>/);
  assert.doesNotMatch(room, /\{angelVisible&&<button/);
});

test("room dialog is named by its visible heading, like the edit dialog", () => {
  // The room dialog carried its own aria-label ("家里房间"/"自室") while the
  // visible heading says "家里 · 房间"/"家・自室", so screen-reader users
  // heard a different name from what sighted users see, and the two could
  // drift apart. Name the dialog from the heading itself.
  assert.match(room, /<dialog ref=\{ref\} id="room-dialog" className="roomHud" aria-labelledby="room-dialog-title" onCancel=/);
  assert.match(room, /<h2 id="room-dialog-title">\{l\("家里 · 房间","家・自室"\)\}<\/h2>/);
  assert.doesNotMatch(room, /className="roomHud" aria-label=/);
});

test("settings toggles announce pressed state, not only ON/OFF text", () => {
  // Street cast, scene animation, key sound and device alerts showed
  // ON/OFF only as visible text, so screen-reader users heard plain
  // buttons with no on/off state. One shared ToggleLine in
  // page-widgets.tsx carries aria-pressed (page.tsx is under a
  // shrink-only size ratchet, #95); language chips announce the
  // selected language the same way.
  assert.match(widgets, /export function ToggleLine/);
  assert.match(widgets, /<button type="button" className="line" aria-pressed=\{on\} onClick=\{onClick\}>\{children\}<em>\{on\?"ON":"OFF"\}<\/em><\/button>/);
  assert.match(page, /<ToggleLine on=\{opts\.sprites\} onClick=\{\(\)=>set\(\{sprites:!opts\.sprites\}\)\}>/);
  assert.match(page, /<ToggleLine key=\{k\} on=\{opts\[k\]\} onClick=/);
  assert.match(page, /<ToggleLine on=\{opts\.alerts\} onClick=\{toggleAlerts\}>/);
  assert.match(page, /<Pick c="chosen" key=\{i\} on=\{lang===i\}/);
});

test("selected tabs and chips announce pressed state, not only colour", () => {
  // Quest tabs, filter chips, growth-focus chips and history tabs marked
  // the current choice only with the visual "on"/"chosen" class, so
  // screen-reader users heard plain buttons with no selected state.
  // One shared Pick in page-widgets.tsx carries aria-pressed (page.tsx
  // is under a shrink-only size ratchet, #95); the equipped sub-title
  // and the history amount toggle announce their state the same way.
  assert.match(widgets, /export function Pick/);
  assert.match(widgets, /<button type="button" className=\{on\?c:""\} aria-pressed=\{on\} aria-expanded=\{expanded\} aria-controls=\{controls\} onClick=\{onClick\}>\{children\}<\/button>/);
  assert.match(page, /<Pick on=\{!drawer&&!more\} onClick=\{\(\)=>\{G\(false\);More\(false\)\}\}>/);
  assert.match(page, /<Pick on=\{more\} onClick=\{\(\)=>\{go\(1\);More\(true\)\}\}>/);
  assert.match(page, /<Pick on=\{!!\(drawer\|\|f\|\|cat\|\|st\|\|q\)\} expanded=\{drawer\} controls="quest-filters" onClick=\{\(\)=>\{G\(!drawer\);More\(false\)\}\}>/);
  assert.match(page, /filters\.map\(\(v,i\)=><Pick c="chosen" key=\{i\} on=\{f===i\} onClick=\{\(\)=>F\(i\)\}>\{v\}<\/Pick>\)/);
  assert.match(page, /return <Pick c="chosen" key=\{k\} on=\{active\} onClick=/);
  assert.match(page, /\.map\(\(x,i\)=><Pick key=\{x\} on=\{hist===i\} onClick=\{\(\)=>\{Hist\(i\);Limit\(30\);HistoryPageNo\(0\)\}\}>\{x\}<\/Pick>\)/);
  assert.match(page, /<button key=\{t\.id\} className="line" aria-pressed=\{subEquipped\(profile\.note,v\)\} onClick=/);
  assert.match(page, /<button className="add" aria-pressed=\{reveal\} onClick=\{\(\)=>Z\(!reveal\)\}>/);
});

test("toast and saving notice are announced, not only shown briefly", () => {
  // The toast (save result) and the companion "saving / reviewing"
  // notice appear visually for a few seconds with no live region, so
  // screen-reader users never hear whether a save landed. Both carry
  // role="status" (polite live region). Language chips reuse the
  // shared Pick instead of a hand-rolled pressed button, which also
  // keeps page.tsx under its shrink-only ratchet (#95).
  assert.match(page, /\{toast&&<div key=\{noticeN\} className="toast" role="status">\{toast\}<\/div>\}/);
  assert.match(page, /<small role="status">\{busy\?l\(companionName\+"保存中…"/);
  assert.match(page, /<Pick c="chosen" key=\{i\} on=\{lang===i\} onClick=\{\(\)=>set\(\{lang:i\}\)\}>\{s\}<\/Pick>/);
});

test("reward celebration and save error are announced", () => {
  // The reward box (EXP / LEVEL UP) shows for ~2.4s and the save-error
  // paragraph appears inside the dialog, both with no live region, so
  // screen-reader users hear neither the settlement nor the failure.
  // Reward is polite (role="status", like the toast); the error is
  // assertive (role="alert", like the uncertain-save notice). The
  // decorative progress track is hidden from assistive tech because
  // the Lv/EXP text next to it already carries the numbers.
  assert.match(page, /\{rewardFx&&<div key=\{noticeN\} role="status" className=/);
  assert.match(page, /<div className="track" aria-hidden style=\{\{width:"60%"\}\}>/);
  assert.match(widgets, /err\?<p className="danger" role="alert">/);
  assert.match(page, /<SaveError err=\{err\} edit=\{!!edit\} busy=\{busy\} recheck=\{recheck\} l=\{l\}\/>/);
});

test("collision, discard and review warnings are announced", () => {
  // Inside the edit dialog, the field-collision chooser, the
  // discard-unsaved-changes confirmation and the "review merged
  // content" prompt replace/appear next to the form with no live
  // region, so screen-reader users hear neither that saving needs a
  // decision nor why. All three carry role="alert" on their message
  // paragraph (like the save error), leaving the choice buttons as
  // plain reachable buttons outside the alert.
  assert.match(page, /<Warn><p role="alert">\{l\("两端改了相同字段/);
  assert.match(page, /<Warn><p role="alert">\{l\("还有未保存的修改/);
  assert.match(widgets, /export function Warn/);
  assert.match(widgets, /<div className="warning">\{children\}<\/div>/);
  assert.match(widgets, /err==="review"\?<p role="alert">\{l\("请核对合并后的内容/);
});

test("volume sliders announce percent, not a bare number", () => {
  // The three volume sliders (ambient, engine, key tap) show "· NN%"
  // visually, but a native range input announces only the raw number,
  // so screen-reader users hear "30" with no unit and cannot tell it
  // is a percentage of a capped maximum. The shared Vol slider carries
  // aria-valuetext with the percent; page.tsx uses it for all three.
  assert.match(widgets, /export function Vol/);
  assert.match(widgets, /aria-valuetext=\{value\+"%"\}/);
  assert.match(page, /<Vol key=\{k\}/);
  assert.match(page, /<Vol label=\{l\("按键音量","音量"\)\}/);
  assert.doesNotMatch(page, /type="range"/);
});

test("batch bar cancel label follows the selected language", () => {
  // Every other label goes through l(zh, ja); the batch-selection bar's
  // cancel button hardcoded Chinese, so Japanese mode still showed 取消
  // next to the localized 批量操作/一括操作 button.
  assert.match(widgets, /<div className="batch"><button onClick=\{onCancel\}>\{l\("取消","キャンセル"\)\}<\/button>/);
  assert.match(page, /<BatchBar count=\{selected\.length\}/);
  assert.doesNotMatch(page, /\{"取消"\}/);
});

test("decorative art inside named buttons is not announced twice", () => {
  // The top brand button, opening splash and wardrobe outfit buttons are
  // already named by aria-label / visible text. Their title image, seal
  // and outfit sprites are decoration: a non-empty alt, a nested
  // role="img" label or an unhidden sprite span makes screen readers
  // announce the artwork again inside the button (crest.svg elsewhere
  // already uses alt="", Kitty/titleArt already use aria-hidden).
  assert.match(page, /aria-label=\{l\("返回猛物语主场景","メインシーンに戻る"\)\}><SiteImage[^>]*src="\/takeru-title\.webp" alt=""\/>/);
  assert.doesNotMatch(page, /src="\/takeru-title\.webp" alt="猛物語"/);
  assert.match(world, /<span className="signature">Takeru Monogatari<b aria-hidden="true"\/><\/span>/);
  assert.doesNotMatch(world, /<b role="img" aria-label="来栖"\/>/);
  assert.match(world, /key=\{i\} aria-pressed=\{selected===i\} onClick=\{\(\)=>set\(i\)\}><span aria-hidden="true" style=\{dress\(i\)\}\/>/);
  assert.match(world, /aria-pressed=\{selected===MEMORY_OUTFIT\} onClick=\{\(\)=>set\(MEMORY_OUTFIT\)\}><span aria-hidden="true" style=\{dress\(MEMORY_OUTFIT\)\}\/>/);
});

test("album progress bar is decorative next to its count heading", () => {
  // The album section heading already announces "{count} / 12" as text.
  // The visual track under it carries no extra information, so like the
  // reward-celebration track it must be hidden from screen readers
  // instead of surfacing as an unlabelled generic element.
  assert.match(page, /<em>\{count\} \/ 12<\/em><\/h3><div className="track" aria-hidden><i style=\{\{width:count\/12\*100\+"%"\}\}\/><\/div>/);
  assert.doesNotMatch(page, /<div className="track"><i/);
});

test("room disclosure toggles name the panel they expand", () => {
  // The memorial corner, companion picker and rest area toggles announced
  // expanded/collapsed but not which panel they control, so screen-reader
  // users could not jump from the toggle to the content it reveals.
  assert.match(room, /onClick=\{toggleMemorial\} aria-expanded=\{corner\} aria-controls="room-memorial"/);
  assert.match(room, /\{corner&&<section id="room-memorial">/);
  assert.match(room, /aria-expanded=\{picker\} aria-controls="room-picker" onClick=/);
  assert.match(room, /\{picker&&<div id="room-picker">/);
  assert.match(room, /aria-expanded=\{rest\} aria-controls="room-rest" onClick=\{restNow\}/);
  assert.match(room, /\{rest&&<div id="room-rest">\{quick\.evening\(onClose\)\}<\/div>\}/);
});

test("quest filter toggle announces the panel it expands, not only pressed", () => {
  // The quest filter Pick announced aria-pressed whenever the drawer was
  // open OR any filter was set, so pressed=true could mean "panel open",
  // "filter active, panel closed", or both, with no way to tell. Give the
  // shared Pick optional expanded/controls (omitted when undefined, so
  // plain chips are unchanged) and point the filter toggle at its panel.
  // page.tsx is under a shrink-only ratchet (#95), so the pure fieldLabel
  // helper moves to page-widgets.tsx to pay for the new attributes.
  assert.match(widgets, /expanded\?:boolean,controls\?:string/);
  assert.match(widgets, /aria-pressed=\{on\} aria-expanded=\{expanded\} aria-controls=\{controls\}/);
  assert.match(page, /<Pick on=\{!!\(drawer\|\|f\|\|cat\|\|st\|\|q\)\} expanded=\{drawer\} controls="quest-filters" onClick=/);
  assert.match(page, /\{drawer&&<section id="quest-filters">/);
  assert.match(widgets, /export function fieldLabel\(key:keyof Task,ja:boolean,study:boolean\)/);
  assert.doesNotMatch(page, /function fieldLabel/);
});

test("scene-time and rank selects announce their visible label, not JST/RANK", () => {
  // Both selects sit inside a visible <label> （时间 / 难度·仅分类）, but the
  // hardcoded aria-label="JST" / "RANK" on the shared Select overrides the
  // wrapping label, so screen readers heard only "JST" / "RANK" with no
  // hint what the control changes. Localize both to match the visible
  // text. page.tsx is under a shrink-only ratchet (#95), so the pure
  // readings constant moves to page-widgets.tsx to pay for the labels.
  assert.doesNotMatch(page, /label="JST"/);
  assert.doesNotMatch(page, /label="RANK"/);
  assert.match(page, /label=\{l\("时间","時間帯"\)\}/);
  assert.match(page, /label=\{l\("难度","難度"\)\}/);
  assert.match(widgets, /export const readings=\["","クエスト"/);
  assert.doesNotMatch(page, /const readings=/);
});

test("remaining selects announce what they change, not a section name", () => {
  // Four selects still announced a vague or mismatched name: the scene
  // effect select sits under visible 环境特效 but said 环境/天候, the
  // achievement-kind select under 成就类型 said 类型, and the garage-kind
  // and year selects announced only their section （车库 / 年度回顾）, so
  // screen-reader users could not tell what choosing an option changes.
  // Name each after its visible label or purpose. page.tsx is under a
  // shrink-only ratchet (#95), so the pure default-options constant moves
  // to page-widgets.tsx to pay for the longer labels.
  assert.match(page, /label=\{l\("环境特效","エフェクト"\)\}/);
  assert.doesNotMatch(page, /label=\{l\("环境","天候"\)\}/);
  assert.match(page, /<Select label=\{l\("成就类型","実績の種類"\)\}/);
  assert.match(page, /label=\{l\("车库记录类型","ガレージ記録の種類"\)\}/);
  assert.doesNotMatch(page, /label=\{menu\[6\]\}/);
  assert.match(page, /label=\{l\("年份","年度"\)\}/);
  assert.doesNotMatch(page, /label=\{menu\[12\]\}/);
  assert.match(widgets, /export const def=\{palette:0,wear:7/);
  assert.doesNotMatch(page, /const def=/);
});

test("room entry button names the dialog it controls", () => {
  // The room entry button announced only that it opens a dialog
  // (aria-haspopup/expanded), not which one, and the room dialog had no
  // id to point at, unlike the room panels and vehicle menu which carry
  // aria-controls. Give the dialog an id and point the entry button at it.
  assert.match(room, /<dialog ref=\{ref\} id="room-dialog" className="roomHud" aria-labelledby="room-dialog-title"/);
  assert.match(room, /aria-haspopup="dialog" aria-expanded=\{shown\} aria-controls="room-dialog" onClick=\{\(\)=>Show\(true\)\}/);
});

test("search and quick-record triggers announce they open a dialog", () => {
  // GlobalSearch and QuickEntryPanel are both role="dialog" aria-modal,
  // and the room/vehicle triggers already announce aria-haspopup="dialog",
  // but the two global-search buttons and the quick-record button did not,
  // so screen-reader users got no warning a modal was about to open.
  // page.tsx is under a shrink-only ratchet (#95), so the pure Japanese
  // quest-kind labels move to page-widgets.tsx to pay for the attributes.
  assert.match(page, /<button id="searchKey" aria-haspopup="dialog" aria-label=\{l\("全局搜索","全体検索"\)\} onClick=\{\(\)=>SearchOpen\(true\)\}>/);
  assert.match(page, /<button id="searchKey" className="barSearch" aria-haspopup="dialog" aria-label=\{l\("全局搜索","全体検索"\)\} onClick=\{\(\)=>SearchOpen\(true\)\}>/);
  assert.match(page, /<button id="quickKey" className="fastEntry" aria-haspopup="dialog" aria-label=\{l\("快速记录与近期安排","記録と予定"\)\} onClick=\{\(\)=>Quick\(true\)\}>/);
  assert.match(widgets, /export const jaKinds=\["メイン","デイリー","ウィークリー","サブ","期間限定","発生待ち","計画","中止"\]/);
  assert.match(page, /const kinds=ja\?jaKinds:groups/);
  assert.doesNotMatch(page, /const kinds=ja\?\[/);
});

test("batch-operation trigger announces it opens a dialog", () => {
  // The batch bar button sets report=true, which opens the same native
  // <dialog> as task editing, but unlike the search/quick/room/vehicle
  // triggers it did not announce aria-haspopup="dialog". page.tsx is
  // under a shrink-only ratchet (#95), so two pure lookup tables (view
  // sub-index and section-to-menu index) move to page-widgets.tsx.
  assert.match(widgets, /<button className="gold" aria-haspopup="dialog" onClick=\{onOpen\}>/);
  assert.match(page, /onOpen=\{\(\)=>\{H\(""\)\;lock\.current=true\;Y\(true\)\}\}/);
  assert.match(widgets, /export const subs=\[0,0,1,2,3,4,7,-1,-1,6,5,-1,-1,-1,15\]/);
  assert.match(page, /const sub=subs\[view\]/);
  assert.match(widgets, /export const sect=\[1,2,3,4,5,10,9,6,2,13,3,6,10,1,13,14,6\]/);
  assert.match(page, /menu\[sectAt\(edit\.section\)\]/);
});

test("task and record triggers announce they open the edit dialog", () => {
  // Search/quick-record/batch triggers already announce the dialog, but
  // the everyday entries into the same edit <dialog> did not: focus
  // mission, quest row, agenda row, record card, album tracklist,
  // history "open latest", and the bar add button (only when it adds;
  // the home branch is plain navigation). Conditional triggers only
  // claim a dialog on the branch that actually opens one.
  assert.match(page, /<button className="grow" aria-haspopup=\{mission\?"dialog":undefined\} onClick=\{\(\)=>mission\?open\(mission\):go\(1\)\}>/);
  assert.match(page, /<button className="fill" aria-haspopup="dialog" onClick=\{\(\)=>open\(t\)\}>/);
  assert.match(page, /<button className="line" aria-haspopup="dialog" key=\{t\.id\+i\} onClick=\{\(\)=>open\(t\)\}>/);
  assert.match(page, /<button className="line" aria-haspopup="dialog" onClick=\{\(\)=>open\(t\)\}>/);
  assert.match(page, /<button className="tracklist" aria-haspopup="dialog" onClick=\{\(\)=>open\(rows\[1\]\)\}>/);
  assert.match(page, /<button className="add" aria-haspopup="dialog" onClick=\{\(\)=>open\(at\(t\.id\)\)\}>/);
  assert.match(page, /<button aria-haspopup=\{sub>=0\?"dialog":undefined\} aria-label=\{sub>=0\?l\("新增","追加"\):menu\[0\]\} onClick=\{\(\)=>sub>=0\?add\(\):go\(0\)\}>/);
});

test("menu/filter label tables live in page-widgets, section lookup not duplicated", () => {
  // #95 shrink-only ratchet: the bilingual menu (15 views) and quest
  // filter (7 states) label tables are pure constants, so they move to
  // page-widgets.tsx like jaCats/jaState/jaAction before them, with the
  // exact same wording and order. The global-search section label also
  // still carried an inline copy of the sect lookup table; it must use
  // the shared sect so the two cannot drift apart.
  assert.match(widgets, /export const menuZh=\["主界面","任务大厅","角色","资产","成就","档案","车库","设置","历史记录","音乐创作","关系图鉴","探索","年度回顾","存档中心","回忆录"\]/);
  assert.match(widgets, /export const menuJa=\["ホーム","クエスト","キャラクター","所持品","実績","記録","ガレージ","設定","履歴","音楽","人物図鑑","探索","年間記録","セーブ","思い出"\]/);
  assert.match(widgets, /export const filtersZh=\["全部","近期","即将到期","需我处理","逾期","已完成","已归档"\]/);
  assert.match(widgets, /export const filtersJa=\["すべて","直近","期限間近","要対応","期限超過","クリア","保管済み"\]/);
  assert.match(page, /const menu=ja\?menuJa:menuZh/);
  assert.match(page, /const filters=ja\?filtersJa:filtersZh/);
  assert.doesNotMatch(page, /主界面 任务大厅/);
  assert.match(page, /sectionLabel=\{t=>menu\[sectAt\(t\.section\)\]\}/);
  assert.doesNotMatch(page, /\[1,2,3,4,5,10,9,6,2,13,3,6,10,1,13,14,6\]\[t\.section\]/);
});

test("growth-focus label tables live in page-widgets, not duplicated inline", () => {
  // #95 shrink-only ratchet: the 9 growth-focus direction pairs were
  // written twice in page.tsx (once for display, once hard-coded zh for
  // the saved note), so editing one copy would silently desync the
  // label from the stored value. They move to page-widgets.tsx like
  // menuZh/filtersZh before them, same wording and order; display picks
  // by language, the saved note keeps using the zh table.
  assert.match(widgets, /export const focusZh=\["听力\/口语","面试\/实务","预算\/结余","自理\/安居","构思\/完成","沟通\/协作","阅读\/应用","耐力\/力量","手续\/定居"\]/);
  assert.match(widgets, /export const focusJa=\["聴解\/会話","面接\/実務","予算\/貯蓄","自立\/住居","構想\/完成","対話\/協力","読書\/応用","持久力\/筋力","手続\/定住"\]/);
  assert.match(page, /\(ja\?focusJa:focusZh\)\[i\]\.split\("\/"\)/);
  assert.match(page, /note:active\?"":focusZh\[i\]\.split\("\/"\)\[k\]/);
  assert.doesNotMatch(page, /听力\/口语 面试\/实务/);
});

test("achievement rank letters live in page-widgets, not repeated inline", () => {
  // #95 shrink-only ratchet: the achievement difficulty rank table
  // (D/C/B/A/S/SS) was written four times in page.tsx (twice for the
  // index lookup, once lower-case for the saved code, once with an
  // em-dash for the select items) and the index expression itself was
  // computed twice. One shared table plus rankIndex/rankCode helpers in
  // page-widgets.tsx keep the exact same letters, order and fallback:
  // an unrecognised code still shows the em-dash item (index 0), and
  // picking a rank still saves "rank-<lower>-<8 hex chars>".
  assert.match(widgets, /export const rankLetters=\["","D","C","B","A","S","SS"\]/);
  assert.match(widgets, /export const rankItems=rankLetters\.map\(\(s,i\)=>i\?s:"—"\)/);
  assert.match(widgets, /export function rankIndex\(code:unknown\)\{const i=typeof code==="string"\?rankLetters\.indexOf\(code\.replace\(\/\^rank-\(\[a-z\]\+\)-\.\*\/,"\$1"\)\.toUpperCase\(\)\):-1;return i<0\?0:i\}/);
  assert.match(widgets, /export function rankCode\(x:number\)\{return indexChoice\(x,rankLetters\.length\)\?"rank-"\+rankLetters\[x\]\.toLowerCase\(\)\+"-"\+crypto\.randomUUID\(\)\.slice\(0,8\):""\}/);
  assert.match(page, /v=\{rankIndex\(t\.code\)\} set=\{x=>change\(\{code:rankCode\(x\)\}\)\} items=\{rankItems\}/);
  assert.doesNotMatch(page, /\["","D","C","B","A","S","SS"\]/);
  assert.doesNotMatch(page, /\["","d","c","b","a","s","ss"\]/);
});

test("language names live in page-widgets, not repeated inline", () => {
  // #95 shrink-only ratchet: the three language names were written
  // twice on the same settings line in page.tsx (once for the current
  // value in the summary, once for the picker chips), so renaming one
  // copy would desync the summary from the choices. One shared table
  // in page-widgets.tsx keeps the exact same names and order, so the
  // saved opts.lang index still means the same language.
  assert.match(widgets, /export const langNames=\["中文","日本語","日本語＋中文"\]/);
  assert.match(page, /<em>\{langNames\[lang\]\}<\/em>/);
  assert.match(page, /\{langNames\.map\(\(s,i\)=><Pick c="chosen"/);
  assert.doesNotMatch(page, /\["中文","日本語","日本語＋中文"\]/);
});

test("corrupted saved language falls back to Chinese, never blank", () => {
  // opts come from localStorage unvalidated: a legacy/corrupt lang (9,
  // "x", null) made the settings summary blank, left every language
  // chip unpressed, and ja/study disagreed with the label. Normalize
  // once in page-widgets, like the wardrobe choice: only 1/2 survive,
  // everything else is Chinese (0), the def default.
  assert.match(widgets, /export function langChoice\(v:unknown\)\{return v===1\|\|v===2\?v:0\}/);
  assert.match(page, /const \{motion,sound\}=opts,lang=langChoice\(opts\.lang\),ja=lang>0,study=lang===2/);
  assert.match(page, /on=\{lang===i\}/);
  assert.doesNotMatch(page, /opts\.lang===i/);
  assert.doesNotMatch(page, /langNames\[opts\.lang\]/);
});

test("scene theme/effect names live in page-widgets, not split inline", () => {
  // #95 ratchet payment for the language normalization above: the two
  // settings selects built their items by splitting a space-joined
  // zh/ja string inline. Shared tables keep the exact names/order, so
  // saved opts.theme/opts.weather indexes keep their meaning.
  assert.match(widgets, /export const themeZh=\["东京时间","黎明·住宅区","白昼·机场","黄昏·站前","夜晚·便利店","深夜·表参道"\]/);
  assert.match(widgets, /export const themeJa=\["東京時間","朝·住宅街","昼·空港","夕·駅前","夜·コンビニ","深夜·表参道"\]/);
  assert.match(widgets, /export const weatherZh=\["季节","花瓣","雨","落叶","雪","关闭"\]/);
  assert.match(widgets, /export const weatherJa=\["季節","花びら","雨","落ち葉","雪","なし"\]/);
  assert.match(page, /items=\{ja\?themeJa:themeZh\}/);
  assert.match(page, /items=\{ja\?weatherJa:weatherZh\}/);
});

test("corrupted saved theme/effect falls back to default, never blank", () => {
  // opts come from localStorage unvalidated, same as lang: a legacy/
  // corrupt theme or weather (9, "x", null, 1.5) left its settings
  // select with no matching option (blank) while the scene used the
  // raw value. Normalize once in page-widgets: only an integer index
  // inside the table survives, everything else is 0 (东京时间/季节),
  // the def default. Normal saves keep their exact meaning.
  assert.match(widgets, /export function indexChoice\(v:unknown,n:number\)\{return typeof v==="number"&&Number\.isInteger\(v\)&&v>0&&v<n\?v:0\}/);
  assert.match(page, /const theme=indexChoice\(opts\.theme,themeZh\.length\),weather=indexChoice\(opts\.weather,weatherZh\.length\)/);
  assert.match(page, /legacyTheme\(sceneOverride,theme\)/);
  assert.match(page, /sceneEffect\(\+today\.slice\(5,7\),weather,code\)/);
  assert.match(page, /v=\{theme\} set=\{theme=>set\(\{theme\}\)\}/);
  assert.match(page, /v=\{weather\} set=\{weather=>set\(\{weather,sky:false\}\)\}/);
  assert.doesNotMatch(page, /v=\{opts\.theme\}/);
  assert.doesNotMatch(page, /v=\{opts\.weather\}/);
});

test("study menu short names live in page-widgets, not repeated inline", () => {
  // #95 ratchet payment for the normalization above: the study-mode
  // short zh names under each menu button were an inline table in
  // page.tsx. One shared table keeps the exact names and order
  // (index = view, first two intentionally blank).
  assert.match(widgets, /export const menuShort=\["","","角色","资产","成就","档案","车库","设置","历史","音乐","人物","探索","年度","存档","回忆录"\]/);
  assert.match(page, /\{study&&<small>\{menuShort\[i\]\}<\/small>\}/);
  assert.doesNotMatch(page, /\["","","角色","资产"/);
});

test("corrupted saved volumes fall back or clamp, never NaN", () => {
  // opts come from localStorage unvalidated, same as lang/theme: a
  // corrupt volume/amb/motor ("x", null, NaN via 1e999, negative,
  // over-max) left its settings slider blank (Math.min(NaN,max) is
  // NaN) and fed NaN into tap/effect gains. Normalize once in
  // page-widgets: a finite number clamps into 0..max (rounded, the
  // sliders are integer), anything else is the def fallback (55 for
  // key-tap volume, 0 = silent for amb/motor). Normal saves unchanged.
  assert.match(widgets, /export function volumeChoice\(v:unknown,max:number,fallback:number\)\{return typeof v==="number"&&Number\.isFinite\(v\)\?Math\.min\(max,Math\.max\(0,Math\.round\(v\)\)\):fallback\}/);
  assert.match(page, /const volume=volumeChoice\(opts\.volume,100,55\),amb=volumeChoice\(opts\.amb,AMBIENT_VOLUME_MAX,0\),motor=volumeChoice\(opts\.motor,MOTOR_VOLUME_MAX,0\)/);
  // Raw saved values are read only by the normalization line above.
  assert.equal(page.match(/opts\.volume/g).length, 1);
  assert.equal(page.match(/opts\.amb/g).length, 1);
  assert.equal(page.match(/opts\.motor/g).length, 1);
  assert.match(page, /value=\{k==="amb"\?amb:motor\}/);
});

test("study glossary lives in page-widgets, not inline JSX", () => {
  // #95 ratchet payment for the volume normalization above: the
  // study-mode glossary paragraph was inline JSX in settings. One
  // shared node keeps the exact four terms and readings.
  assert.match(widgets, /export const studyTerms=<p>実績（じっせき）· 成就<br\/>期限（きげん）· 期限<br\/>要確認（ようかくにん）· 待确认<br\/>走行距離（そうこうきょり）· 行驶里程<\/p>/);
  assert.match(page, /\{study&&studyTerms\}/);
  assert.doesNotMatch(page, /実績（じっせき）/);
});

test("corrupted saved toggles fall back to defaults, never truthy strings", () => {
  // opts come from localStorage unvalidated, same as lang/volume: a
  // corrupt toggle ("false", 0, null) is truthy/falsy by accident --
  // "false" would switch key-tap sound and reminders ON and show ON
  // in settings. Normalize once at load in page-widgets: only a real
  // boolean survives, anything else is the def default (motion keeps
  // the prefers-reduced-motion default passed in). A non-object saved
  // value (array/number/string) is ignored instead of spread. Normal
  // saves keep their exact meaning.
  assert.match(widgets, /export function boolChoice\(v:unknown,fallback:boolean\)\{return typeof v==="boolean"\?v:fallback\}/);
  assert.match(widgets, /export function cleanOpts\(v:unknown,motion:boolean\)\{const s=\(v&&typeof v==="object"&&!Array\.isArray\(v\)\?v:\{\}\) as Partial<typeof def>;return \{\.\.\.def,\.\.\.s,motion:boolChoice\(s\.motion,motion\),sound:boolChoice\(s\.sound,def\.sound\),alerts:boolChoice\(s\.alerts,def\.alerts\),sky:boolChoice\(s\.sky,def\.sky\),sprites:boolChoice\(s\.sprites,def\.sprites\),palette:indexChoice\(s\.palette,4\)\}\}/);
  assert.match(page, /Opt\(cleanOpts\(JSON\.parse\(localStorage\.getItem\("mou5"\)\|\|"\{\}"\),!matchMedia\("\(prefers-reduced-motion: reduce\)"\)\.matches\)\)/);
  assert.doesNotMatch(page, /\.\.\.JSON\.parse\(localStorage\.getItem\("mou5"\)/);
});

test("sub-title task ids live in page-widgets, not inline", () => {
  // #95 ratchet payment for the toggle normalization above: the
  // equip-sub-title filter ids were an inline table in page.tsx.
  // One shared table keeps the exact ids and order.
  assert.match(widgets, /export const subIds=\["r3-1","r3-0","r3-3"\]/);
  assert.match(page, /subIds\.includes\(t\.id\)/);
  assert.doesNotMatch(page, /\["r3-1","r3-0","r3-3"\]/);
});

test("corrupted saved palette falls back to the default theme, never unpressed", () => {
  // Palette (visual-theme) has four themes, index 0-3, and page.tsx
  // feeds opts.palette straight into data-palette and the picker.
  // A corrupt saved value ("2", 99, null, 1.5) matched no theme CSS
  // and left every picker button unpressed with no check mark.
  // Normalize at load in cleanOpts like the toggles: only an integer
  // index inside the four themes survives, anything else is def 0.
  // This closes the last unvalidated opts field (wear/lang/theme/
  // weather/volumes/toggles already normalize at load or use).
  assert.match(widgets, /palette:indexChoice\(s\.palette,4\)/);
});

test("select with an out-of-range index shows the first item, never blank", () => {
  // Every Select is index-based, but several values come straight from
  // saved task fields (cat/status/action/kind) or a year lookup that can
  // miss (-1). An out-of-range value rendered a blank select with no
  // visible choice. Clamp inside the shared Select via indexChoice:
  // only an integer index inside items survives, anything else shows
  // item 0; picking an item still saves exactly that index.
  assert.match(widgets, /<select aria-label=\{label\} value=\{indexChoice\(v,items\.length\)\} onChange=\{e=>set\(\+e\.target\.value\)\}>/);
  assert.doesNotMatch(widgets, /<select aria-label=\{label\} value=\{v\}/);
});

test("corrupted saved rank code falls back to the em-dash, never crashes", () => {
  // t.code comes from saved/imported task data unvalidated: a non-string
  // (null/number/object) made rankIndex throw on code.replace and took
  // the whole edit dialog down. Only a real string is parsed, anything
  // else shows index 0 like an unrecognised code. rankCode likewise
  // refuses an out-of-range index instead of saving "rank-undefined-…".
  assert.match(widgets, /export function rankIndex\(code:unknown\)/);
  assert.match(widgets, /typeof code==="string"\?rankLetters\.indexOf/);
  assert.match(widgets, /export function rankCode\(x:number\)\{return indexChoice\(x,rankLetters\.length\)\?/);
});

test("collision dialog field label never crashes on an unknown field", () => {
  // collision.fields comes from the merge layer; a field name this build
  // does not know (newer save, renamed field) made fieldLabel destructure
  // undefined and took the whole collision dialog down exactly when the
  // user must resolve a conflict. Unknown keys fall back to the raw key
  // name in both languages instead of throwing.
  assert.match(widgets, /const \[cn,jp\]=labels\[key\]\?\?\[key,key\]/);
});

test("achievement rank badge never crashes on a corrupted saved code", () => {
  // The achievement list rendered the badge inline as
  // t.code.startsWith("rank-") + t.code.split("-")[1].toUpperCase():
  // a non-string saved code (null/number/object) threw during render
  // and took the whole page down, not just the edit dialog rankIndex
  // already guards. Route it through rankLabel in page-widgets: only
  // a real "rank-<letters>-…" string shows "RANK <LETTERS>", anything
  // else (including a bare "rank-") shows no badge.
  assert.match(widgets, /export function rankLabel\(code:unknown\)/);
  assert.match(widgets, /typeof code==="string"&&code\.startsWith\("rank-"\)/);
  assert.match(page, /t\.section===3&&rankLabel\(t\.code\)&&<em>\{rankLabel\(t\.code\)\}<\/em>/);
  assert.doesNotMatch(page, /t\.code\.startsWith/);
});

test("corrupted saved text fields never crash title/note rendering", () => {
  // Saved/imported task text is unvalidated: a non-string title/note
  // (null/number/object) made txt(...).split, profile.note.includes and
  // at("r6-0").note.match throw during render and take the character,
  // achievement and music pages down. Route every saved-text read
  // through textValue in page-widgets: only a real string survives,
  // anything else renders as empty text.
  assert.match(widgets, /export function textValue\(v:unknown\)\{return typeof v==="string"\?v:""\}/);
  assert.match(page, /txt=\(t:Task,k:"note"\|"next"\)=>textValue\(ja\?jp\(t,k,baseline\):t\[k\]\)/);
  assert.doesNotMatch(page, /profile\.note\.(includes|split)/);
  assert.doesNotMatch(page, /at\("r6-0"\)\.note\.match/);
  // The menu-icons table is NOT dead: card() reads icons[view] for the
  // record icon. Removing it broke typecheck (TS2552, CI run 53303146031).
  assert.match(widgets, /export const icons=\[Swords,Swords,UserRound,Backpack,Trophy,BookMarked,Bike,Settings,History,Music,Users,Compass,CalendarDays,Save,BookMarked\]/);
  assert.match(page, /const I=icons\[view\]/);
});

test("corrupted saved dates never crash the agenda sort", () => {
  // Agenda entries took t.date/t.due raw and sorted with
  // a.d.localeCompare(b.d): a non-string saved date (number/object/array
  // from an old or hand-edited save) has no localeCompare and threw
  // during render, taking the quest page down. Route both fields
  // through textValue so only real date strings reach the sort/render,
  // The calendar item builder dedups to one flatMap to pay for it (#95).
  assert.match(widgets, /\[textValue\(t\.date\),textValue\(t\.due\)\]\.map\(\(d,i\)=>\(\{t,d,i\}\)\)/);
  assert.match(page, /calDates\(t\)\.flatMap\(\(d,i\)=>d\?\[\{t,d,due:!!i\}\]:\[\]\)/);
  assert.doesNotMatch(page, /\[t\.date,t\.due\]\.map/);
});

test("corrupted saved dates/text never crash raw history and card rendering", () => {
  // History, slot and card views rendered saved fields raw ({a.date},
  // {sync.date}, {t.note}...): an object/array value from an old or
  // hand-edited save is not a valid React child and threw during
  // render, taking the history/save pages down. Route every raw
  // saved-text render through textValue; the duplicated Tokyo stamp
  // formatter dedups to one helper to pay for it (#95).
  assert.doesNotMatch(page, /\{a\.date\} \{a\.due\}/);
  assert.doesNotMatch(page, /\{sync\.date\}/);
  assert.doesNotMatch(page, /\{t\.note\}<\/small>/);
  assert.match(page, /\{textValue\(a\.date\)\} \{textValue\(a\.due\)\}/);
  assert.match(page, /\{textValue\(sync\.date\)\}/);
  assert.doesNotMatch(page, /\{t\.title\}<\/small>/);
  assert.match(widgets, /export function stampText\(ja:boolean,d:unknown\)/);
  assert.equal((page.match(/toLocaleString/g) || []).length, 0);
});

test("corrupted saved code/title/date never crash home, study and edit views", () => {
  // Remaining raw saved-text renders: home chapter code, study-mode
  // mission title, edit-dialog category summary, baseline date heading
  // and card date rendered the saved value directly, so an object/array
  // from an old or hand-edited save threw as an invalid React child.
  // Edit inputs also took t.date/t.code raw as value, showing
  // "[object Object]" that could be saved back. Route all of them
  // through textValue; normal strings render unchanged.
  assert.doesNotMatch(page, /\{chapter\.code\|\|/);
  assert.match(page, /\{textValue\(chapter\.code\)\|\|"CHAPTER 06"\}/);
  assert.doesNotMatch(page, /\{mission\.title\}/);
  assert.match(page, /\{textValue\(mission\.title\)\}/);
  assert.doesNotMatch(page, /<summary>\{t\.code\|\|/);
  assert.match(page, /<summary>\{textValue\(t\.code\)\|\|/);
  assert.doesNotMatch(page, /\{baseline\.date\} ·/);
  assert.match(page, /\{textValue\(baseline\.date\)\} ·/);
  assert.doesNotMatch(page, /<small>\{t\.date\}<\/small>/);
  assert.doesNotMatch(page, /value=\{t\.date\}/);
  assert.doesNotMatch(page, /value=\{t\.code\}/);
  assert.match(page, /value=\{textValue\(t\.date\)\}/);
  assert.equal((page.match(/value=\{textValue\(t\.code\)\}/g) || []).length, 2);
  assert.doesNotMatch(page, /const v=t\.title\+/);
  assert.match(page, /const v=textValue\(t\.title\)\+/);
});

test("corrupted saved code/date/due never render as [object Object] in lists", () => {
  // Row meta, agenda line and history meta joined saved code/date/due
  // raw, and the edit due-date input took t.due raw as value: an
  // object/array from an old or hand-edited save rendered (or could be
  // saved back) as "[object Object]". Route them through textValue
  // like the other saved-text renders; normal strings unchanged. The
  // batch bar split to page-widgets pays the page size ratchet (#95).
  assert.doesNotMatch(page, /\[t\.code,kinds/);
  assert.match(page, /\[textValue\(t\.code\),textValue\(kinds\[t\.kind\]\)/);
  assert.doesNotMatch(page, /,t\.date,t\.due&&/);
  assert.match(page, /textValue\(t\.date\),textValue\(t\.due\)&&textValue\(t\.due\)\+l\(/);
  assert.doesNotMatch(page, /\{i\?l\("截止","期限"\):t\.code\}/);
  assert.match(page, /\{i\?l\("截止","期限"\):textValue\(t\.code\)\}/);
  assert.doesNotMatch(page, /(?<!textValue\()action\[a\.action\],a\.code,/);
  assert.match(page, /textValue\(action\[a\.action\]\),textValue\(a\.code\),/);
  assert.doesNotMatch(page, /a\.cost\+" km",a\.due\]/);
  assert.match(page, /numValue\(a\.cost\)\+" km",textValue\(a\.due\)\]/);
  assert.doesNotMatch(page, /value=\{t\.due\}/);
  assert.equal((page.match(/value=\{textValue\(t\.due\)\}/g) || []).length, 2);
  assert.match(widgets, /export function BatchBar\(/);
  assert.doesNotMatch(page, /className="batch"/);
});

test("corrupted saved xp/cost/km/litres never render as [object Object]", () => {
  // Row EXP, batch reward, history cost/km/litres joins and the
  // cost/km number inputs took saved numbers raw: an object/array/
  // NaN from an old or hand-edited save rendered "[object Object]
  // EXP" or sat in a number input ready to be saved back. Route
  // them through numValue (finite number or 0) like textValue for
  // saved text; normal numbers unchanged.
  assert.match(widgets, /export function numValue\(v:unknown\)\{return typeof v==="number"&&Number\.isFinite\(v\)\?v:0\}/);
  assert.doesNotMatch(page, /t\.xp\?\(paid/);
  assert.match(page, /numValue\(t\.xp\)\?\(paid\.has\(t\.id\)\?l\("已结算 ","精算済 "\):"\+"\)\+numValue\(t\.xp\)\+" EXP"/);
  assert.doesNotMatch(page, /recurring\(t,baseline\)\?0:t\.xp/);
  assert.match(page, /recurring\(t,baseline\)\?0:numValue\(t\.xp\)/);
  assert.doesNotMatch(page, /\[a\.km\+" km",a\.cost/);
  assert.match(page, /\[numValue\(a\.km\)\+" km",numValue\(a\.cost\)/);
  assert.doesNotMatch(page, /\[a\.km\+" km","¥"\+a\.cost,a\.litres/);
  assert.match(page, /\[numValue\(a\.km\)\+" km","¥"\+numValue\(a\.cost\),numValue\(a\.litres\)\+" L"\]/);
  assert.doesNotMatch(page, /value=\{t\.cost\}/);
  assert.doesNotMatch(page, /value=\{t\.km\}/);
  assert.doesNotMatch(page, /value=\{t\.cost\|\|""\}/);
  assert.doesNotMatch(page, /value=\{t\.km\|\|""\}/);
  assert.doesNotMatch(page, /&&!t\.cost\?"":t\.cost\}/);
  assert.match(page, /value=\{numValue\(t\.cost\)\}/);
  assert.match(page, /value=\{numValue\(t\.km\)\}/);
  assert.equal((page.match(/value=\{numValue\(t\.cost\)\|\|""\}/g) || []).length, 2);
  assert.equal((page.match(/value=\{numValue\(t\.km\)\|\|""\}/g) || []).length, 2);
});

test("remaining saved-number displays never render [object Object] or NaN", () => {
  // The edit dialog EXP line, the litres input and the n()-formatted
  // odometer/due/cost/baseline displays still took saved numbers raw,
  // unlike the row/history/input spots fixed before: a corrupted
  // object/array/NaN showed "[object Object] EXP", sat in the litres
  // input, or formatted as NaN. Route them through numValue too.
  assert.doesNotMatch(page, /:t\.xp\?"\+"\+t\.xp/);
  assert.match(page, /:numValue\(t\.xp\)\?"\+"\+numValue\(t\.xp\)\+" EXP"/);
  assert.doesNotMatch(page, /value=\{t\.litres\|\|"\"\}/);
  assert.match(page, /value=\{numValue\(t\.litres\)\|\|""\}/);
  assert.doesNotMatch(page, /n\(car\.(km|due)\)/);
  assert.equal((page.match(/n\(numValue\(car\.km\)\)/g) || []).length, 2);
  assert.equal((page.match(/n\(numValue\(car\.due\)\)/g) || []).length, 2);
  assert.doesNotMatch(page, /"¥"\+n\(a\.cost\)/);
  assert.match(page, /"¥"\+n\(numValue\(a\.cost\)\)/);
  assert.doesNotMatch(page, /\{n\(baseline\.xp\)\} EXP/);
  assert.match(page, /\{n\(numValue\(baseline\.xp\)\)\} EXP/);
});

test("cash snapshot, car date and baseline sort survive corrupted saved values", () => {
  // The cash history card formatted +t.note raw, so a non-numeric saved
  // note showed "¥NaN" once revealed; the finance car link joined
  // car.date raw ("[object Object]"); and the baseline completed list
  // sorted with b.date.localeCompare, which throws when a saved date
  // is not a string. Route all three through numValue/textValue like
  // the earlier saved-value guards; normal values render unchanged.
  assert.doesNotMatch(page, /"¥"\+n\(\+t\.note\)/);
  assert.match(page, /"¥"\+n\(numValue\(\+t\.note\)\)/);
  assert.doesNotMatch(page, /" km · "\+car\.date/);
  assert.match(page, /" km · "\+textValue\(car\.date\)/);
  assert.doesNotMatch(page, /sort\(\(a,b\)=>b\.date\.localeCompare\(a\.date\)\)/);
  assert.match(page, /sort\(\(a,b\)=>textValue\(b\.date\)\.localeCompare\(textValue\(a\.date\)\)\)/);
});

test("corrupted log award never renders [object Object] or NaN totals", () => {
  // Log award values were used raw in three spots: the history row
  // (" +"+award+" EXP"), the annual gain sum (a+(b.award||0)) and the
  // celebration rank (Math.max(best,e.award||0)). A corrupted
  // object/string award showed "[object Object] EXP", turned the
  // annual total into a string/NaN, or made the rank NaN. Route all
  // three through numValue like the earlier saved-value guards;
  // normal numeric awards render and sum unchanged.
  assert.doesNotMatch(page, /\{award\?" \+"\+award\+" EXP":""\}/);
  assert.match(page, /\{numValue\(award\)\?" \+"\+numValue\(award\)\+" EXP":""\}/);
  assert.doesNotMatch(page, /reduce\(\(a,b\)=>a\+\(b\.award\|\|0\),0\)/);
  assert.match(page, /reduce\(\(a,b\)=>a\+numValue\(b\.award\),0\)/);
  assert.doesNotMatch(page, /Math\.max\(best,e\.award\|\|0\)/);
  assert.match(page, /Math\.max\(best,numValue\(e\.award\)\)/);
});

test("corrupted edit-field text and budget date never crash the dialog", () => {
  // The edit dialog field() used the saved title/note/next raw as the
  // input value and rendered t[k] directly in study mode, so a
  // corrupted object value showed "[object Object]" in the input and
  // threw "Objects are not valid as a React child" in the small note.
  // The budget form heading also called t.date.slice raw. Route all
  // three through textValue like the earlier saved-value guards;
  // normal string values render unchanged.
  assert.doesNotMatch(page, /const v=ja&&!isMoney\?jp\(t,k,baseline\):t\[k\]/);
  assert.match(page, /const v=textValue\(ja&&!isMoney\?jp\(t,k,baseline\):t\[k\]\),o=textValue\(t\[k\]\)/);
  assert.doesNotMatch(page, /\{study&&t\[k\]&&v!==t\[k\]&&<small>\{t\[k\]\}<\/small>\}/);
  assert.match(page, /\{study&&o&&v!==o&&<small>\{o\}<\/small>\}/);
  assert.doesNotMatch(page, /\{t\.date\.slice\(0,7\)\}/);
  assert.match(page, /\{textValue\(t\.date\)\.slice\(0,7\)\}/);
});

test("corrupted task id and focus day never crash open or home", () => {
  // open() called t.id.startsWith raw; a corrupted non-string saved id
  // (the log fetch only checks the id is truthy) threw when the task was
  // tapped. The home focus card likewise called focused.day.slice raw.
  // Route both through textValue like the earlier saved-value guards;
  // normal string ids/days behave unchanged. The back-target check is
  // simplified to the equivalent integer-page form to pay for the guard
  // under the page size ratchet (#95).
  assert.doesNotMatch(page, /if\(t\.id\.startsWith\("linked-"\)/);
  assert.match(page, /const id=textValue\(t\.id\);if\(id\.startsWith\("linked-"\)&&at\(id\.slice\(7\)\)\)t=at\(id\.slice\(7\)\);/);
  assert.doesNotMatch(page, /focused\?\.day&&focused\.day\.slice\(5\)/);
  assert.match(page, /\{textValue\(focused\?\.day\)\.slice\(5\)\.replace\("-","\."\)\}/);
  assert.doesNotMatch(page, /const back=view===6\|\|view===7\|\|view===13\|\|view<=5\?0:5/);
  assert.match(page, /const back=view<=7\|\|view===13\?0:5/);
});

test("corrupted grades note never reaches growth components raw", () => {
  // The growth view passed at("r1-1").note raw as GrowthTrace current
  // and Radar grades, and gradesBefore raw from the journal, so a
  // corrupted non-string saved note reached components expecting a
  // string and could throw as a React child / on string methods.
  // Route all three through textValue like the earlier saved-value
  // guards; normal string notes pass unchanged. Equivalent Number()
  // to unary-plus simplifications pay for the guards under the page
  // size ratchet (#95).
  assert.doesNotMatch(page, /current=\{at\("r1-1"\)\.note\}/);
  assert.match(page, /current=\{textValue\(at\("r1-1"\)\.note\)\}/);
  assert.doesNotMatch(page, /grades=\{at\("r1-1"\)\.note\}/);
  assert.match(page, /grades=\{textValue\(at\("r1-1"\)\.note\)\}/);
  assert.doesNotMatch(page, /\]\.at\(-2\)\|\|"":""/);
  assert.match(page, /textValue\(\[seed\.find\(t=>t\.id==="r1-1"\)\?\.note\|\|"",\.\.\.journalForGrowth\.filter\(e=>e\.task\.id==="r1-1"\)\.map\(e=>e\.task\.note\)\]\.at\(-2\)\):""/);
});

test("corrupted log stamp never renders Invalid Date", () => {
  // History rows and the sync receipt format the saved stamp through
  // stampText, which called toLocaleString on the parsed date raw.
  // The log fetch only checks the stamp is truthy, so a corrupted
  // non-date stamp rendered the literal "Invalid Date" (plus " JST"
  // on the receipt). Guard the parse like the other saved-value
  // helpers; a real stamp formats unchanged.
  assert.doesNotMatch(widgets, /export function stampText\(ja:boolean,d:string\|number\)\{return new Date\(d\)\.toLocaleString/);
  assert.match(widgets, /export function stampText\(ja:boolean,d:unknown\)\{const t=typeof d==="string"\|\|typeof d==="number"\?new Date\(d\):null;return t&&Number\.isFinite\(t\.getTime\(\)\)\?t\.toLocaleString\(ja\?"ja-JP":"zh-CN",\{timeZone:"Asia\/Tokyo"\}\):"—"\}/);
});

test("corrupted log stamp never puts NaN year or Invalid Date in annual/hall", () => {
  // Annual years mapped every log stamp through dateJ raw, so one
  // corrupted stamp added a NaN year chip; the achievement hall's
  // fmtDate likewise rendered the literal "Invalid Date". Route both
  // (and the annual journal/gain filters) through stampDay, which
  // only accepts a parseable string/number stamp.
  assert.match(widgets, /export function stampDay\(d:unknown\)\{const t=typeof d==="string"\|\|typeof d==="number"\?new Date\(d\):null;return t&&Number\.isFinite\(t\.getTime\(\)\)\?t\.toLocaleDateString\("sv-SE",\{timeZone:"Asia\/Tokyo"\}\):""\}/);
  assert.doesNotMatch(page, /dateJ\(new Date\(e\.stamp\)\)/);
  assert.doesNotMatch(page, /fmtDate=\{stamp=>dateJ/);
  assert.match(page, /fmtDate=\{stamp=>stampDay\(stamp\)\|\|"—"\}/);
  assert.match(page, /\.\.\.log\.map\(e=>\+stampDay\(e\.stamp\)\.slice\(0,4\)\)\.filter\(Boolean\)/);
});

test("shared dateJ never renders Invalid Date for a corrupted stamp", () => {
  // Chronicle still feeds raw log stamps through dateJ(new Date(e.stamp))
  // and shows the result on memory cards, so one corrupted stamp put the
  // literal "Invalid Date" on a card. Guard dateJ itself: an unparseable
  // date formats as empty, a real date unchanged. Every other dateJ
  // caller (vault day options, page headers) gets the same protection.
  assert.match(language, /export const dateJ=\(d=new Date\(\)\)=>Number\.isFinite\(d\.getTime\(\)\)\?d\.toLocaleDateString\("sv-SE",\{timeZone:"Asia\/Tokyo"\}\):""/);
});

test("corrupted saved jp text never returns a non-string to render", () => {
  // jp() feeds task title/note/next (and profile note) straight into
  // JSX. Saved task data is unvalidated: a non-string title or
  // jTitle/jNext/jNote (object/number from a corrupted save) was
  // returned as-is, crashing render ("objects are not valid as a
  // React child") or showing "[object Object]". Only real strings
  // survive; anything else falls back to the zh text or empty.
  assert.match(language, /const v=typeof t\[k\]==="string"\?t\[k\]:""/);
  assert.match(language, /if\(typeof tr==="string"&&tr\)return tr/);
  assert.doesNotMatch(language, /const v=t\[k\]\|\|""/);
  assert.doesNotMatch(language, /if\(tr\)return tr/);
});

test("corrupted saved kind/cat/status/action never render a non-string label", () => {
  // Row/history/edit labels index shared tables with saved numeric fields
  // (kind/cat/status/action) that are unvalidated. A corrupted string
  // value like "constructor" or "__proto__" indexes the array's
  // prototype chain and returns a function/object, which crashed JSX
  // render in rows and the edit summary, and joined function source
  // into history text. Only a real string label survives (textValue);
  // a valid index still shows its label, anything else shows empty.
  assert.match(page, /textValue\(kinds\[t\.kind\]\)/);
  assert.match(page, /textValue\(labels\[t\.cat\]\)/);
  assert.match(page, /textValue\(action\[t\.action\]\)/);
  assert.match(page, /textValue\(state\[t\.status\]\)/);
  assert.match(page, /\[textValue\(state\[a\.status\]\),textValue\(labels\[a\.cat\]\),textValue\(action\[a\.action\]\),textValue\(a\.code\),textValue\(kinds\[a\.kind\]\)\]/);
  assert.doesNotMatch(page, /(?<!textValue\()kinds\[t\.kind\]/);
  assert.doesNotMatch(page, /(?<!textValue\()labels\[t\.cat\]/);
  assert.doesNotMatch(page, /(?<!textValue\()state\[t\.status\]/);
});

test("corrupted saved section never blanks search/edit dialog titles", () => {
  // Search results and the edit dialog title index sect[] with the saved
  // section field, unvalidated. A corrupted string like "constructor"
  // indexes the array prototype chain and returns a function, so
  // menu[function] was undefined and both titles rendered blank (the ??
  // fallback never fires for a function). sectAt only accepts a real
  // integer menu index from the table and falls back to the quest hall.
  assert.match(widgets, /export function sectAt\(v:unknown\)\{return indexChoice\(sect\[v as number\],15\)\|\|1\}/);
  assert.match(page, /sectionLabel=\{t=>menu\[sectAt\(t\.section\)\]\}/);
  assert.match(page, /edit&&!ord\(edit\)\?menu\[sectAt\(edit\.section\)\]/);
  assert.doesNotMatch(page, /sect\[(t|edit)\.section\]/);
});

test("corrupted saved full/priority never show a checkbox ticked", () => {
  // The garage "filled up" and quest "priority" checkboxes read the
  // saved full/priority fields directly. A corrupted truthy string
  // ("false") or object would render the box ticked even though the
  // record never said so, and saving from that state would persist
  // the lie. Only a real boolean true ticks the box.
  assert.match(page, /checked=\{t\.full===true\}/);
  assert.match(page, /checked=\{t\.priority===true\}/);
  assert.doesNotMatch(page, /checked=\{t\.(full|priority)\}/);
});

test("corrupted saved arch never hides a task as archived", () => {
  // Task lists, grouping, rows, history and the edit dialog's
  // archive/restore button all read the saved arch field for
  // truthiness. A corrupted truthy value (the string "false", an
  // object) would hide a live task as archived and offer "restore"
  // for a record that was never archived. Only a real boolean true
  // counts as archived (arc in page-widgets).
  assert.match(widgets, /export const arc=\(t:\{arch\?:unknown\}\)=>t\.arch===true/);
  assert.match(page, /!arc\(t\)/);
  assert.match(page, /arch:!arc\(t\)/);
  assert.doesNotMatch(page, /!t\.arch/);
  assert.doesNotMatch(page, /!a\.arch/);
  assert.doesNotMatch(page, /\bt\.arch\?/);
  assert.doesNotMatch(page, /\ba\.arch\?/);
  assert.doesNotMatch(page, /(?<![\w.])t\.arch(?![\w])/);
});

test("corrupted saved section never hides an ordinary task", () => {
  // Ordinary tasks carry section 0; module records carry a nonzero
  // section. The task hall, done count, history and edit form all
  // read the saved section for truthiness, so a corrupted truthy
  // value (the string "0", an object) would make a live ordinary
  // task vanish from the hall and lose its ordinary edit fields.
  // Only a real finite nonzero number is a module record (ord in
  // page-widgets); anything else is an ordinary task.
  assert.match(widgets, /export const ord=\(t:\{section\?:unknown\}\)=>numValue\(t\.section\)===0/);
  assert.match(page, /all\.filter\(t=>ord\(t\)&&/);
  assert.doesNotMatch(page, /!t\.section/);
  assert.doesNotMatch(page, /!edit\.section/);
  assert.doesNotMatch(page, /\ba\.section\?/);
  assert.doesNotMatch(page, /edit\?\.section\?/);
});

test("corrupted saved action never counts as needing handling", () => {
  // The "needs my handling" hall filter and the row's handling label
  // read the saved action field for truthiness. Action 0 means no
  // handling needed and 1/2 name the handling, but a corrupted truthy
  // value (the string "0", an object, 99) would pull a task into the
  // needs-handling list with a blank label. Only a real 1 or 2 counts
  // (act in page-widgets); anything else needs no handling.
  assert.match(widgets, /export const act=\(t:\{action\?:unknown\}\)=>t\.action===1\|\|t\.action===2/);
  assert.match(page, /soon\(t\.due\),act\(t\),delta\(t\.due\)<0/);
  assert.match(page, /t\.status!==2&&act\(t\)\?textValue\(action\[t\.action\]\)/);
  assert.doesNotMatch(page, /!!t\.action/);
  assert.doesNotMatch(page, /&&t\.action\?/);
});

test("corrupted saved status never builds a bogus badge class", () => {
  // The row status badge built its class by concatenating the saved
  // status field raw ("s"+t.status). A corrupted object status made
  // class "s[object Object]" (two stray classes) and 99/"2" made
  // unstyled s99/s2, while the label beside it already fell back to
  // empty. Only a real integer 0-3 names a badge class (stc in
  // page-widgets); anything else falls back to s0 like the select.
  assert.match(widgets, /export const stc=\(t:\{status\?:unknown\}\)=>"s"\+indexChoice\(t\.status,4\)/);
  assert.match(page, /<em className=\{stc\(t\)\}>/);
  assert.doesNotMatch(page, /"s"\+t\.status/);
});

test("album progress count never exceeds the twelve-track total", () => {
  // The music page parses "x / 12" out of the saved album note and
  // feeds x straight into the heading and the bar width. A note
  // edited or corrupted to "99 / 12" showed 99 / 12 with an 825%
  // bar overflowing its track. Clamp through albumCount in
  // page-widgets; a normal count is unchanged.
  assert.match(widgets, /export const albumCount=\(v:unknown\)=>Math\.min\(12,\+\(textValue\(v\)\.match\(\/\(\\d\+\)\\s\*\\\/\\s\*12\/\)\?\.\[1\]\|\|0\)\)/);
  assert.match(page, /const count=albumCount\(at\("r6-0"\)\.note\)/);
  assert.match(page, /width:count\/12\*100\+"%"/);
});

test("corrupted saved date/due never counts as soon or overdue", () => {
  // The hall "soon" and "overdue" filters feed the saved date/due
  // straight into Date.parse, which coerces non-strings: a date
  // corrupted to an array (["2027-01-03"]) parses as that day and
  // pulls the task into soon/overdue, while the agenda beside it
  // already drops it via textValue. Only a real string date counts;
  // anything else is NaN days, neither soon nor overdue. Junk or
  // impossible string days ("未定", 2027-02-30 rolling into March)
  // are not real calendar days either (validDay), so they must not
  // count as soon/overdue beside the agenda that already drops them.
  assert.match(widgets, /export function dayMath\(today:string\)\{const delta=\(s:unknown\)=>validDay\(s\)\?\(Date\.parse\(textValue\(s\)\)-Date\.parse\(today\)\)\/86400000:NaN;return\{delta,soon:\(d:unknown\)=>delta\(d\)>=0&&delta\(d\)<=7\}\}/);
  assert.match(page, /const \{delta,soon\}=dayMath\(today\)/);
  assert.doesNotMatch(page, /Date\.parse\(s\)/);
});

test("corrupted saved date/due never reach the month calendar", () => {
  // The month-calendar item builder fed the saved date/due straight
  // into a regex test, which coerces non-strings: a date corrupted
  // to an array (["2027-01-03"]) passed as that day while d stayed
  // an array for MonthCalendar, and never equalled a string due on
  // the same day, duplicating the entry. Only real string dates
  // reach the calendar (calDates in page-widgets), like the agenda.
  assert.match(widgets, /export const calDates=\(t:\{date\?:unknown,due\?:unknown\}\)=>\[textValue\(t\.date\)!==textValue\(t\.due\)\?textValue\(t\.date\):"",textValue\(t\.due\)\]/);
  assert.match(page, /flatMap\(t=>calDates\(t\)\.flatMap/);
  assert.doesNotMatch(page, /t\.date!==t\.due/);
});

test("corrupted saved part code never preselects a garage part", () => {
  // The garage maintenance-part select fed the saved code straight
  // into a regex test, which coerces non-strings: a code corrupted
  // to an array (["part-3"]) passed, then code.slice(5) on an array
  // is [] and +[]+1 showed the first part instead of "not linked".
  // Only a real string code names a part (partChoice in
  // page-widgets); anything else is 0, not linked.
  assert.match(widgets, /export const partChoice=\(v:unknown\)=>\{const s=textValue\(v\);return \/\^part-\[0-6\]\$\/\.test\(s\)\?\+s\.slice\(5\)\+1:0\}/);
  assert.match(page, /v=\{partChoice\(t\.code\)\}/);
  assert.doesNotMatch(page, /test\(t\.code\)/);
});

test("corrupted saved text never matches quest search as coerced junk", () => {
  // Quest search joined the saved title/next/note/code raw, so join
  // coerced non-strings: a corrupted object field became the literal
  // "[object Object]" (searching "object" matched it) and an array
  // field became a comma string, while the row beside it already
  // shows those fields blank via textValue. Only real string fields
  // are searchable (textJoin in page-widgets); normal search is
  // unchanged.
  assert.match(widgets, /export const textJoin=\(\.\.\.vs:unknown\[\]\)=>vs\.map\(textValue\)\.join\(" "\)/);
  assert.match(page, /textJoin\(t\.title,t\.next,t\.note,t\.code,jp\(t,"title",baseline\),jp\(t,"note",baseline\),jp\(t,"next",baseline\)\)\.toLowerCase\(\)/);
  assert.doesNotMatch(page, /\[t\.title,t\.next,t\.note,t\.code/);
});

test("corrupted saved sub-title never shows equipped or equips blank", () => {
  // Sub-title equip compared textValue(profile.note).includes(v) where
  // v is the saved title via textValue: a title corrupted to a
  // non-string makes v "", and includes("") is always true, so the
  // blank entry showed pressed with a check mark and clicking it
  // saved an empty sub-title after the ｜ separator. Only a real
  // non-empty title can be equipped (subEquipped in page-widgets);
  // normal equip is unchanged.
  assert.match(widgets, /export const subEquipped=\(note:unknown,v:string\)=>!!v&&textValue\(note\)\.includes\(v\)/);
  assert.match(page, /aria-pressed=\{subEquipped\(profile\.note,v\)\}/);
  assert.match(page, /\{subEquipped\(profile\.note,v\)&&<Check\/>\}/);
  assert.match(page, /onClick=\{\(\)=>v&&save\(/);
  assert.doesNotMatch(page, /textValue\(profile\.note\)\.includes\(v\)/);
});

test("garbage saved due never shows in agenda as due today", () => {
  // Agenda due entries passed the filter on any non-empty string, so a
  // due corrupted to junk ("未定") or an impossible day (2027-02-30,
  // which Date.parse rolls into March) rendered in the agenda with
  // delta NaN, and the NaN-falsy branch labelled it "today". Only a
  // real calendar day reaches the agenda or the month calendar
  // (validDay in page-widgets); normal dates are unchanged.
  assert.match(widgets, /export const validDay=\(v:unknown\)=>\{const s=textValue\(v\);return \/\^\\d\{4\}-\\d\{2\}-\\d\{2\}\$\/\.test\(s\)&&Number\.isFinite\(Date\.parse\(s\)\)&&new Date\(s\)\.toISOString\(\)\.slice\(0,10\)===s\}/);
  assert.match(widgets, /\.filter\(e=>validDay\(e\.d\)&&\(e\.i\|\|e\.d>=today\)\)/);
  assert.match(page, /\.filter\(e=>validDay\(e\.d\)\)/);
  assert.doesNotMatch(page, /filter\(e=>e\.d&&/);
});

test("corrupted saved odometer never bypasses the km-jump confirm", () => {
  // The garage save guard compared the draft km against car.km raw:
  // a saved odometer corrupted to a string ("5000") makes car.km+1000
  // concatenate to "50001000", and an object makes it
  // "[object Object]1000", so a huge jump never triggered the
  // confirm-the-meter prompt. Only real finite numbers count on
  // either side (kmJump in page-widgets, via numValue like the km
  // displays); a corrupted previous reading falls back to 0, so the
  // confirm still asks instead of silently passing. The annual
  // review's hand-rolled copy of the validDay check is deduplicated
  // to validDay in the same change, paying the page size ratchet.
  assert.match(widgets, /export const kmJump=\(next:unknown,prev:unknown\)=>numValue\(next\)>numValue\(prev\)\+1000/);
  assert.match(page, /changes\[0\]\.section===7&&kmJump\(changes\[0\]\.km,car\.km\)&&!confirm/);
  assert.doesNotMatch(page, /changes\[0\]\.km>car\.km\+1000/);
  assert.match(page, /annualCompletions\(log,y,baseline\)\.filter\(t=>validDay\(t\.date\)&&t\.date<=today\)/);
  assert.doesNotMatch(page, /new Date\(t\.date\)\.toISOString\(\)/);
});

test("reminder count never calls the maintenance length as a function", () => {
  // The batch shortened main's length+Number(car.remain<=200) to
  // length++(car.remain<=200), which parses as calling the postfix
  // increment result: TypeError at render, home page down. Adding
  // the boolean directly keeps the exact count (true adds 1) and
  // shrinks page.tsx by a byte for the ratchet. The boolean now
  // rides in the once-per-render low flag (see garage-cost test).
  assert.match(page, /mnt\.filter\(t=>t\.alert\)\.length\+\(low\?1:0\)/);
  assert.doesNotMatch(page, /length\+\+\(/);
});

test("corrupted saved garage cost never spawns a linked expense", () => {
  // The garage edit form and save path read t.cost raw: a cost
  // corrupted to a string ("500") passes t.cost>0 by coercion, so
  // the link-expense checkbox showed beside a cost input displaying
  // 0, and saving pushed a linked finance record whose cost was
  // still the string "500". Only a real finite number counts
  // (numValue, like the cost displays); the linked record stores
  // that normalized number. The maintenance list and low-fuel flag
  // are computed once per render instead of twice, paying the
  // page size ratchet.
  assert.match(page, /const mnt=maintenance\(all,today,baseline\),low=car\.remain<=200,reminders=agenda\.filter\(a=>delta\(a\.d\)<=1\)\.length\+mnt\.filter\(t=>t\.alert\)\.length\+\(low\?1:0\)/);
  assert.match(page, /\(low\|\|mnt\.some\(a=>a\.alert\)\)&&<TriangleAlert\/>/);
  assert.equal(page.match(/maintenance\(all,today,baseline\)/g).length, 1);
  assert.match(page, /const t=changes\[0\],cost=numValue\(t\.cost\)/);
  assert.match(page, /if\(link&&cost>0\|\|old\)\{/);
  assert.match(page, /section:10,kind:7,date:t\.date,cost,note:t\.title,arch:!link\|\|!cost/);
  assert.match(page, /\{garage&&numValue\(t\.cost\)>0&&<label className="check">/);
  assert.doesNotMatch(page, /t\.cost>0/);
});

test("petting the same cat again restarts the reaction timer and re-announces", () => {
  // petCat set the same string state when the same cat is petted
  // twice, so React bailed out: the 2.2s clear timer from the first
  // pet still fired early, and the role=status text never changed
  // for screen readers. A per-pet counter in the effect deps
  // restarts the timer on every pet, same cat or not.
  assert.match(room, /\[pet,Pet\]=useState<"tabby"\|"angel"\|"visitor"\|null>\(null\),\[petN,PetN\]=useState\(0\)/);
  assert.match(room, /const petCat=\(cat:"tabby"\|"angel"\|"visitor"\)=>\{stop\(\);Pet\(cat\);PetN\(n=>n\+1\)\}/);
  assert.match(room, /useEffect\(\(\)=>\{if\(!pet\)return;const id=window\.setTimeout\(\(\)=>Pet\(null\),2200\);return\(\)=>window\.clearTimeout\(id\)\},\[pet,petN\]\)/);
});

test("volume slider preview also plays after keyboard adjustment, not only pointer release", () => {
  // Vol previews the new level in onUp, wired only to onPointerUp, so
  // keyboard users (arrows/Home/End/Page keys) changed the saved volume
  // with no preview sound at all. Key-up on the value-changing keys
  // previews the same way; other keys (Tab etc.) stay silent.
  assert.match(widgets, /onPointerUp=\{e=>onUp\(\+e\.currentTarget\.value\)\}/);
  assert.match(widgets, /onKeyUp=\{e=>\{if\(\/\^\(Arrow\|Home\|End\|Page\)\/\.test\(e\.key\)\)onUp\(\+e\.currentTarget\.value\)\}\}/);
});

test("repeating the same toast or reward restarts its timer and re-announces", () => {
  // Toast/reward were plain string state: saving twice in a row set the
  // same "saved" text, React bailed out, so the first 2.4s timer cleared
  // the second notice early and the role=status text never changed for
  // screen readers (same bug petting fixed in the room). A per-notice
  // counter in useNotice (page-widgets) restarts the timer, and keying
  // the live regions by it remounts them so the repeat is announced.
  assert.match(widgets, /export function useNotice\(\)\{/);
  assert.match(widgets, /const show=\(s:string\)=>\{T\(s\);if\(s\)N\(v=>v\+1\)\},celebrate=\(s:string\)=>\{FX\(s\);if\(s\)N\(v=>v\+1\)\}/);
  assert.match(widgets, /\},\[toast,fx,n\]\)/);
  assert.match(page, /const \{toast,fx:rewardFx,n:noticeN,show:T,celebrate:FX\}=useNotice\(\)/);
  assert.match(page, /\{toast&&<div key=\{noticeN\} className="toast" role="status">\{toast\}<\/div>\}/);
  assert.match(page, /\{rewardFx&&<div key=\{noticeN\} role="status"/);
  assert.doesNotMatch(page, /\[toast,T\]=useState/);
  assert.doesNotMatch(page, /\[rewardFx,FX\]=useState/);
});

test("opening splash skips itself for reduced-motion users", () => {
  // Opening always showed the animated splash for 1980ms, even when the
  // system asks for reduced motion (the same signal that defaults the
  // in-game animation toggle off). Check it on mount -- not in the state
  // initializer, which also runs during server prerender where matchMedia
  // does not exist -- and dismiss immediately instead of starting the timer.
  // Read via useSyncExternalStore (server snapshot false, so prerender never
  // touches matchMedia); a synchronous setState in the effect fails lint
  // (react-hooks/set-state-in-effect, CI run 53303146031).
  assert.match(world, /const reduced=useSyncExternalStore\(subscribeReduced,\(\)=>matchMedia\("\(prefers-reduced-motion: reduce\)"\)\.matches,\(\)=>false\)/);
  assert.match(world, /useEffect\(\(\)=>\{if\(reduced\)return;const t=setTimeout\(\(\)=>S\(false\),1980\);return\(\)=>clearTimeout\(t\)\},\[reduced\]\)/);
  assert.match(world, /return on&&!reduced\?<button className="opening"/);
  assert.doesNotMatch(world, /useState\(\(\)=>!matchMedia/);
});

test("global search closes on Escape like quick entry does", () => {
  // Ctrl+K / the search button open GlobalSearch, but nothing listened
  // for Escape: keyboard users had to Tab to the close button or click
  // the shade, while quick entry already closed on Escape. Both now
  // share one hook in page-widgets (#95 page split): while open, an
  // unconsumed Escape closes it; the listener is removed on close.
  assert.match(widgets, /export function useEscapeClose\(open:boolean,close:\(\)=>void\)\{/);
  assert.match(widgets, /if\(e\.key==="Escape"&&!e\.isComposing&&e\.keyCode!==229&&!e\.defaultPrevented\)\{e\.preventDefault\(\);close\(\)\}/);
  assert.match(widgets, /window\.addEventListener\("keydown",onKey\);return\(\)=>window\.removeEventListener\("keydown",onKey\)/);
  assert.match(page, /useEscapeClose\(quick\|\|search\|\|wide\|\|mapOpen,/);
});

test("Escape peels overlays top-first: search before quick entry", () => {
  // Ctrl+K can open global search while quick entry is already open
  // (the shortcut only excludes the edit dialog and the map). With two
  // separate useEscapeClose listeners, the first registered wins via
  // preventDefault -- quick entry, the layer underneath -- so Escape
  // closed the wrong overlay and left search up. One layered listener
  // closes search first, matching returnPage's priority; a second
  // Escape then closes quick entry.
  assert.match(page, /useEscapeClose\(quick\|\|search\|\|wide\|\|mapOpen,\(\)=>search\?SearchOpen\(false\):quick\?Quick\(false\):mapOpen\?\(route\.cancel\(\),MapOpen\(false\)\):Wide\(false\)\)/);
  assert.doesNotMatch(page, /useEscapeClose\(quick,\(\)=>Quick\(false\)\)/);
  assert.doesNotMatch(page, /useEscapeClose\(search,\(\)=>SearchOpen\(false\)\)/);
});

test("Escape during IME composition cancels candidates, not the overlay", () => {
  // Quick entry and global search both hold text inputs used with
  // Chinese/Japanese IMEs: Escape while composing means "cancel this
  // candidate", but the shared hook closed the whole overlay and lost
  // the input. Ignore composing Escape (isComposing, plus the legacy
  // 229 keyCode some browsers report instead); a plain Escape after
  // composition still closes.
  assert.match(widgets, /e\.key==="Escape"&&!e\.isComposing&&e\.keyCode!==229&&!e\.defaultPrevented/);
});

test("Ctrl+K does not queue global search behind the open room", () => {
  // The Ctrl/Cmd+K listener excluded the edit dialog and the map but
  // not the room: with the room open the main view (and GlobalSearch)
  // is not rendered, yet the shortcut still set search=true, so the
  // search overlay popped up uninvited as soon as the room closed.
  // The shortcut now lives in page-widgets (#95 page split) and page
  // disables it while the room is open, like the other overlays.
  assert.match(widgets, /export function useSearchShortcut\(enabled:boolean,open:\(\)=>void\)\{/);
  assert.match(widgets, /if\(\(e\.metaKey\|\|e\.ctrlKey\)&&e\.key\.toLowerCase\(\)==="k"\)\{e\.preventDefault\(\);open\(\)\}/);
  assert.match(page, /useSearchShortcut\(ready&&!edit&&!report&&!mapOpen&&!roomOpen,\(\)=>SearchOpen\(true\)\)/);
  assert.doesNotMatch(page, /e\.metaKey\|\|e\.ctrlKey/);
});

test("Escape leaves the wide scenery viewer, below search and quick entry", () => {
  // The eye button opens the wide "admire" viewer, which replaces the
  // top bar (and the button that opened it, dropping keyboard focus to
  // the body). Only its on-screen back button left the viewer: Escape
  // did nothing there, unlike every other overlay. The layered Escape
  // listener now peels search, then quick entry, then the viewer, so
  // Escape over search still closes search first.
  assert.match(page, /useEscapeClose\(quick\|\|search\|\|wide\|\|mapOpen,\(\)=>search\?SearchOpen\(false\):quick\?Quick\(false\):mapOpen\?\(route\.cancel\(\),MapOpen\(false\)\):Wide\(false\)\)/);
});

test("wide scenery viewer moves focus to its back button on entry", () => {
  // Opening the wide viewer unmounts the top bar, including the eye
  // button that had keyboard focus, so focus fell to the body and a
  // keyboard or screen-reader user had to Tab from the top of the
  // page to reach the only control (back). The back button now takes
  // focus on entry, like the dialogs focus their first field.
  assert.match(page, /className="viewer"><button autoFocus onClick=\{\(\)=>Wide\(false\)\}>/);
});

test("leaving the wide scenery viewer returns focus to the eye button", () => {
  // Entry now focuses the viewer's back button, but leaving (back button
  // or Escape) unmounts that button and remounts the top bar, so focus
  // fell to the body and keyboard/screen-reader users had to Tab from
  // the page top again. A return-focus hook watches the open->closed
  // edge only (never initial mount) and hands focus back to the eye
  // button that opened the viewer, like the dialogs restore their opener.
  assert.match(widgets, /export function useReturnFocus\(open:boolean,id:string\)\{/);
  assert.match(widgets, /if\(was\.current&&!open&&!document\.querySelector\("dialog\[open\]"\)\)document\.getElementById\(id\)\?\.focus\(\);was\.current=open/);
  assert.match(page, /useReturnFocus\(wide,"eye"\)/);
  assert.match(page, /<button id="eye" aria-label=\{l\("全屏看景","風景を見る"\)\} onClick=\{\(\)=>Wide\(true\)\}>/);
});

test("leaving the Narita map returns focus to the map button", () => {
  // Opening the map replaces the whole home screen, unmounting the
  // map button that had keyboard focus; closing the map (back,
  // browser-back, or picking a destination) remounted home with
  // focus on the body, so keyboard/screen-reader users had to Tab
  // from the page top. The same return-focus hook as the wide
  // viewer hands focus back to the map button on the open->closed
  // edge only; the hub map button carries the same id (never
  // rendered together with the scene one), covered below.
  assert.match(page, /useReturnFocus\(mapOpen,"mapKey"\)/);
  assert.match(page, /<button type="button" id="mapKey" className="mapKey"/);
  // Paid for under the page.tsx shrink-only ratchet (#95) by moving
  // fetchLog into page-widgets, unchanged.
  assert.match(widgets, /export async function fetchLog\(init:RequestInit,onDenied:\(\)=>void\):Promise<EventRow\[\]>/);
  assert.doesNotMatch(page, /async function fetchLog/);
});

test("closing global search or quick entry returns focus to its trigger", () => {
  // GlobalSearch autofocuses its input and QuickEntryPanel takes focus
  // too, but neither restores it: closing (Escape, shade, close button)
  // unmounted the focused element and focus fell to the body, so
  // keyboard/screen-reader users had to Tab from the page top. The
  // return-focus hook hands focus back to the search/quick trigger on
  // the open->closed edge; the two search buttons (home top bar and
  // deck bar, never rendered together) share the id. Picking a result
  // closes the overlay and opens the edit <dialog> in the same step,
  // so the hook must not steal focus from an open modal dialog.
  assert.match(page, /useReturnFocus\(search,"searchKey"\)/);
  assert.match(page, /useReturnFocus\(quick,"quickKey"\)/);
  assert.equal((page.match(/id="searchKey"/g) || []).length, 2);
  assert.match(page, /<button id="quickKey" className="fastEntry"/);
  assert.match(widgets, /if\(was\.current&&!open&&!document\.querySelector\("dialog\[open\]"\)\)document\.getElementById\(id\)\?\.focus\(\);was\.current=open/);
  // Paid for under the page.tsx shrink-only ratchet (#95) by moving
  // the agenda derivation into page-widgets, unchanged.
  assert.match(widgets, /export function agendaOf\(live:Task\[\],today:string\)/);
  assert.match(page, /const agenda=useMemo\(\(\)=>agendaOf\(live,today\),\[live,today\]\)/);
});

test("Escape leaves the Narita map, below search and quick entry", () => {
  // The map screen replaces the whole deck and has no Escape handling of
  // its own (narita-map.tsx: no keydown), so keyboard users could only
  // Tab to its close button, unlike search/quick/wide. The layered
  // Escape listener now peels search, then quick entry, then the map
  // (cancelling any pending scene route, like its close button), then
  // the wide viewer.
  assert.match(page, /useEscapeClose\(quick\|\|search\|\|wide\|\|mapOpen,\(\)=>search\?SearchOpen\(false\):quick\?Quick\(false\):mapOpen\?\(route\.cancel\(\),MapOpen\(false\)\):Wide\(false\)\)/);
});

test("hub search, quick entry and map triggers receive returned focus", () => {
  // The hub is the default home screen, but its search/quick/map
  // buttons had no id, so the return-focus hook found nothing when
  // those overlays closed from the hub and focus fell to the body
  // (the known limit left by the scene-screen fixes). The hub and
  // the scene/deck screens never render together, so the hub
  // triggers share the same ids; search/quick also announce the
  // dialog they open, like their scene counterparts.
  assert.match(hub, /<button type="button" id="searchKey" aria-haspopup="dialog" aria-label=\{l\("全局搜索","全体検索"\)\} onClick=\{search\}>/);
  assert.match(hub, /<button type="button" id="quickKey" aria-haspopup="dialog" aria-label=\{l\("快速记录与近期安排","記録と予定"\)\} onClick=\{quick\}>/);
  assert.match(hub, /<button type="button" id="mapKey" className="hubMap" aria-label=\{l\("成田地图","成田マップ"\)\} onClick=\{map\}>/);
  for (const id of ["searchKey", "quickKey", "mapKey"])
    assert.equal((hub.match(new RegExp(`id="${id}"`, "g")) || []).length, 1);
});
