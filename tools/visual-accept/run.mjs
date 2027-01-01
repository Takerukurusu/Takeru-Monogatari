#!/usr/bin/env node
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { enumerateCombos, publicFile, publicDir } from "./enumerate.mjs";
import { loadThresholds } from "./thresholds.mjs";
import {
  detectSeams,
  detectLimbs,
  compareHashes,
  detectConsistency,
  detectMirror,
  detectRiding,
  detectCompanionOverlap,
  sha256File,
} from "./detectors.mjs";
import { encodePng } from "./png.mjs";
import { decodeImageFile, cropFrame, flipX } from "./decode.mjs";
import { renderHeroCombo, renderRideCombo, contactSheet } from "./render.mjs";

const here = dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
  const args = { source: resolve(here, "../.."), out: "", writeBaseline: false, companion: "rourou" };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--source") args.source = resolve(argv[++i]);
    else if (a === "--out") args.out = resolve(argv[++i]);
    else if (a === "--write-baseline") args.writeBaseline = true;
    else if (a === "--companion") args.companion = argv[++i];
    else throw new Error(`unknown argument: ${a}`);
  }
  if (!args.out) args.out = join(args.source, "tools/visual-accept/out");
  return args;
}

function comboKey(c) {
  return [c.kind, c.outfit ?? c.cat, c.direction, c.pose, c.frame].join("_");
}

function collectHashFiles(enumerated) {
  const files = [];
  for (const src of enumerated.sources) {
    files.push(join("sites-v23/public", src.replace(/^\//, "")));
  }
  files.push("sites-v23/app/walker-art-catalog.json");
  return [...new Set(files)].sort();
}

function hashFrames(root, enumerated) {
  const frames = {};
  for (const combo of enumerated.heroes) {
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
    `- 源树：\`${report.source}\``,
    `- 组合数：英雄 ${report.counts.heroes}，骑行 ${report.counts.riding}，伙伴 ${report.counts.companions}，合计 ${report.counts.total}`,
    `- 缺陷条数：${report.findings.length}`,
    `- 哈希变更：${report.hashes.changed.length ? report.hashes.changed.join(", ") : "无"}`,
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
  return lines.join("\n");
}

export async function runAccept(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const cfg = loadThresholds();
  const enumerated = enumerateCombos(args.source);
  mkdirSync(args.out, { recursive: true });
  const findings = [];
  const heroImages = new Map();
  const idleRef = new Map();

  for (const combo of enumerated.heroes) {
    const image = renderHeroCombo(enumerated.root, combo);
    heroImages.set(comboKey(combo), image);
    const rel = join("heroes", `outfit${combo.outfit}`, `${combo.direction}_${combo.pose}_${combo.frame}.png`);
    writePng(join(args.out, rel), image);
    if (combo.pose === "idle" && combo.frame === (combo.spec.idle?.[0] ?? 0)) {
      idleRef.set(`${combo.outfit}:${combo.direction}`, image);
    }
    const seams = detectSeams(image, cfg);
    for (const f of seams.findings) findings.push({ combo: comboKey(combo), detector: "seams", ...f });
    const ref = idleRef.get(`${combo.outfit}:${combo.direction}`) ?? image;
    const limbs = detectLimbs(image, ref, cfg, combo.pose);
    for (const f of limbs.findings) findings.push({ combo: comboKey(combo), detector: "limbs", ...f });
  }

  const outfits = [...new Set(enumerated.heroes.map((h) => h.outfit))];
  for (const outfit of outfits) {
    const frames = {};
    for (const direction of ["down", "up", "left", "right"]) {
      const idle = enumerated.heroes.find((h) => h.outfit === outfit && h.direction === direction && h.pose === "idle");
      if (idle) frames[direction] = heroImages.get(comboKey(idle));
    }
    const cons = detectConsistency(frames, cfg);
    for (const f of cons.findings) findings.push({ combo: `hero_${outfit}_idle_cross`, detector: "consistency", ...f });
    if (frames.left && frames.right) {
      const mir = detectMirror(frames.left, frames.right, cfg);
      for (const f of mir.findings) findings.push({ combo: `hero_${outfit}_left_vs_right`, detector: "mirror", ...f, matchScore: mir.matchScore, asymmetryScore: mir.asymmetryScore });
      findings.push({
        combo: `hero_${outfit}_left_vs_right`,
        detector: "mirror",
        kind: "asymmetry-score",
        review: true,
        matchScore: mir.matchScore,
        asymmetryScore: mir.asymmetryScore,
      });
    }
    const sheetFrames = enumerated.heroes.filter((h) => h.outfit === outfit).map((h) => heroImages.get(comboKey(h)));
    writePng(join(args.out, "sheets", `outfit${outfit}.png`), contactSheet(sheetFrames));
  }

  const rideImages = loadRideImages(enumerated.root);
  const rideByOutfit = new Map();
  for (const combo of enumerated.riding) {
    const image = renderRideCombo(enumerated.root, combo, rideImages);
    if (!image) continue;
    rideByOutfit.set(`${combo.outfit}:${combo.direction}`, image);
    writePng(join(args.out, "ride", `outfit${combo.outfit}_${combo.direction}.png`), image);
  }
  const outfitIds = [...new Set(enumerated.riding.map((r) => r.outfit))];
  for (const outfit of outfitIds) {
    for (const direction of ["down", "up", "left", "right"]) {
      const rideFrame = rideByOutfit.get(`${outfit}:${direction}`);
      const walk = enumerated.heroes.find((h) => h.outfit === outfit && h.direction === direction && h.pose === "idle");
      if (!rideFrame || !walk) continue;
      const other = outfitIds.find((id) => id !== outfit);
      const riding = detectRiding(
        {
          outfit,
          walkFrame: heroImages.get(comboKey(walk)),
          rideFrame,
          rideFrameOtherOutfit: other ? rideByOutfit.get(`${other}:${direction}`) : null,
          heroHiddenWhileRiding: true,
        },
        cfg,
      );
      for (const f of riding.findings) {
        findings.push({
          combo: `ride_${outfit}_${direction}`,
          detector: "riding",
          ...f,
          handBarDistancePx: riding.handBarDistancePx,
        });
      }
    }
  }

  const companionFindings = [];
  const catCombos = enumerated.companions.filter((c) => c.cat === args.companion);
  for (const direction of ["down", "up", "left", "right"]) {
    const heroCombo = enumerated.heroes.find((h) => h.direction === direction && h.pose === "idle");
    const catCombo = catCombos.find((c) => c.direction === direction && c.pose === "idle") ?? catCombos.find((c) => c.direction === direction);
    if (!heroCombo || !catCombo) continue;
    const hero = heroImages.get(comboKey(heroCombo)) ?? renderHeroCombo(enumerated.root, heroCombo);
    let cat = cropFrame(decodeImageFile(publicFile(enumerated.root, catCombo.spec.src)), catCombo.spec, catCombo.frame);
    if (catCombo.mirror) cat = flipX(cat);
    writePng(join(args.out, "companion", `${args.companion}_${direction}.png`), cat);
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

  const hashFiles = collectHashFiles(enumerated).filter((f) => existsSync(join(enumerated.root, f)));
  const baselinePath = join(here, "hash-baseline.json");
  let baseline = existsSync(baselinePath) ? JSON.parse(readFileSync(baselinePath, "utf8")) : { files: {}, frames: {} };
  if (args.writeBaseline) {
    const files = {};
    for (const file of hashFiles) files[file] = sha256File(join(enumerated.root, file));
    baseline = { generatedFrom: enumerated.root, files, frames: hashFrames(enumerated.root, enumerated) };
    writeFileSync(baselinePath, JSON.stringify(baseline, null, 2) + "\n");
  }
  const hashes = compareHashes(enumerated.root, baseline, hashFiles);
  for (const file of hashes.changed) findings.push({ combo: file, detector: "hashes", kind: "hash-change", file });
  for (const file of hashes.missing) findings.push({ combo: file, detector: "hashes", kind: "hash-missing", file });
  const currentFrames = hashFrames(enumerated.root, enumerated);
  const changedFrames = [];
  for (const [key, hash] of Object.entries(currentFrames)) {
    if (baseline.frames?.[key] && baseline.frames[key] !== hash) changedFrames.push(key);
  }
  for (const key of changedFrames) findings.push({ combo: key, detector: "hashes", kind: "frame-hash-change", file: key });
  hashes.changedFrames = changedFrames;

  const reportFindings = findings.filter((f) => f.kind !== "asymmetry-score");
  const report = {
    source: enumerated.root,
    generatedAt: new Date().toISOString(),
    thresholds: cfg,
    counts: {
      heroes: enumerated.heroes.length,
      riding: enumerated.riding.length,
      companions: enumerated.companions.length,
      total: enumerated.heroes.length + enumerated.riding.length,
    },
    catalogs: enumerated.catalogs,
    hashes: { changed: hashes.changed, missing: hashes.missing, checked: hashFiles.length },
    companion: companionFindings,
    findings: reportFindings,
    review: findings.filter((f) => f.kind === "asymmetry-score"),
  };
  writeFileSync(join(args.out, "report.json"), JSON.stringify(report, null, 2) + "\n");
  writeFileSync(join(args.out, "summary.md"), markdownSummary(report));
  console.log(JSON.stringify({ out: args.out, counts: report.counts, findings: report.findings.length, hashChanged: hashes.changed.length }, null, 2));
  return report;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  runAccept().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
