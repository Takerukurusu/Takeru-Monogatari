// Diagnostic report and release gate stay separate. HOLD remains until a
// reviewer accepts a private 109-combo run. Severe defects cannot be masked
// by review:true or knownFailure.

const SEVERE = new Set([
  "empty-frame",
  "interior-hole",
  "interior-seam",
  "extra-limb",
  "white-fringe",
  "hand-bar-distance",
  "generic-rider",
  "heel-height",
  "missing-texture",
  "slot-mismatch",
  "missing-slot",
  "extra-slot",
  "layer-mismatch",
  "renderer-mismatch",
  "stale-trial",
  "stale-ride",
  "rider-outfit-mismatch",
  "missing-capture",
  "missing-frame",
  "duplicate-key",
  "look-count",
  "look-set",
  "missing-required-actions",
  "hash-change",
  "hash-missing",
  "frame-hash-change",
  "private-hash-change",
  "private-hash-missing",
  "unapproved-source",
  "unresolved-required-layer",
]);

export function gateExitCode({
  mode,
  findings = [],
  unresolvedRequired = [],
  hashOk = true,
  coverageOk = true,
} = {}) {
  if (!hashOk || !coverageOk) return 1;
  if (unresolvedRequired.length) return 1;
  if (findings.some((f) => SEVERE.has(f.kind))) return 1;
  if (mode === "adapter" && findings.some((f) => !f.review)) return 1;
  return 0;
}
