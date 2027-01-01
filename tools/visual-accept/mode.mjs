import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

export const LEGACY_LABEL =
  "legacy public-runtime only; not valid for 6.8 acceptance";

const NATIVE_MARKERS = ["compileNativeMix", "prepareNativeWalk", "prepareNativeRide"];

function walkFiles(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".git" || name === "dist") continue;
    const path = join(dir, name);
    const st = statSync(path);
    if (st.isDirectory()) walkFiles(path, out);
    else if (/\.(mjs|js|ts|tsx)$/.test(name)) out.push(path);
  }
  return out;
}

export function sourceHasNativeMix(sourceRoot) {
  const roots = [join(sourceRoot, "sites-v23", "app"), join(sourceRoot, "app")].filter((dir) => existsSync(dir));
  if (!roots.length) roots.push(sourceRoot);
  for (const root of roots) {
    for (const file of walkFiles(root)) {
      const text = readFileSync(file, "utf8");
      if (NATIVE_MARKERS.every((marker) => text.includes(marker))) return true;
    }
  }
  return false;
}

export function resolveRunMode({ source, adapter } = {}) {
  if (adapter) return { id: "adapter", label: "adapter private-runtime capture" };
  if (source && sourceHasNativeMix(source)) {
    throw new Error(
      "native-mix runtime detected in --source; refusing to enumerate the legacy catalog. Pass --adapter with a private adapter that implements the visual-accept contract.",
    );
  }
  return { id: "legacy", label: LEGACY_LABEL };
}

export function shouldCheckForcedMirror(modeId) {
  return modeId === "legacy";
}
