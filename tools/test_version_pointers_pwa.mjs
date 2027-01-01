// PWA version pointers (#95/#257): CHANGELOG's newest entry is the single
// source for the current release (same rule as the baselines guard in
// tools/check.py). The offline reader title, the web app manifest names,
// the service worker offline fallback text and its cache name hard-code
// the major.minor version, so a release bump that misses one of them
// would ship a stale version label or keep serving the old cache.
// This guard fails until all four move together with CHANGELOG.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");

const changelog = read("CHANGELOG.md");
const match = changelog.match(/^## (\d+)\.(\d+)\.\d+ · Sites V\d+ ·/m);
assert.ok(match, "CHANGELOG newest entry names version and Sites build");
const [, major, minor] = match;
const version = `${major}.${minor}`;

function labelledVersions(source, label) {
  const found = [...source.matchAll(/猛物語 (\d+\.\d+)/g)].map((m) => m[1]);
  assert.ok(found.length > 0, `${label} carries a 猛物語 version label`);
  return found;
}

test("offline reader title matches the current release", () => {
  const reader = read("sites-v23", "public", "reader.html");
  for (const found of labelledVersions(reader, "reader.html")) {
    assert.equal(found, version, "reader.html title version");
  }
});

test("manifest name and short_name match the current release", () => {
  const manifest = JSON.parse(read("sites-v23", "public", "manifest.webmanifest"));
  for (const field of ["name", "short_name"]) {
    for (const found of labelledVersions(manifest[field] ?? "", `manifest ${field}`)) {
      assert.equal(found, version, `manifest ${field} version`);
    }
  }
});

test("service worker fallback text and cache name match the current release", () => {
  const sw = read("sites-v23", "public", "mou-sw.js");
  for (const found of labelledVersions(sw, "mou-sw.js")) {
    assert.equal(found, version, "mou-sw.js fallback version");
  }
  assert.match(
    sw,
    new RegExp(`"mou-art-takeru-monogatari-v${major}${minor}-\\d+"`),
    "mou-sw.js cache name carries the current major/minor so old caches are dropped",
  );
});
