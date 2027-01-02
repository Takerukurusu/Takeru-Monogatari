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
  assert.match(walker, /aria-haspopup=\{riding\|\|busy\?undefined:"dialog"\}/);
  assert.match(walker, /aria-expanded=\{riding\|\|busy\?undefined:menu\}/);
});

test("vehicle menu traps Tab focus inside the modal menu", () => {
  // aria-modal="true" promises focus stays in the menu; Escape alone is
  // not enough for keyboard/screen-reader users.
  assert.match(walker, /e\.key==="Tab"/);
  assert.match(walker, /querySelectorAll\("button"\)/);
  assert.match(walker, /preventDefault\(\)/);
});

test("vehicle target only announces a dialog when it opens one", () => {
  // While riding the same button parks/dismounts directly; it must not
  // claim to open a dialog then.
  assert.match(walker, /aria-haspopup=\{riding\|\|busy\?undefined:"dialog"\}/);
  assert.match(walker, /aria-expanded=\{riding\|\|busy\?undefined:menu\}/);
});

test("choosing ride returns focus to the vehicle target instead of dropping it", () => {
  // The menu unmounts on ride; without an explicit focus move the
  // focused menu button disappears and focus falls back to <body>,
  // losing keyboard/screen-reader users their place. Cancel/Escape
  // already return focus; ride must too (the target becomes park).
  assert.match(walker, /command\("ride"\);vehicleButton\.current\?\.focus\(\)/);
});

test("vehicle target does not re-approach while its modal menu is open", () => {
  assert.match(walker, /onClick=\{\(\)=>\{if\(menu\|\|busy\)return;command\(riding\?"park":"approach"\)\}\}/);
});

test("background exits are not reachable while the modal menu is open", () => {
  // aria-modal="true" promises the rest of the scene is inert. Portal
  // exit buttons must not render (clickable/focusable) behind the menu,
  // otherwise a click steals focus out of the modal and the exit command
  // is silently dropped by the runtime.
  assert.match(walker, /\{ready&&!menu&&vehicleMode==="walk"&&onPortal&&portalCover&&portals\.map/);
});

test("vehicle target leaves the tab order and pointer reach while menu is open", () => {
  // The target stays mounted so ride/cancel can return focus to it, but
  // while the modal menu is open it must not take Tab focus or clicks.
  assert.match(walker, /tabIndex=\{menu\?-1:undefined\}/);
  assert.match(walker, /style=\{menu\?\{pointerEvents:"none"\}:undefined\}/);
});

test("walking exits are not offered while riding", () => {
  // walkPortal in the runtime only accepts exits in walk mode, so a
  // visible "walk to exit" button while riding is a dead control:
  // clicking it is silently dropped. Hide exits until parked.
  assert.match(walker, /\{ready&&!menu&&vehicleMode==="walk"&&onPortal&&portalCover&&portals\.map/);
});

test("walking scene canvas is announced as one labelled image", () => {
  // The walker host is a plain <div> with an aria-label; aria-label on a
  // generic element is ignored by screen readers, and the Pixi <canvas>
  // inside has no text alternative. role="img" makes the existing label
  // the scene's accessible name and hides the canvas internals.
  assert.match(walker, /<div ref=\{host\} data-scene-walker=\{id\} role="img" aria-label=/);
});

test("exits and vehicle target are not dead controls during vehicle transitions", () => {
  // walkPortal only accepts exits in walk mode, and approach/park commands
  // are dropped while approaching/mounting/dismounting. The runtime must
  // announce every vehicle mode so the UI can hide exits outside walk mode
  // and mark the vehicle target busy instead of offering dead controls.
  const runtime = readFileSync(new URL("../sites-v23/app/walk-scene-runtime.ts", import.meta.url), "utf8");
  assert.match(runtime, /function announceMode\(\)\{host\.dispatchEvent\(new CustomEvent\("walker-vehicle-mode",\{detail:mode\}\)\)\}/);
  assert.match(runtime, /mode="approach";announceMode\(\)/);
  assert.match(runtime, /mode="mount";announceMode\(\)/);
  assert.match(runtime, /mode="dismount";announceMode\(\)/);
  assert.match(walker, /\[vehicleMode,VehicleMode\]=useState\("walk"\)/);
  assert.match(walker, /const riding=vehicleMode==="ride",busy=\["approach","mount","dismount"\]\.includes\(vehicleMode\)/);
  assert.match(walker, /\{ready&&!menu&&vehicleMode==="walk"&&onPortal&&portalCover&&portals\.map/);
  assert.match(walker, /aria-disabled=\{busy\|\|undefined\}/);
  assert.match(walker, /onClick=\{\(\)=>\{if\(menu\|\|busy\)return;command\(riding\?"park":"approach"\)\}\}/);
});

test("vehicle target names the menu it controls", () => {
  // aria-expanded alone does not say which panel opens; aria-controls
  // must point at the menu's id (unique per scene), and must drop away
  // while riding/busy like haspopup/expanded do.
  assert.match(walker, /aria-controls=\{riding\|\|busy\?undefined:`walker-vehicle-menu-\$\{id\}`\}/);
  assert.match(walker, /className="walkerVehicleMenu" id=\{`walker-vehicle-menu-\$\{id\}`\}/);
});
