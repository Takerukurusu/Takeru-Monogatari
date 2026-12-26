// Fictional CI structural output gate (AS-01); not a private-inventory privacy certification.
// No access to a production database, credentials, real inventory or live site.
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const checker = fileURLToPath(new URL("../../tools/check.py", import.meta.url));
const defaultOutput = fileURLToPath(new URL("../dist/client", import.meta.url));
const marker = "FICTIONAL-CI-MARKER-NOT-IN-OUTPUT-20261227";

export function auditFixtureClient({
  enabled = process.env.TM_CI_FIXTURE === "1",
  output = defaultOutput,
  stdio = "inherit",
} = {}) {
  if (!enabled) return { skipped: true, status: 0 };
  const dir = mkdtempSync(join(tmpdir(), "mou-ci-client-"));
  try {
    const inventory = join(dir, "fictional-inventory.json");
    writeFileSync(inventory, JSON.stringify({
      version: 1, text: [marker], sha256: [],
    }), { mode: 0o600 });
    const result = spawnSync("python3", ["-B", checker, "--client", output, inventory], {
      stdio, encoding: "utf8", timeout: 120_000,
    });
    return { skipped: false, status: result.status ?? 1, error: result.error,
      stdout: result.stdout, stderr: result.stderr };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = auditFixtureClient();
  if (result.error) console.error("CI client audit could not run:", result.error.message);
  // A missing/failed checker, missing output or signal must never pass in CI.
  process.exitCode = result.status;
}
