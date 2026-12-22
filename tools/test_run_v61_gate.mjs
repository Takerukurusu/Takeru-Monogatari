// Self-test for run_v61_gate.mjs. Fictional temp tests only, offline.
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { discoverTests, runGate, summarize } from "./run_v61_gate.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const gate = join(here, "run_v61_gate.mjs");
let passed = 0;
const check = (name, fn) => { fn(); passed += 1; console.log(`ok - ${name}`); };

const dir = mkdtempSync(join(tmpdir(), "v61-gate-"));
writeFileSync(join(dir, "test_alpha.mjs"), "console.log('alpha fictional pass');\n");
writeFileSync(join(dir, "test_beta.mjs"), "process.exit(3);\n");
writeFileSync(join(dir, "helper.mjs"), "process.exit(9);\n");
writeFileSync(join(dir, "test_notes.txt"), "not a test\n");

check("discovery finds only test_*.mjs, sorted", () => {
  assert.deepEqual(discoverTests(dir).map((f) => f.split("/").pop()),
    ["test_alpha.mjs", "test_beta.mjs"]);
});
check("discovery --only filter", () => {
  assert.equal(discoverTests(dir, "alpha").length, 1);
  assert.equal(discoverTests(dir, "missing").length, 0);
});
check("missing dir discovers nothing (never a pass)", () => {
  assert.deepEqual(discoverTests(join(dir, "nope")), []);
});
check("summarize counts", () => {
  assert.deepEqual(summarize([{ ok: true }, { ok: false }, { ok: true }]),
    { total: 3, passed: 2, failed: 1 });
});
check("runGate reports pass and fail honestly", () => {
  const { summary, results } = runGate({ dir });
  assert.deepEqual(summary, { total: 2, passed: 1, failed: 1 });
  assert.equal(results.find((r) => r.file.endsWith("test_beta.mjs")).status, 3);
});
check("CLI --list exits 0 and lists files", () => {
  const p = spawnSync(process.execPath, [gate, "--dir", dir, "--list"], { encoding: "utf8" });
  assert.equal(p.status, 0);
  assert.match(p.stdout, /test_alpha\.mjs/);
  assert.match(p.stdout, /discovered 2/);
});
check("CLI exits 1 when a test fails", () => {
  const p = spawnSync(process.execPath, [gate, "--dir", dir], { encoding: "utf8" });
  assert.equal(p.status, 1);
  assert.match(p.stdout, /gate: 1\/2 passed, 1 failed/);
});
check("CLI --only passing subset exits 0", () => {
  const p = spawnSync(process.execPath, [gate, "--dir", dir, "--only", "alpha"], { encoding: "utf8" });
  assert.equal(p.status, 0);
  assert.match(p.stdout, /gate: 1\/1 passed, 0 failed/);
});
check("CLI empty discovery exits 2, not 0", () => {
  const p = spawnSync(process.execPath, [gate, "--dir", dir, "--only", "missing"], { encoding: "utf8" });
  assert.equal(p.status, 2);
});
check("CLI --json emits parseable summary", () => {
  const p = spawnSync(process.execPath, [gate, "--dir", dir, "--only", "alpha", "--json"], { encoding: "utf8" });
  assert.equal(p.status, 0);
  assert.deepEqual(JSON.parse(p.stdout).summary, { total: 1, passed: 1, failed: 0 });
});

check("child tests default to TZ=Asia/Tokyo", () => {
  const tzDir = mkdtempSync(join(tmpdir(), "v61-gate-tz-"));
  writeFileSync(join(tzDir, "test_tz.mjs"),
    "if (process.env.TZ !== 'Asia/Tokyo') process.exit(4);\n");
  const saved = process.env.TZ;
  delete process.env.TZ;
  try {
    assert.equal(runGate({ dir: tzDir }).summary.failed, 0);
  } finally {
    if (saved !== undefined) process.env.TZ = saved;
  }
});

console.log(`test_run_v61_gate: ${passed}/11 PASS`);
