import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const src = readFileSync(new URL("../sites-v23/app/narita-hub.tsx", import.meta.url), "utf8");

test("hub picker dialog closes on backdrop click like the shade dialogs", () => {
  // Native <dialog>: a click whose target is the dialog element itself is
  // a backdrop click; clicks on inner content must not close it.
  assert.match(src, /<dialog className="hubPicker"[\s\S]{0,400}onClick=\{e=>\{if\(e\.target===e\.currentTarget\)close\(\)\}\}/);
  // Escape still goes through onCancel, unchanged
  assert.match(src, /onCancel=\{e=>\{e\.preventDefault\(\);close\(\)\}\}/);
});

test("hub buttons are plain buttons, never implicit submits", () => {
  const buttons = src.match(/<button\b[^>]*>/g) || [];
  assert.ok(buttons.length >= 13, `expected at least 13 buttons, got ${buttons.length}`);
  for (const b of buttons) assert.match(b, /type="button"/, b);
});
