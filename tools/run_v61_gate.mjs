#!/usr/bin/env node
// Unified regression gate for the 6.2 tree on main (unreleased).
// Discovers tools/test_*.mjs and runs each with Node, sequentially.
// Synthetic data only: tests are expected to stay offline and fictional.
// This gate never touches the production site, database, or SAVE SLOT 001.
//
// Usage:
//   TZ=Asia/Tokyo node tools/run_v61_gate.mjs [--list] [--only <substring>] [--json]
// Child tests inherit TZ, defaulting to Asia/Tokyo when unset (repo convention:
// several suites assert Tokyo-day boundaries).
//                               [--dir <tools-dir>] [--timeout-ms <ms>]
// Exit codes: 0 = all discovered tests passed, 1 = at least one failed,
//             2 = no tests discovered (misconfiguration, never a pass).
import { readdirSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export function discoverTests(dir, only = "") {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => /^test_.+\.mjs$/.test(name))
    .filter((name) => !only || name.includes(only))
    .sort()
    .map((name) => join(dir, name));
}

export function summarize(results) {
  const passed = results.filter((r) => r.ok).length;
  return { total: results.length, passed, failed: results.length - passed };
}

export function nodeArgsFor(dir, file) {
  // Repo tests import app .ts via bundler-style extensionless paths and
  // document: node --import ./tools/ts-resolve-hook.mjs --test <file>.
  // Plain-script tests also run correctly under --test.
  const hook = join(dir, "ts-resolve-hook.mjs");
  return existsSync(hook) ? ["--import", hook, "--test", file] : [file];
}

export function runGate({ dir, only = "", timeoutMs = 120000, runner } = {}) {
  const files = discoverTests(dir, only);
  const run =
    runner ??
    ((file) => {
      const started = Date.now();
      const proc = spawnSync(process.execPath, nodeArgsFor(dir, file), {
        encoding: "utf8",
        timeout: timeoutMs,
        env: { ...process.env, TZ: process.env.TZ || "Asia/Tokyo" },
      });
      const tail = `${proc.stdout ?? ""}${proc.stderr ?? ""}`.trim().split("\n").slice(-5).join("\n");
      return {
        file,
        ok: proc.status === 0,
        status: proc.status,
        timedOut: proc.error?.code === "ETIMEDOUT",
        ms: Date.now() - started,
        tail,
      };
    });
  const results = files.map(run);
  return { files, results, summary: summarize(results) };
}

function parseArgs(argv) {
  const args = { list: false, json: false, only: "", dir: "", timeoutMs: 120000 };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--list") args.list = true;
    else if (a === "--json") args.json = true;
    else if (a === "--only") args.only = argv[++i] ?? "";
    else if (a === "--dir") args.dir = argv[++i] ?? "";
    else if (a === "--timeout-ms") args.timeoutMs = Number(argv[++i]) || args.timeoutMs;
    else throw new Error(`unknown argument: ${a}`);
  }
  return args;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = parseArgs(process.argv.slice(2));
  const dir = args.dir ? resolve(args.dir) : dirname(fileURLToPath(import.meta.url));
  if (args.list) {
    const files = discoverTests(dir, args.only);
    for (const f of files) console.log(f);
    console.log(`discovered ${files.length} test file(s) in ${dir}`);
    process.exit(files.length ? 0 : 2);
  }
  const { results, summary } = runGate({ dir, only: args.only, timeoutMs: args.timeoutMs });
  if (args.json) {
    console.log(JSON.stringify({ dir, summary, results }, null, 2));
  } else {
    for (const r of results) {
      console.log(`${r.ok ? "PASS" : "FAIL"} ${r.file} (${r.ms}ms${r.timedOut ? ", timeout" : ""})`);
      if (!r.ok && r.tail) console.log(r.tail.replace(/^/gm, "  "));
    }
    console.log(`gate: ${summary.passed}/${summary.total} passed, ${summary.failed} failed`);
  }
  process.exit(summary.total === 0 ? 2 : summary.failed ? 1 : 0);
}
