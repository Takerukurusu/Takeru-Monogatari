import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  DRAFT_STORAGE_KEY,
  clearDraft,
  draftChanged,
  flushDraft,
  installDraftGuard,
  readDraft,
  readDrafts,
  DRAFT_MAX,
  DRAFT_TTL_MS,
  restorableDraft,
} from "../sites-v23/app/draft-guard.ts";

// Fictional data only. The guard must never post to /api or settle:
// it only copies an unsaved edit into a dedicated localStorage key.
const base = { id: "demo-1", section: 0, title: "旧标题", note: "", status: 0 };
const edited = { ...base, title: "新标题" };
const initial = JSON.stringify(base);

function fakeStorage() {
  const map = new Map();
  return {
    map,
    writes: 0,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem(k, v) { this.writes++; map.set(k, v); },
    removeItem: (k) => map.delete(k),
  };
}

test("pagehide and visibilitychange(hidden) flush; visible and uninstall do not", () => {
  const winListeners = new Map(), docListeners = new Map();
  const win = {
    addEventListener: (t, f) => winListeners.set(t, f),
    removeEventListener: (t, f) => { if (winListeners.get(t) === f) winListeners.delete(t); },
  };
  const doc = {
    hidden: false,
    addEventListener: (t, f) => docListeners.set(t, f),
    removeEventListener: (t, f) => { if (docListeners.get(t) === f) docListeners.delete(t); },
  };
  let flushes = 0;
  const uninstall = installDraftGuard(win, doc, () => flushes++);
  assert.ok(winListeners.has("pagehide"), "pagehide listener registered");
  assert.ok(docListeners.has("visibilitychange"), "visibilitychange listener registered");
  docListeners.get("visibilitychange")();
  assert.equal(flushes, 0, "becoming visible must not flush");
  doc.hidden = true;
  docListeners.get("visibilitychange")();
  assert.equal(flushes, 1, "hidden flushes");
  winListeners.get("pagehide")();
  assert.equal(flushes, 2, "pagehide flushes");
  uninstall();
  assert.equal(winListeners.size, 0);
  assert.equal(docListeners.size, 0);
});

test("flush saves a changed draft once; repeat triggers do not rewrite", () => {
  const storage = fakeStorage();
  assert.equal(flushDraft(storage, edited, initial, false, false, 1000), "saved");
  const stored = readDraft(storage, "demo-1", 5000);
  assert.equal(stored.task.title, "新标题");
  assert.equal(stored.initial, initial);
  assert.equal(stored.savedAt, 1000);
  // pagehide right after visibilitychange: identical content, no 2nd write.
  assert.equal(flushDraft(storage, edited, initial, false, false, 2000), "noop");
  assert.equal(storage.writes, 1);
  assert.equal(readDraft(storage, "demo-1", 5000).savedAt, 1000);
  // A further edit does write again.
  assert.equal(flushDraft(storage, { ...edited, note: "补充" }, initial, false, false, 3000), "saved");
  assert.equal(storage.writes, 2);
  assert.equal(readDraft(storage, "demo-1", 5000).task.note, "补充");
});

test("no edit open or unchanged edit never clobbers a stored draft", () => {
  const storage = fakeStorage();
  flushDraft(storage, edited, initial, false, false, 1000);
  // Backgrounding with no editor open keeps the draft awaiting restore.
  assert.equal(flushDraft(storage, null, "", false, false), "noop");
  assert.equal(readDraft(storage, "demo-1", 5000).task.title, "新标题");
  // Reverting the edit back to its base clears its own stale draft.
  assert.equal(flushDraft(storage, base, initial, false, false, 5000), "cleared");
  assert.equal(readDraft(storage, "demo-1", 5000), null);
  // Unchanged edit with nothing stored is a no-op.
  assert.equal(flushDraft(storage, base, initial, false, false, 5000), "noop");
});

test("section 7 link toggle alone counts as a change (existing semantics)", () => {
  const garage = { id: "demo-car", section: 7, title: "加油", cost: 100 };
  const garageInitial = JSON.stringify(garage);
  assert.equal(draftChanged(garage, garageInitial, true, false), true);
  assert.equal(draftChanged(garage, garageInitial, false, false), false);
  assert.equal(draftChanged(base, initial, true, false), false);
  const storage = fakeStorage();
  assert.equal(flushDraft(storage, garage, garageInitial, true, false, 1000), "saved");
  assert.equal(readDraft(storage, "demo-car", 5000).link, true);
});

test("restore only while the saved base still matches; stale drafts are dropped", () => {
  const storage = fakeStorage();
  flushDraft(storage, edited, initial, false, false, 1000);
  const restored = restorableDraft(storage, base, undefined, 5000);
  assert.equal(restored.task.title, "新标题");
  // Opening a different task leaves this draft in place.
  assert.equal(restorableDraft(storage, { ...base, id: "demo-2" }, undefined, 5000), null);
  assert.ok(readDraft(storage, "demo-1", 5000));
  // The save moved on (settled/edited elsewhere): never restore over it.
  // It is retained (not deleted) so same-id other content cannot erase it;
  // expiry/cap policy cleans it up.
  const movedOn = { ...base, title: "已结算标题", status: 2 };
  assert.equal(restorableDraft(storage, movedOn, undefined, 5000), null);
  assert.ok(readDraft(storage, "demo-1", 5000), "mismatched draft retained, not restored");
});

test("clearDraft by id only clears that task's draft; corrupt entries are dropped", () => {
  const storage = fakeStorage();
  flushDraft(storage, edited, initial, false, false, 1000);
  assert.equal(clearDraft(storage, "demo-2", undefined, 5000), false);
  assert.ok(readDraft(storage, "demo-1", 5000));
  assert.equal(clearDraft(storage, "demo-1", undefined, 5000), true);
  assert.equal(readDraft(storage, "demo-1", 5000), null);
  storage.map.set(DRAFT_STORAGE_KEY, "{not json");
  assert.equal(readDraft(storage, "demo-1", 5000), null);
  assert.equal(clearDraft(storage, "demo-1", undefined, 5000), true);
  assert.equal(storage.map.has(DRAFT_STORAGE_KEY), false);
  storage.map.set(DRAFT_STORAGE_KEY, JSON.stringify({ v: 99, task: edited, initial }));
  assert.equal(readDraft(storage, "demo-1", 5000), null, "unknown draft version is ignored");
});

test("storage failures are reported, never thrown into the pagehide path", () => {
  const broken = {
    getItem() { throw Error("denied"); },
    setItem() { throw Error("quota"); },
    removeItem() { throw Error("denied"); },
  };
  assert.equal(flushDraft(broken, edited, initial, false, false), "failed");
  assert.equal(readDraft(broken, "demo-1"), null);
  assert.equal(restorableDraft(broken, base, undefined, 5000), null);
});

test("page wiring: guard installed, beforeunload kept, no auto-save to /api", () => {
  const page = readFileSync(new URL("../sites-v23/app/page.tsx", import.meta.url), "utf8");
  assert.match(page, /installDraftGuard\(window,document,flush\)/);
  assert.match(page, /\[edit,link,entry\.publicFixture\]\)/);
  assert.match(page, /addEventListener\("beforeunload",leave\)/);
  assert.match(page, /if\(entry\.publicFixture\)return;try\{flushDraft\(localStorage,edit,initial\.current,link,initialLink\.current\)/);
  assert.match(page, /if\(!entry\.publicFixture\)try\{restored=restorableDraft<Task>\(localStorage,t,initialLink\.current\)/);
  assert.match(page, /clearDraft\(localStorage,edit\.id,initial\.current\)/);
  const guard = readFileSync(new URL("../sites-v23/app/draft-guard.ts", import.meta.url), "utf8");
  assert.match(guard, /"pagehide"/);
  assert.match(guard, /"visibilitychange"/);
  assert.doesNotMatch(guard, /fetch\(|sendBeacon|XMLHttpRequest/);
});

test("drafts for A and B coexist; neither overwrites the other", () => {
  const storage = fakeStorage();
  const b = { id: "demo-2", section: 0, title: "B旧", note: "", status: 0 };
  flushDraft(storage, edited, initial, false, false, 1000);
  flushDraft(storage, { ...b, title: "B新" }, JSON.stringify(b), false, false, 2000);
  assert.equal(restorableDraft(storage, base, undefined, 3000).task.title, "新标题");
  assert.equal(restorableDraft(storage, b, undefined, 3000).task.title, "B新");
  assert.equal(Object.keys(readDrafts(storage, 3000)).length, 2);
});

test("corrupt field types / immutable fields / extra keys are rejected", () => {
  const storage = fakeStorage();
  const corrupt = [
    { ...edited, note: 42 },
    { ...edited, title: null },
    { ...edited, section: 7 },
    { ...edited, id: "demo-x" },
    { ...edited, injected: "x" },
    { id: "demo-1", section: 0, title: "缺字段" },
  ];
  for (const task of corrupt) {
    storage.map.set(DRAFT_STORAGE_KEY, JSON.stringify({ v: 2, drafts: { "demo-1": { task, initial, link: false, initialLink: false, savedAt: 1000 } } }));
    assert.equal(readDraft(storage, "demo-1", 2000), null, JSON.stringify(task));
    assert.equal(restorableDraft(storage, base, undefined, 2000), null);
  }
  // prerequisiteId may be added as a string, not as other types.
  storage.map.set(DRAFT_STORAGE_KEY, JSON.stringify({ v: 2, drafts: { "demo-1": { task: { ...edited, prerequisiteId: "demo-0" }, initial, link: false, initialLink: false, savedAt: 1000 } } }));
  assert.equal(readDraft(storage, "demo-1", 2000).task.prerequisiteId, "demo-0");
});

test("same-id other content can neither restore nor clear the draft", () => {
  const storage = fakeStorage();
  flushDraft(storage, edited, initial, false, false, 1000);
  const other = { ...base, title: "别人同id", note: "other" };
  assert.equal(restorableDraft(storage, other, undefined, 2000), null);
  assert.equal(clearDraft(storage, "demo-1", JSON.stringify(other), 2000), false);
  assert.ok(readDraft(storage, "demo-1", 2000), "draft survives other-content save/discard");
  assert.equal(clearDraft(storage, "demo-1", initial, 2000), true);
});

test("section 7 external link change blocks restore", () => {
  const storage = fakeStorage();
  const garage = { id: "demo-car", section: 7, title: "加油", cost: 100 };
  flushDraft(storage, { ...garage, cost: 120 }, JSON.stringify(garage), true, true, 1000);
  assert.ok(restorableDraft(storage, garage, true, 2000), "link state unchanged: restore");
  assert.equal(restorableDraft(storage, garage, false, 2000), null, "link changed externally: no silent restore");
});

test("expiry and cap: old drafts pruned, oldest evicted beyond max", () => {
  const storage = fakeStorage();
  flushDraft(storage, edited, initial, false, false, 1000);
  assert.equal(readDraft(storage, "demo-1", 1000 + DRAFT_TTL_MS + 1), null, "expired never restored");
  for (let i = 0; i < DRAFT_MAX + 2; i++) {
    const t = { id: `demo-${i}`, section: 0, title: "旧", note: "", status: 0 };
    flushDraft(storage, { ...t, title: "新" }, JSON.stringify(t), false, false, 10000 + i);
  }
  const drafts = readDrafts(storage, 20000);
  assert.equal(Object.keys(drafts).length, DRAFT_MAX);
  assert.ok(drafts[`demo-${DRAFT_MAX + 1}`], "newest kept");
  assert.equal(drafts["demo-0"], undefined, "oldest evicted");
});

test("legacy v1 single draft migrates and coexists with new drafts", () => {
  const storage = fakeStorage();
  storage.map.set(DRAFT_STORAGE_KEY, JSON.stringify({ v: 1, task: edited, initial, link: false, initialLink: false, savedAt: 1000 }));
  assert.equal(readDraft(storage, "demo-1", 2000).task.title, "新标题");
  const b = { id: "demo-2", section: 0, title: "B旧", note: "", status: 0 };
  flushDraft(storage, { ...b, title: "B新" }, JSON.stringify(b), false, false, 2000);
  assert.equal(Object.keys(readDrafts(storage, 3000)).length, 2);
  assert.equal(JSON.parse(storage.map.get(DRAFT_STORAGE_KEY)).v, 2);
});

test("invalid enums/ranges/dates and locked xp/code/arch are rejected", () => {
  const storage = fakeStorage();
  const full = { id: "demo-1", section: 0, title: "旧", cat: 1, status: 0, action: 1, date: "2026-12-26", due: "", next: "", note: "", arch: false, code: "Q-1", kind: 0, xp: 30, priority: false, jTitle: "", jNext: "", jNote: "", km: 0, cost: 0, litres: 0, full: false, period: "" };
  const fullInitial = JSON.stringify(full);
  const put = (task) => storage.map.set(DRAFT_STORAGE_KEY, JSON.stringify({ v: 2, drafts: { "demo-1": { task, initial: fullInitial, link: false, initialLink: false, savedAt: 1000 } } }));
  // The reviewer's combined tamper case, plus each field alone.
  const tampered = [
    { ...full, title: "新", status: 99, cat: -1, kind: 99, xp: 2000, code: "CHANGED", arch: true },
    { ...full, title: "新", status: 99 },
    { ...full, title: "新", cat: -1 },
    { ...full, title: "新", cat: 8 },
    { ...full, title: "新", kind: 99 },
    { ...full, title: "新", action: 3 },
    { ...full, title: "新", xp: 2000 },
    { ...full, title: "新", xp: 31 },
    { ...full, title: "新", code: "CHANGED" },
    { ...full, title: "新", arch: true },
    { ...full, title: "新", date: "2026-02-30" },
    { ...full, title: "新", due: "26/12/2026" },
    { ...full, title: "新", cost: -1 },
    { ...full, title: "新", km: 1000000 },
    { ...full, title: "新", litres: 101 },
    { ...full, title: "新", status: 1.5 },
    { ...full, title: "x".repeat(81) },
    { ...full, title: "新", prerequisiteId: "demo-1" },
    { ...full, title: "新", prerequisiteId: "BAD ID!" },
  ];
  for (const task of tampered) {
    put(task);
    assert.equal(readDraft(storage, "demo-1", 2000), null, JSON.stringify(task));
    assert.equal(restorableDraft(storage, full, undefined, 2000), null);
  }
  // Legitimate editor changes still restore: status/cat/kind/action,
  // dates, prerequisite, and code on a task whose code was empty.
  put({ ...full, title: "新", status: 1, cat: 7, kind: 3, action: 2, due: "2027-01-31", prerequisiteId: "demo-0" });
  assert.equal(restorableDraft(storage, full, undefined, 2000).task.title, "新");
  const noCode = { ...full, code: "" };
  storage.map.set(DRAFT_STORAGE_KEY, JSON.stringify({ v: 2, drafts: { "demo-1": { task: { ...noCode, title: "新", code: "Q-2" }, initial: JSON.stringify(noCode), link: false, initialLink: false, savedAt: 1000 } } }));
  assert.equal(restorableDraft(storage, noCode, undefined, 2000).task.code, "Q-2");
  // Non-section-0 code stays editable (rank/part/mood labels).
  const rank = { ...full, section: 3, code: "rank-a-12345678" };
  storage.map.set(DRAFT_STORAGE_KEY, JSON.stringify({ v: 2, drafts: { "demo-1": { task: { ...rank, title: "新", code: "rank-s-87654321" }, initial: JSON.stringify(rank), link: false, initialLink: false, savedAt: 1000 } } }));
  assert.equal(restorableDraft(storage, rank, undefined, 2000).task.code, "rank-s-87654321");
});

test("safeText: sensitive-shaped text never reaches storage or restore", () => {
  const storage = fakeStorage();
  // A safe draft first.
  assert.equal(flushDraft(storage, edited, initial, false, false, 1000), "saved");
  // Reviewer's fictional probe: flush must refuse and keep the safe draft.
  const unsafe = { ...edited, note: "密码：TEST-ONLY-FIXTURE" };
  assert.equal(flushDraft(storage, unsafe, initial, false, false, 2000), "failed");
  assert.ok(!storage.map.get(DRAFT_STORAGE_KEY).includes("TEST-ONLY-FIXTURE"), "marker not in localStorage");
  assert.equal(restorableDraft(storage, base, undefined, 3000).task.title, "新标题", "previous safe draft kept");
  // Long digit runs in any text field are refused too, with nothing stored.
  const fresh = fakeStorage();
  assert.equal(flushDraft(fresh, { ...edited, title: "编号1234567890" }, initial, false, false, 1000), "failed");
  assert.equal(fresh.map.has(DRAFT_STORAGE_KEY), false);
  // A planted unsafe draft (older build / tamper) is never restored.
  storage.map.set(DRAFT_STORAGE_KEY, JSON.stringify({ v: 2, drafts: { "demo-1": { task: unsafe, initial, link: false, initialLink: false, savedAt: 1000 } } }));
  assert.equal(readDraft(storage, "demo-1", 2000), null);
  assert.equal(restorableDraft(storage, base, undefined, 2000), null);
  // Blank/incomplete ordinary drafts are still kept (not a submission).
  const blank = fakeStorage();
  assert.equal(flushDraft(blank, { ...base, title: "" }, initial, false, false, 1000), "saved");
  assert.equal(restorableDraft(blank, base, undefined, 2000).task.title, "");
});
