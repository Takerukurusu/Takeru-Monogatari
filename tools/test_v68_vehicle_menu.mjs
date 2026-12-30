import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const walker = readFileSync(new URL("../sites-v23/app/scene-walker.tsx", import.meta.url), "utf8");

test("vehicle menu dialog closes on Escape like cancel and returns focus", () => {
  assert.match(walker, /onKeyDown=\{[^}]*Escape/);
  assert.match(walker, /command\("cancel"\)/);
  assert.match(walker, /vehicleButton\.current\?\.focus\(\)/);
});

test("vehicle menu buttons are plain buttons and first action receives focus", () => {
  const menu = walker.slice(walker.indexOf("walkerVehicleMenu"));
  assert.equal((menu.match(/<button type="button"/g) || []).length, 3);
  assert.match(menu, /autoFocus/);
});

test("vehicle target announces the dialog it leads to", () => {
  assert.match(walker, /aria-haspopup="dialog"/);
  assert.match(walker, /aria-expanded=\{menu\}/);
});
