import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const panel = readFileSync(new URL("../sites-v23/app/quick-entry-panel.tsx", import.meta.url), "utf8");

test("quick entry dialog closes on Escape like the shade and close button", () => {
  assert.match(panel, /role="dialog" aria-modal="true"/);
  assert.match(panel, /onKeyDown=\{e=>\{if\(e\.key==="Escape"\)\{e\.preventDefault\(\);close\(\)\}\}\}/);
});

test("quick entry buttons are plain buttons and focus enters the dialog", () => {
  assert.match(panel, /<button type="button" autoFocus aria-label=/);
  assert.match(panel, /<button key=\{i\} type="button" onClick=\{\(\)=>create\(i\)\}>/);
  // the six shortcuts keep their labels and original create indices
  assert.ok(panel.includes('l("任务 支出 加油 里程 回忆 照片","任務 支出 給油 距離 思い出 写真")'));
});
