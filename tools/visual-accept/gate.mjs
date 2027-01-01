// Diagnostic report and release gate stay separate. HOLD remains until a
// reviewer accepts a private 109-combo run. This helper only decides exit code.

const SEVERE = new Set([
  "slot-mismatch",
  "missing-slot",
  "layer-mismatch",
  "renderer-mismatch",
  "stale-trial",
  "stale-ride",
  "rider-outfit-mismatch",
  "missing-capture",
  "missing-frame",
  "duplicate-key",
  "look-count",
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
  if (findings.some((f) => f.kind === "missing-capture" || f.kind === "missing-frame" || f.kind === "duplicate-key")) {
    return 1;
  }
  if (mode === "adapter") {
    if (unresolvedRequired.length) return 1;
    if (findings.some((f) => SEVERE.has(f.kind) && !f.knownFailure && !f.review)) return 1;
  }
  return 0;
}
