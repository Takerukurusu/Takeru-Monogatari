// Adapter coverage. Counts unique look IDs and required frames; array length
// or a self-reported total is not enough. No private asset names live here.

export const REQUIRED_LOOK_COUNT = 109;
export const REQUIRED_DIRECTIONS = ["down", "up", "left", "right"];

export function canonicalCaptureKey(combo) {
  const look = combo.lookId ?? combo.outfit ?? combo.cat ?? "";
  return [combo.kind, look, combo.direction, combo.pose, String(combo.frame)].join("|");
}

function captureMap(captures) {
  if (!captures) return new Map();
  if (captures instanceof Map) return captures;
  return new Map(Object.entries(captures));
}

export function validateAdapterCoverage({
  enumerated,
  captures,
  requiredLookCount = REQUIRED_LOOK_COUNT,
} = {}) {
  const findings = [];
  const heroes = enumerated?.heroes ?? [];
  const riding = enumerated?.riding ?? [];
  const companions = enumerated?.companions ?? [];
  const combos = [...heroes, ...riding, ...companions];
  const lookIds = [...new Set(heroes.map((combo) => combo.lookId ?? combo.outfit).filter((id) => id != null && id !== ""))];
  if (lookIds.length !== requiredLookCount) {
    findings.push({ kind: "look-count", expected: requiredLookCount, actual: lookIds.length });
  }

  const requiredActions = enumerated?.requiredActions;
  if (!Array.isArray(requiredActions) || requiredActions.length === 0) {
    findings.push({ kind: "missing-required-actions" });
  }

  const seen = new Set();
  for (const combo of combos) {
    const key = canonicalCaptureKey(combo);
    if (seen.has(key)) findings.push({ kind: "duplicate-key", key });
    seen.add(key);
  }

  const frameCount = (requiredActions ?? []).reduce((n, action) => n + (action.frames?.length ?? 0), 0);
  for (const look of lookIds) {
    for (const direction of REQUIRED_DIRECTIONS) {
      for (const action of requiredActions ?? []) {
        for (const frame of action.frames ?? []) {
          const key = [action.kind, look, direction, action.pose, String(frame)].join("|");
          if (!seen.has(key)) findings.push({ kind: "missing-frame", key });
        }
      }
    }
  }

  const caps = captureMap(captures);
  const captureSeen = new Set();
  for (const key of caps.keys()) {
    if (captureSeen.has(key)) findings.push({ kind: "duplicate-key", key, source: "capture" });
    captureSeen.add(key);
  }
  for (const combo of combos) {
    const key = canonicalCaptureKey(combo);
    const cap = caps.get(key);
    if (!cap?.image) findings.push({ kind: "missing-capture", key });
  }

  return {
    ok: findings.length === 0,
    findings,
    lookCount: lookIds.length,
    expectedCaptures: requiredLookCount * REQUIRED_DIRECTIONS.length * frameCount,
    uniqueKeys: seen.size,
  };
}
