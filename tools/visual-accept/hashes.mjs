import { compareHashes as compareHashesBase } from "./detectors.mjs";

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
