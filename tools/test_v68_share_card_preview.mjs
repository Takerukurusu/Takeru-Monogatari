import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const src = readFileSync(new URL("../sites-v23/app/share-card.tsx", import.meta.url), "utf8");

test("share card preview keeps keyboard focus instead of dropping it", () => {
  // Generating unmounts the generate button; closing unmounts the preview
  // actions. Focus must land on the save link when the preview appears and
  // return to the generate button when it closes, not fall back to <body>.
  assert.match(src, /const saveRef=useRef<HTMLAnchorElement\|null>\(null\)/);
  assert.match(src, /const generateRef=useRef<HTMLButtonElement\|null>\(null\)/);
  assert.match(src, /useEffect\(\(\)=>\{if\(frozen\)saveRef\.current\?\.focus\(\)/);
  assert.match(src, /else if\(restoreFocus\.current\)\{restoreFocus\.current=false;generateRef\.current\?\.focus\(\)\}/);
  assert.match(src, /<a ref=\{saveRef\} href=\{frozen\.url\} download=/);
  assert.match(src, /<button ref=\{generateRef\} type="button" className="add" onClick=\{draw\}>/);
  assert.match(src, /onClick=\{\(\)=>\{restoreFocus\.current=true;setFrozen\(null\)\}\}/);
});

test("share card buttons are plain buttons and preview alt carries card data", () => {
  const buttons = src.match(/<button\b[^>]*>/g) || [];
  assert.ok(buttons.length >= 4, `expected at least 4 buttons, got ${buttons.length}`);
  for (const b of buttons) assert.match(b, /type="button"/, b);
  // Screen readers get the frozen card's level/EXP/completions from the
  // preview alt; the opt-in title is not repeated in alt text.
  const alt = src.match(/alt=\{[^}]*\}/)?.[0] || "";
  assert.match(alt, /frozen\.card\.lv/);
  assert.match(alt, /frozen\.card\.exp/);
  assert.match(alt, /frozen\.card\.done/);
  assert.doesNotMatch(alt, /frozen\.card\.title/);
});
