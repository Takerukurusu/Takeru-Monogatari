// Adapter coverage comes from the fixed 190 contract, not from adapter self-report.
import { loadLookContract, REQUIRED_LOOK_COUNT } from "./contract.mjs";

export { REQUIRED_LOOK_COUNT };
export const REQUIRED_DIRECTIONS = ["down", "up", "left", "right"];

export function canonicalCaptureKey(combo) {
  const look = combo.lookKey ?? combo.lookId ?? combo.outfit ?? combo.cat ?? "";
  return [combo.kind, look, combo.direction, combo.pose, String(combo.frame)].join("|");
}

function captureMap(captures) {
  if (!captures) return new Map();
  if (captures instanceof Map) return captures;
  return new Map(Object.entries(captures));
}

function lookKeyOf(combo) {
  return combo.lookKey ?? combo.lookId ?? combo.outfit ?? "";
}

export function validateAdapterCoverage({ enumerated, captures } = {}) {
  const contract = loadLookContract();
  const findings = [];
  const heroes = enumerated?.heroes ?? [];
  const riding = enumerated?.riding ?? [];
  const companions = enumerated?.companions ?? [];
  const combos = [...heroes, ...riding, ...companions];
  const expectedKeys = contract.looks.map((look) => look.key).sort((a, b) => a.localeCompare(b));
  const reported = enumerated?.lookKeys
    ? [...enumerated.lookKeys]
    : [...new Set([...heroes, ...riding].map(lookKeyOf).filter(Boolean))];
  const actualKeys = [...new Set(reported)].sort((a, b) => a.localeCompare(b));
  if (actualKeys.length !== expectedKeys.length || actualKeys.some((key, i) => key !== expectedKeys[i])) {
    findings.push({
      kind: "look-set",
      expected: expectedKeys.length,
      actual: actualKeys.length,
    });
  }
  if (actualKeys.length !== REQUIRED_LOOK_COUNT) {
    findings.push({ kind: "look-count", expected: REQUIRED_LOOK_COUNT, actual: actualKeys.length });
  }

  const requiredActions = contract.requiredActions;
  const frameCount = requiredActions.reduce((n, action) => n + action.frames.length, 0);
  const seen = new Set();
  for (const combo of combos) {
    const key = canonicalCaptureKey(combo);
    if (seen.has(key)) findings.push({ kind: "duplicate-key", key });
    seen.add(key);
  }

  for (const look of expectedKeys) {
    for (const direction of contract.directions) {
      for (const action of requiredActions) {
        for (const frame of action.frames) {
          const key = [action.kind, look, direction, action.pose, String(frame)].join("|");
          if (!seen.has(key)) findings.push({ kind: "missing-frame", key });
        }
      }
    }
  }

  const caps = captureMap(captures);
  for (const combo of combos) {
    const key = canonicalCaptureKey(combo);
    if (!caps.get(key)?.image) findings.push({ kind: "missing-capture", key });
  }
  for (const look of expectedKeys) {
    for (const direction of contract.directions) {
      for (const action of requiredActions) {
        for (const frame of action.frames) {
          const key = [action.kind, look, direction, action.pose, String(frame)].join("|");
          if (!caps.get(key)?.image) findings.push({ kind: "missing-capture", key });
        }
      }
    }
  }

  return {
    ok: findings.length === 0,
    findings,
    lookCount: actualKeys.length,
    expectedCaptures: REQUIRED_LOOK_COUNT * contract.directions.length * frameCount,
    uniqueKeys: seen.size,
    canonicalSetHash: contract.canonicalSetHash,
  };
}
