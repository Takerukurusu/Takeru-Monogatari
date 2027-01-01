import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const bridge = readFileSync(new URL("../sites-v23/app/daily-check-bridge-panel.tsx", import.meta.url), "utf8");
const outing = readFileSync(new URL("../sites-v23/app/outing-panel.tsx", import.meta.url), "utf8");

test("legacy daily-check bridge buttons are plain buttons", () => {
  // The delta panel already types every button; the legacy bridge panel
  // left prepare/copy/check/suggestion buttons untyped, so a surrounding
  // form would submit instead of running the click handler.
  const buttons = bridge.match(/<button\b[^>]*>/g) || [];
  assert.ok(buttons.length >= 5, `expected at least 5 buttons, got ${buttons.length}`);
  for (const b of buttons) assert.match(b, /type="button"/, b);
});

test("outing detail inputs name their task and selection count is announced", () => {
  // Five detail fields repeat per selected task with identical visible
  // labels; screen readers need the task title in each input's name.
  assert.match(outing, /aria-label=\{`\$\{title\(r\.task\)\} · \$\{fieldLabels\[k\]\}`\}/);
  assert.match(outing, /<small role="status">\{l\("已选"/);
  assert.match(outing, /<p role="status">\{l\("没有符合的任务。"/);
});
