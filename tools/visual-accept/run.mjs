#!/usr/bin/env node
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { enumerateCombos, publicFile, publicDir } from "./enumerate.mjs";
import { loadThresholds } from "./thresholds.mjs";
import {
  detectSeams,
  detectLimbs,
  detectConsistency,
  detectMirror,
  detectRiding,
  detectCompanionOverlap,
  detectConfirmedLook,
  detectMissingTexture,
  sha256File,
  measureHeels,
} from "./detectors.mjs";
import { encodePng } from "./png.mjs";
import { decodeImageFile, cropFrame, flipX } from "./decode.mjs";
import { renderHeroCombo, renderRideCombo, contactSheet } from "./render.mjs";
import { LEGACY_LABEL, resolveRunMode, shouldCheckForcedMirror } from "./mode.mjs";
import { loadAdapter } from "./adapter-contract.mjs";
import { buildHashCheckList, compareHashes, verifyPrivateSources } from "./hashes.mjs";
import { canonicalCaptureKey, validateAdapterCoverage } from "./coverage.mjs";
import { gateExitCode } from "./gate.mjs";
import { loadLookContract } from "./contract.mjs";

const here = dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
  const args = {
    source: resolve(here, "../.."),
    out: "",
    writeBaseline: false,
    companion: "rourou",
    adapter: "",
    approvedManifest: "",
    privateHashes: "",
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--source") args.source = resolve(argv[++i]);
    else if (a === "--out") args.out = resolve(argv[++i]);
    else if (a === "--write-baseline") args.writeBaseline = true;
    else if (a === "--companion") args.companion = argv[++i];
    else if (a === "--adapter") args.adapter = resolve(argv[++i]);
    else if (a === "--approved-manifest") args.approvedManifest = resolve(argv[++i]);
    else if (a === "--private-hashes") args.privateHashes = resolve(argv[++i]);
    else throw new Error(`unknown argument: ${a}`);
  }
  if (!args.out) args.out = join(args.source, "tools/visual-accept/out");
  return args;
}

function lookRef(c) {
  return c.lookKey ?? c.lookId ?? c.outfit ?? c.cat ?? "";
}

function comboKey(c) {
  return [c.kind, lookRef(c), c.direction, c.pose, c.frame].join("_");
}

function declaredHashFiles(enumerated) {
  const files = [];
  for (const src of enumerated.sources ?? []) {
    const clean = String(src).split("?")[0].replace(/^\//, "");
    files.push(clean.startsWith("sites-v23/") ? clean : join("sites-v23/public", clean));
  }
  files.push("sites-v23/app/walker-art-catalog.json");
  return [...new Set(files)].sort();
}

function combosByFile(enumerated) {
  const map = {};
  const add = (file, combo) => {
    if (!map[file]) map[file] = [];
    map[file].push(combo);
  };
  for (const combo of enumerated.heroes ?? []) {
    const src = combo.spec?.src?.split("?")[0]?.replace(/^\//, "");
    if (src) add(join("sites-v23/public", src), comboKey(combo));
  }
  for (const combo of enumerated.riding ?? []) {
    for (const src of [
      "sites-v23/public/vehicle-v66/front-rear-v6-alpha-v2.png",
      "sites-v23/public/vehicle-v66/side-v9-master.webp",
    ]) {
      add(src, `ride_${combo.outfit}_${combo.direction}`);
    }
  }
  return map;
}

function hashFrames(root, enumerated) {
  const frames = {};
  for (const combo of enumerated.heroes) {
    if (!combo.spec) continue;
    const image = renderHeroCombo(root, combo);
    frames[comboKey(combo)] = sha256FileFromRgba(image);
  }
  return frames;
}

function sha256FileFromRgba(image) {
  return createHash("sha256").update(Buffer.from(image.data.buffer, image.data.byteOffset, image.data.byteLength)).digest("hex");
}

function loadRideImages(root) {
  const pub = publicDir(root);
  const sidePath = join(pub, "vehicle-v66/side-v9-master.webp");
  const frPath = join(pub, "vehicle-v66/front-rear-v6-alpha-v2.png");
  return {
    side: existsSync(sidePath) ? decodeImageFile(sidePath) : null,
    frontRear: existsSync(frPath) ? decodeImageFile(frPath) : null,
  };
}

function writePng(path, image) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, encodePng(image));
}

function markdownSummary(report) {
  const lines = [
    "# 视觉验收摘要",
    "",
    `- 模式：\`${report.mode}\` · ${report.label}`,
    `- 源树：\`${report.source}\``,
    `- 组合数：英雄 ${report.counts.heroes}，骑行 ${report.counts.riding}，伙伴 ${report.counts.companions}，合计 ${report.counts.total}`,
    `- 缺陷条数：${report.findings.length}`,
    `- 哈希变更：${report.hashes.changed.length ? report.hashes.changed.join(", ") : "无"}`,
    `- 哈希缺失：${report.hashes.missing.length ? report.hashes.missing.join(", ") : "无"}`,
    "",
    "## 缺陷",
    "",
  ];
  if (!report.findings.length) lines.push("无。");
  const grouped = new Map();
  for (const f of report.findings) {
    const key = `${f.combo} · ${f.detector} · ${f.kind}`;
    grouped.set(key, (grouped.get(key) ?? 0) + 1);
  }
  for (const [key, n] of grouped) {
    const sample = report.findings.find((f) => `${f.combo} · ${f.detector} · ${f.kind}` === key);
    lines.push(`- \`${key}\`${n > 1 ? ` ×${n}` : ""}${sample?.knownFailure ? " · 已知失败" : ""}${sample?.detail ? ` · ${sample.detail}` : ""}`);
  }
  lines.push("", "## 阈值", "", "见 `tools/visual-accept/thresholds.json`。未把阈值调到让 main 通过。", "");
  if (report.mode === "legacy") {
    lines.push("本报告是 **legacy public-runtime only**，**not valid for 6.8 acceptance**。", "");
  }
  return lines.join("\n");
}

async function captureAdapterCombos(adapter, root, enumerated, outDir) {
  const captured = new Map();
  const duplicates = [];
  for (const combo of [...(enumerated.heroes ?? []), ...(enumerated.riding ?? []), ...(enumerated.companions ?? [])]) {
    const key = canonicalCaptureKey(combo);
    if (captured.has(key)) duplicates.push(key);
    const cap = await adapter.captureCombo(root, combo);
    captured.set(key, cap);
    if (cap?.image) writePng(join(outDir, "adapter", `${key.replaceAll("|", "_")}.png`), cap.image);
  }
  return { captured, duplicates };
}

export async function runAccept(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const mode = resolveRunMode({ source: args.source, adapter: args.adapter });
  const cfg = loadThresholds();
  const adapter = mode.id === "adapter" ? await loadAdapter(pathToFileURL(args.adapter).href) : null;
  const contract = adapter ? loadLookContract() : null;
  const enumerated = adapter ? await adapter.enumerateCombos(args.source) : enumerateCombos(args.source);
  enumerated.root = enumerated.root ?? args.source;
  mkdirSync(args.out, { recursive: true });
  console.log(mode.label);
  const findings = [];
  const unresolvedRequired = [];
  const heroImages = new Map();
  const idleRef = new Map();
  const adapterCapture = adapter ? await captureAdapterCombos(adapter, enumerated.root, enumerated, args.out) : null;
  const captures = adapterCapture?.captured ?? null;
  const coverage = adapter
    ? validateAdapterCoverage({ enumerated, captures })
    : { ok: true, findings: [], lookCount: 0, expectedCaptures: 0 };
  if (adapter) {
    for (const f of coverage.findings) findings.push({ combo: f.key ?? "coverage", detector: "coverage", ...f });
    for (const key of adapterCapture.duplicates) findings.push({ combo: key, detector: "coverage", kind: "duplicate-key" });
  }

  const confirmedByLook = new Map((contract?.looks ?? enumerated.confirmedLooks ?? []).map((look) => [look.key ?? look.lookId, look]));

  for (const combo of enumerated.heroes) {
    const cap = captures?.get(canonicalCaptureKey(combo));
    let image = null;
    if (adapter) {
      if (!cap?.image) {
        findings.push({ combo: canonicalCaptureKey(combo), detector: "coverage", kind: "missing-capture" });
        continue;
      }
      image = cap.image;
      if (!cap.masks?.body) {
        unresolvedRequired.push(`${canonicalCaptureKey(combo)}:body`);
        findings.push({ combo: canonicalCaptureKey(combo), detector: "layers", kind: "unresolved-required-layer", layer: "body" });
      }
      const confirmed = confirmedByLook.get(lookRef(combo));
      const look = detectConfirmedLook({
        confirmed,
        actual: cap.look,
        phase: cap.phase ?? "walk",
      });
      for (const f of look.findings) findings.push({ combo: canonicalCaptureKey(combo), detector: "slots", ...f });
    } else {
      try {
        image = renderHeroCombo(enumerated.root, combo);
      } catch (err) {
        findings.push({ combo: comboKey(combo), detector: "coverage", kind: "missing-capture", detail: String(err.message ?? err) });
        continue;
      }
      if (!image) {
        findings.push({ combo: comboKey(combo), detector: "coverage", kind: "missing-capture" });
        continue;
      }
    }
    if (cap?.masks) image.masks = cap.masks;
    heroImages.set(comboKey(combo), image);
    const rel = join("heroes", `look_${lookRef(combo)}`, `${combo.direction}_${combo.pose}_${combo.frame}.png`);
    writePng(join(args.out, rel), image);
    if (combo.pose === "idle" && combo.frame === (combo.spec?.idle?.[0] ?? combo.frame ?? 0)) {
      idleRef.set(`${lookRef(combo)}:${combo.direction}`, image);
    }
    const seams = detectSeams(image, cfg);
    for (const f of seams.findings) findings.push({ combo: comboKey(combo), detector: "seams", ...f });
    const ref = idleRef.get(`${lookRef(combo)}:${combo.direction}`) ?? image;
    const limbs = detectLimbs(image, ref, cfg, combo.pose);
    for (const f of limbs.findings) findings.push({ combo: comboKey(combo), detector: "limbs", ...f });
    const heels = measureHeels(image, cap?.masks ?? image.masks ?? null, cfg);
    if (heels.status === "unresolved") {
      findings.push({ combo: comboKey(combo), detector: "consistency", kind: "heel-height", status: "unresolved", review: true });
      unresolvedRequired.push(`${comboKey(combo)}:heel`);
    }
  }

  const looks = [...new Set(enumerated.heroes.map((h) => lookRef(h)))];
  for (const look of looks) {
    const frames = {};
    for (const direction of ["down", "up", "left", "right"]) {
      const idle = enumerated.heroes.find((h) => lookRef(h) === look && h.direction === direction && h.pose === "idle");
      if (idle) frames[direction] = heroImages.get(comboKey(idle));
    }
    const cons = detectConsistency(frames, cfg);
    for (const f of cons.findings) findings.push({ combo: `hero_${look}_idle_cross`, detector: "consistency", ...f });
    if (shouldCheckForcedMirror(mode.id) && frames.left && frames.right) {
      const mir = detectMirror(frames.left, frames.right, cfg);
      for (const f of mir.findings) findings.push({ combo: `hero_${look}_left_vs_right`, detector: "mirror", ...f, matchScore: mir.matchScore, asymmetryScore: mir.asymmetryScore });
      findings.push({
        combo: `hero_${look}_left_vs_right`,
        detector: "mirror",
        kind: "asymmetry-score",
        review: true,
        matchScore: mir.matchScore,
        asymmetryScore: mir.asymmetryScore,
      });
    }
    const sheetFrames = enumerated.heroes.filter((h) => lookRef(h) === look).map((h) => heroImages.get(comboKey(h))).filter(Boolean);
    if (sheetFrames.length) writePng(join(args.out, "sheets", `look_${look}.png`), contactSheet(sheetFrames));
  }

  const rideByKey = new Map();
  if (adapter) {
    for (const combo of enumerated.riding ?? []) {
      const key = canonicalCaptureKey(combo);
      const cap = captures.get(key);
      if (!cap?.image) {
        findings.push({ combo: key, detector: "coverage", kind: "missing-capture" });
        continue;
      }
      rideByKey.set(key, cap);
      writePng(join(args.out, "ride", `${key.replaceAll("|", "_")}.png`), cap.image);
      const confirmed = confirmedByLook.get(lookRef(combo));
      const look = detectConfirmedLook({
        confirmed,
        actual: cap.look ?? cap.rider?.look,
        phase: cap.phase ?? "ride",
      });
      for (const f of look.findings) findings.push({ combo: key, detector: "slots", ...f });
    }
  } else {
    const rideImages = loadRideImages(enumerated.root);
    for (const combo of enumerated.riding ?? []) {
      const image = renderRideCombo(enumerated.root, combo, rideImages);
      if (!image) {
        findings.push({ combo: comboKey(combo), detector: "coverage", kind: "missing-capture" });
        continue;
      }
      rideByKey.set(comboKey(combo), { image, rider: null });
      writePng(join(args.out, "ride", `outfit${combo.outfit}_${combo.direction}_${combo.frame ?? 0}.png`), image);
    }
  }
  const rideLooks = [...new Set((enumerated.riding ?? []).map((r) => lookRef(r)))];
  for (const combo of enumerated.riding ?? []) {
    const key = adapter ? canonicalCaptureKey(combo) : comboKey(combo);
    const rideCap = rideByKey.get(key);
    const walk = enumerated.heroes.find((h) => lookRef(h) === lookRef(combo) && h.direction === combo.direction && h.pose === "idle");
    if (!rideCap?.image || !walk) {
      findings.push({
        combo: key,
        detector: "coverage",
        kind: !rideCap?.image ? "missing-capture" : "missing-frame",
      });
      continue;
    }
    const other = rideLooks.find((id) => id !== lookRef(combo));
    const otherCombo = other
      ? (enumerated.riding ?? []).find((r) => lookRef(r) === other && r.direction === combo.direction && r.frame === combo.frame)
      : null;
    const otherKey = otherCombo ? (adapter ? canonicalCaptureKey(otherCombo) : comboKey(otherCombo)) : null;
    const riding = detectRiding(
      {
        mode: mode.id,
        outfit: lookRef(combo),
        walkFrame: heroImages.get(comboKey(walk)),
        rideFrame: rideCap.image,
        rideFrameOtherOutfit: otherKey ? rideByKey.get(otherKey)?.image : null,
        heroHiddenWhileRiding: mode.id === "legacy",
        rider: rideCap.rider ?? null,
        confirmedLook: confirmedByLook.get(lookRef(combo)) ?? null,
        actualLook: rideCap.look ?? rideCap.rider?.look ?? null,
        phase: rideCap.phase ?? "ride",
      },
      cfg,
    );
    for (const f of riding.findings) {
      findings.push({
        combo: key,
        detector: "riding",
        ...f,
        handBarDistancePx: riding.handBarDistancePx,
      });
    }
  }

  const companionFindings = [];
  if (!adapter) {
    const catCombos = enumerated.companions.filter((c) => c.cat === args.companion);
    for (const direction of ["down", "up", "left", "right"]) {
      const heroCombo = enumerated.heroes.find((h) => h.direction === direction && h.pose === "idle");
      const catCombo = catCombos.find((c) => c.direction === direction && c.pose === "idle") ?? catCombos.find((c) => c.direction === direction);
      if (!heroCombo || !catCombo) continue;
      const hero = heroImages.get(comboKey(heroCombo));
      if (!hero) {
        findings.push({ combo: comboKey(heroCombo), detector: "coverage", kind: "missing-capture" });
        continue;
      }
      let cat = cropFrame(decodeImageFile(publicFile(enumerated.root, catCombo.spec.src)), catCombo.spec, catCombo.frame);
      if (catCombo.mirror) cat = flipX(cat);
      writePng(join(args.out, "companion", `${args.companion}_${direction}.png`), cat);
      const texture = detectMissingTexture(cat, {
        companion: args.companion,
        codeForm: catCombo.codeForm === true,
        worldElapsedMs: catCombo.worldElapsedMs,
      });
      for (const f of texture.findings) findings.push({ combo: `companion_${args.companion}_${direction}`, detector: "companion", ...f });
      const lag = cfg.companion.followLagPx;
      const heroPos = { x: 80, y: 120 };
      const catPos =
        direction === "down"
          ? { x: 80, y: 120 - lag }
          : direction === "up"
            ? { x: 80, y: 120 + lag }
            : direction === "right"
              ? { x: 80 - lag, y: 120 }
              : { x: 80 + lag, y: 120 };
      const overlap = detectCompanionOverlap({ direction, hero, cat, heroPos, catPos }, cfg);
      companionFindings.push({ direction, ...overlap });
      for (const f of overlap.findings) findings.push({ combo: `companion_${args.companion}_${direction}`, detector: "companion", ...f });
    }
  }

  const baselinePath = join(here, "hash-baseline.json");
  let baseline = existsSync(baselinePath) ? JSON.parse(readFileSync(baselinePath, "utf8")) : { files: {}, frames: {} };
  const approvedManifest = args.approvedManifest && existsSync(args.approvedManifest)
    ? JSON.parse(readFileSync(args.approvedManifest, "utf8"))
    : null;
  const hashFiles = buildHashCheckList({
    baseline,
    declaredSources: declaredHashFiles(enumerated),
    approvedManifest,
  });
  if (args.writeBaseline) {
    throw new Error("refusing to rewrite hash-baseline.json in this review cycle; baselines must not hide failures");
  }
  const hashes = compareHashes(enumerated.root, baseline, hashFiles, { combosByFile: combosByFile(enumerated) });
  for (const file of hashes.changed) findings.push({ combo: file, detector: "hashes", kind: "hash-change", file });
  for (const file of hashes.missing) {
    findings.push({
      combo: file,
      detector: "hashes",
      kind: "hash-missing",
      file,
      affectedCombos: hashes.missingCombos[file] ?? [],
    });
  }
  const privateMap = args.privateHashes && existsSync(args.privateHashes)
    ? JSON.parse(readFileSync(args.privateHashes, "utf8"))
    : approvedManifest?.hashes ?? null;
  let privateHashes = { ok: true, changed: [], missing: [], unapproved: [] };
  if (adapter) {
    privateHashes = verifyPrivateSources(enumerated.root, {
      declaredSources: enumerated.sources ?? [],
      expectedMap: privateMap,
      contract,
    });
    for (const file of privateHashes.changed) findings.push({ combo: file, detector: "hashes", kind: "private-hash-change", file });
    for (const file of privateHashes.missing) findings.push({ combo: file, detector: "hashes", kind: "private-hash-missing", file });
    for (const file of privateHashes.unapproved) findings.push({ combo: file, detector: "hashes", kind: "unapproved-source", file });
  }
  if (!adapter) {
    let currentFrames = {};
    try {
      currentFrames = hashFrames(enumerated.root, enumerated);
    } catch (err) {
      findings.push({ combo: "frames", detector: "coverage", kind: "missing-capture", detail: String(err.message ?? err) });
    }
    const changedFrames = [];
    for (const [key, hash] of Object.entries(currentFrames)) {
      if (baseline.frames?.[key] && baseline.frames[key] !== hash) changedFrames.push(key);
    }
    for (const key of changedFrames) findings.push({ combo: key, detector: "hashes", kind: "frame-hash-change", file: key });
    hashes.changedFrames = changedFrames;
  }

  const reportFindings = findings.filter((f) => f.kind !== "asymmetry-score" && !f.review);
  const report = {
    mode: mode.id,
    label: mode.label,
    source: enumerated.root,
    generatedAt: new Date().toISOString(),
    thresholds: cfg,
    counts: {
      heroes: enumerated.heroes.length,
      riding: (enumerated.riding ?? []).length,
      companions: (enumerated.companions ?? []).length,
      total: enumerated.heroes.length + (enumerated.riding ?? []).length,
    },
    catalogs: enumerated.catalogs ?? [],
    hashes: {
      changed: hashes.changed,
      missing: hashes.missing,
      missingCombos: hashes.missingCombos,
      checked: hashFiles.length,
      private: privateHashes,
    },
    coverage: adapter ? { ok: coverage.ok, lookCount: coverage.lookCount, expectedCaptures: coverage.expectedCaptures } : null,
    unresolvedRequired,
    hold: true,
    companion: companionFindings,
    findings: reportFindings,
    review: findings.filter((f) => f.kind === "asymmetry-score" || f.review),
  };
  writeFileSync(join(args.out, "report.json"), JSON.stringify(report, null, 2) + "\n");
  writeFileSync(join(args.out, "summary.md"), markdownSummary(report));
  console.log(JSON.stringify({
    mode: report.mode,
    label: report.label,
    out: args.out,
    counts: report.counts,
    findings: report.findings.length,
    hashChanged: hashes.changed.length,
    hashMissing: hashes.missing.length,
  }, null, 2));
  const hashOk = hashes.changed.length === 0
    && hashes.missing.length === 0
    && (hashes.changedFrames ?? []).length === 0
    && privateHashes.ok;
  const exitCode = gateExitCode({
    mode: mode.id,
    findings,
    unresolvedRequired,
    hashOk,
    coverageOk: adapter ? coverage.ok : true,
  });
  report.exitCode = exitCode;
  writeFileSync(join(args.out, "report.json"), JSON.stringify(report, null, 2) + "\n");
  if (exitCode !== 0) {
    const err = new Error(
      `visual acceptance failed closed: missing=${hashes.missing.join(",") || "none"} changed=${hashes.changed.join(",") || "none"} coverage=${coverage.ok} unresolved=${unresolvedRequired.length}`,
    );
    err.report = report;
    throw err;
  }
  return report;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  runAccept().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

export { LEGACY_LABEL };
