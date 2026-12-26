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
  const stored = readDraft(storage);
  assert.equal(stored.task.title, "新标题");
  assert.equal(stored.initial, initial);
  assert.equal(stored.savedAt, 1000);
  // pagehide right after visibilitychange: identical content, no 2nd write.
  assert.equal(flushDraft(storage, edited, initial, false, false, 2000), "noop");
  assert.equal(storage.writes, 1);
  assert.equal(readDraft(storage).savedAt, 1000);
  // A further edit does write again.
  assert.equal(flushDraft(storage, { ...edited, note: "补充" }, initial, false, false, 3000), "saved");
  assert.equal(storage.writes, 2);
  assert.equal(readDraft(storage).task.note, "补充");
});

test("no edit open or unchanged edit never clobbers a stored draft", () => {
  const storage = fakeStorage();
  flushDraft(storage, edited, initial, false, false, 1000);
  // Backgrounding with no editor open keeps the draft awaiting restore.
  assert.equal(flushDraft(storage, null, "", false, false), "noop");
  assert.equal(readDraft(storage).task.title, "新标题");
  // Reverting the edit back to its base clears its own stale draft.
  assert.equal(flushDraft(storage, base, initial, false, false), "cleared");
  assert.equal(readDraft(storage), null);
  // Unchanged edit with nothing stored is a no-op.
  assert.equal(flushDraft(storage, base, initial, false, false), "noop");
});

test("section 7 link toggle alone counts as a change (existing semantics)", () => {
  const garage = { id: "demo-car", section: 7, title: "加油", cost: 100 };
  const garageInitial = JSON.stringify(garage);
  assert.equal(draftChanged(garage, garageInitial, true, false), true);
  assert.equal(draftChanged(garage, garageInitial, false, false), false);
  assert.equal(draftChanged(base, initial, true, false), false);
  const storage = fakeStorage();
  assert.equal(flushDraft(storage, garage, garageInitial, true, false, 1000), "saved");
  assert.equal(readDraft(storage).link, true);
});

test("restore only while the saved base still matches; stale drafts are dropped", () => {
  const storage = fakeStorage();
  flushDraft(storage, edited, initial, false, false, 1000);
  const restored = restorableDraft(storage, base);
  assert.equal(restored.task.title, "新标题");
  // Opening a different task leaves this draft in place.
  assert.equal(restorableDraft(storage, { ...base, id: "demo-2" }), null);
  assert.ok(readDraft(storage));
  // The save moved on (settled/edited elsewhere): never restore over it.
  const movedOn = { ...base, title: "已结算标题", status: 2 };
  assert.equal(restorableDraft(storage, movedOn), null);
  assert.equal(readDraft(storage), null, "stale draft cleared");
});

test("clearDraft by id only clears that task's draft; corrupt entries are dropped", () => {
  const storage = fakeStorage();
  flushDraft(storage, edited, initial, false, false, 1000);
  assert.equal(clearDraft(storage, "demo-2"), false);
  assert.ok(readDraft(storage));
  assert.equal(clearDraft(storage, "demo-1"), true);
  assert.equal(readDraft(storage), null);
  storage.map.set(DRAFT_STORAGE_KEY, "{not json");
  assert.equal(readDraft(storage), null);
  assert.equal(clearDraft(storage, "demo-1"), true);
  assert.equal(storage.map.has(DRAFT_STORAGE_KEY), false);
  storage.map.set(DRAFT_STORAGE_KEY, JSON.stringify({ v: 99, task: edited, initial }));
  assert.equal(readDraft(storage), null, "unknown draft version is ignored");
});

test("storage failures are reported, never thrown into the pagehide path", () => {
  const broken = {
    getItem() { throw Error("denied"); },
    setItem() { throw Error("quota"); },
    removeItem() { throw Error("denied"); },
  };
  assert.equal(flushDraft(broken, edited, initial, false, false), "failed");
  assert.equal(readDraft(broken), null);
  assert.equal(restorableDraft(broken, base), null);
});

test("page wiring: guard installed, beforeunload kept, no auto-save to /api", () => {
  const page = readFileSync(new URL("../sites-v23/app/page.tsx", import.meta.url), "utf8");
  assert.match(page, /installDraftGuard\(window,document,flush\)/);
  assert.match(page, /addEventListener\("beforeunload",leave\)/);
  assert.match(page, /flushDraft\(localStorage,edit,initial\.current,link,initialLink\.current\)/);
  assert.match(page, /restorableDraft<Task>\(localStorage,t\)/);
  const guard = readFileSync(new URL("../sites-v23/app/draft-guard.ts", import.meta.url), "utf8");
  assert.match(guard, /"pagehide"/);
  assert.match(guard, /"visibilitychange"/);
  assert.doesNotMatch(guard, /fetch\(|sendBeacon|XMLHttpRequest/);
});
