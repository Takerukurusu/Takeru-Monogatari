import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

export function loadThresholds(path = join(here, "thresholds.json")) {
  return JSON.parse(readFileSync(path, "utf8"));
}
