import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const src = readFileSync(new URL("../sites-v23/app/vault.tsx", import.meta.url), "utf8");

test("vault restore confirmation is announced and focus lands on cancel", () => {
  // The pending restore/undo/import confirmation changes progress and EXP.
  // Screen readers must hear what will happen, and keyboard focus must move
  // to the safe choice (cancel), never straight onto "confirm execute".
  assert.match(src, /const cancelRef=useRef<HTMLButtonElement\|null>\(null\)/);
  assert.match(src, /useEffect\(\(\)=>\{if\(pending\)cancelRef\.current\?\.focus\(\)\},\[pending\]\)/);
  assert.match(src, /<div className="warning" role="alertdialog" aria-labelledby="vault-pending-label" aria-describedby="vault-pending-desc"/);
  assert.match(src, /<strong id="vault-pending-label">\{pending\.label\}<\/strong>/);
  assert.match(src, /<p id="vault-pending-desc">/);
  assert.match(src, /<button ref=\{cancelRef\} type="button" disabled=\{working\} onClick=\{\(\)=>P\(null\)\}>/);
});

test("vault confirmation Escape cancels and every button is a plain button", () => {
  // Escape is the keyboard way out of the confirmation, but not while a
  // restore request is already running.
  assert.match(src, /onKeyDown=\{e=>\{if\(e\.key==="Escape"&&!working\)P\(null\)\}\}/);
  const buttons = src.match(/<button\b[^>]*>/g) || [];
  assert.ok(buttons.length >= 9, `expected at least 9 buttons, got ${buttons.length}`);
  for (const b of buttons) assert.match(b, /type="button"/, b);
});
