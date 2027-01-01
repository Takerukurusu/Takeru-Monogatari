import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const src = readFileSync(new URL("../sites-v23/app/search-calendar.tsx", import.meta.url), "utf8");

test("global search dialog closes on Escape wherever focus sits inside it", () => {
  // Escape handled once on the dialog section so it still works after
  // focus moves from the input to the close or result buttons.
  assert.match(src, /role="dialog"[\s\S]{0,200}onKeyDown=\{\(e\) => \{\s*if \(e\.key === "Escape"\) \{\s*e\.preventDefault\(\)\s*close\(\)/);
  // the input keeps arrow/enter navigation, no duplicate Escape branch
  assert.match(src, /e\.key === "ArrowDown"/);
  assert.match(src, /e\.key === "Enter" && hits\[active\]/);
  assert.equal((src.match(/e\.key === "Escape"/g) || []).length, 1);
});

test("search and calendar buttons are plain buttons, never implicit submits", () => {
  const buttons = src.match(/<button\b[^>]*>/g) || [];
  assert.ok(buttons.length >= 7, `expected at least 7 buttons, got ${buttons.length}`);
  for (const b of buttons) assert.match(b, /type="button"/, b);
});
