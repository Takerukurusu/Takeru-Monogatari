import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

export const REQUIRED_LOOK_COUNT = 109;
export const CANONICAL_SET_HASH = "b158611ad4878900a65828f2a30a922649b295049e155dc3ee8d66ac2661a28a";

export function canonicalSetHash(keys) {
  const sorted = [...keys].sort((a, b) => a.localeCompare(b));
  return createHash("sha256").update(JSON.stringify(sorted)).digest("hex");
}

export function loadLookContract() {
  const contract = JSON.parse(readFileSync(join(here, "contract-190.json"), "utf8"));
  const hash = canonicalSetHash(contract.looks.map((look) => look.key));
  if (hash !== CANONICAL_SET_HASH || contract.canonicalSetHash !== CANONICAL_SET_HASH) {
    throw new Error(`fixed 190 contract hash mismatch: ${hash}`);
  }
  if (contract.looks.length !== REQUIRED_LOOK_COUNT) {
    throw new Error(`fixed 190 contract look count ${contract.looks.length}`);
  }
  if (!contract.requiredActions?.every((action) => Array.isArray(action.frames) && action.frames.length > 0)) {
    throw new Error("fixed 190 contract requires non-empty action frames");
  }
  if (!contract.privateSources || Object.keys(contract.privateSources).length === 0) {
    throw new Error("fixed 190 contract requires a non-empty private source map");
  }
  return contract;
}

export function lookByKey(contract = loadLookContract()) {
  return new Map(contract.looks.map((look) => [look.key, look]));
}
