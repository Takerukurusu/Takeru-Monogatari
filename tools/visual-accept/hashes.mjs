import { existsSync } from "node:fs";
import { join } from "node:path";
import { compareHashes as compareHashesBase, sha256File } from "./detectors.mjs";

export function buildHashCheckList({ baseline = {}, declaredSources = [], approvedManifest = null } = {}) {
  const files = new Set();
  for (const file of Object.keys(baseline.files ?? {})) files.add(file);
  for (const file of declaredSources) files.add(file);
  for (const file of approvedManifest?.files ?? []) files.add(file);
  return [...files].sort();
}

export function compareHashes(root, baseline, files, { combosByFile = {} } = {}) {
  const result = compareHashesBase(root, baseline, files);
  const missingCombos = {};
  for (const file of result.missing) missingCombos[file] = combosByFile[file] ?? [];
  return { ...result, missingCombos };
}

export function comparePrivateHashes(root, expectedMap = {}, { declaredSources = [] } = {}) {
  const changed = [];
  const missing = [];
  const unapproved = [];
  const current = {};
  for (const [file, expected] of Object.entries(expectedMap ?? {})) {
    const path = join(root, file);
    if (!existsSync(path)) {
      missing.push(file);
      continue;
    }
    const hash = sha256File(path);
    current[file] = hash;
    if (hash !== expected) changed.push(file);
  }
  for (const file of declaredSources) {
    if (!Object.prototype.hasOwnProperty.call(expectedMap ?? {}, file)) unapproved.push(file);
  }
  missing.sort();
  changed.sort();
  unapproved.sort();
  return {
    ok: changed.length === 0 && missing.length === 0 && unapproved.length === 0,
    changed,
    missing,
    unapproved,
    current,
  };
}

export function verifyPrivateSources(root, { declaredSources = [], expectedMap = null, contract = null } = {}) {
  const fixed = contract?.privateSources ?? {};
  if (!fixed || Object.keys(fixed).length === 0) {
    return { ok: false, changed: [], missing: ["<fixed-private-sources>"], unapproved: [], current: {} };
  }
  const map = { ...fixed };
  if (expectedMap) {
    for (const [file, hash] of Object.entries(expectedMap)) {
      if (map[file] && map[file] !== hash) {
        return { ok: false, changed: [file], missing: [], unapproved: [], current: {} };
      }
      map[file] = hash;
    }
  }
  const declared = [...new Set([...(declaredSources ?? []), ...Object.keys(fixed)])];
  return comparePrivateHashes(root, map, { declaredSources: declared });
}
