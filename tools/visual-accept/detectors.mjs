import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

function idx(image, x, y) {
  return (y * image.width + x) * 4;
}

function opaque(image, x, y, alpha) {
  if (x < 0 || y < 0 || x >= image.width || y >= image.height) return false;
  return image.data[idx(image, x, y) + 3] >= alpha;
}

export function bbox(image, alpha = 16) {
  let minX = image.width;
  let minY = image.height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < image.height; y += 1) {
    for (let x = 0; x < image.width; x += 1) {
      if (!opaque(image, x, y, alpha)) continue;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < 0) return null;
  return { minX, minY, maxX, maxY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

function nearBackground(image, x, y, cfg) {
  const i = idx(image, x, y);
  // Transparent / cut-out only. Dark hair and black shoes are opaque art, not background.
  if (image.data[i + 3] < cfg.alphaOpaque) return true;
  return (
    image.data[i + 3] < 48 &&
    image.data[i] <= cfg.seams.nearBackgroundMaxChannel &&
    image.data[i + 1] <= cfg.seams.nearBackgroundMaxChannel &&
    image.data[i + 2] <= cfg.seams.nearBackgroundMaxChannel
  );
}

function exteriorMask(image, cfg) {
  const { width, height } = image;
  const seen = new Uint8Array(width * height);
  const stack = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const p = y * width + x;
    if (seen[p]) return;
    if (!nearBackground(image, x, y, cfg) && opaque(image, x, y, cfg.alphaOpaque)) return;
    seen[p] = 1;
    stack.push(p);
  };
  for (let x = 0; x < width; x += 1) {
    push(x, 0);
    push(x, height - 1);
  }
  for (let y = 0; y < height; y += 1) {
    push(0, y);
    push(width - 1, y);
  }
  while (stack.length) {
    const p = stack.pop();
    const x = p % width;
    const y = (p - x) / width;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }
  return seen;
}

export function largestComponentMask(image, cfg) {
  const { width, height } = image;
  const seen = new Uint8Array(width * height);
  let best = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const p = y * width + x;
      if (seen[p] || !opaque(image, x, y, cfg.alphaOpaque)) continue;
      const cells = [];
      const stack = [p];
      seen[p] = 1;
      while (stack.length) {
        const q = stack.pop();
        cells.push(q);
        const cx = q % width;
        const cy = (q - cx) / width;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const np = ny * width + nx;
          if (seen[np] || !opaque(image, nx, ny, cfg.alphaOpaque)) continue;
          seen[np] = 1;
          stack.push(np);
        }
      }
      if (cells.length > best.length) best = cells;
    }
  }
  const mask = new Uint8Array(width * height);
  for (const p of best) mask[p] = 1;
  return { mask, size: best.length };
}

export function extractLargestComponent(image, cfg) {
  const { mask } = largestComponentMask(image, cfg);
  const data = new Uint8ClampedArray(image.data.length);
  let stray = 0;
  for (let y = 0; y < image.height; y += 1) {
    for (let x = 0; x < image.width; x += 1) {
      const i = idx(image, x, y);
      if (mask[y * image.width + x]) {
        data[i] = image.data[i];
        data[i + 1] = image.data[i + 1];
        data[i + 2] = image.data[i + 2];
        data[i + 3] = image.data[i + 3];
      } else if (image.data[i + 3] >= cfg.alphaOpaque) {
        stray += 1;
      }
    }
  }
  return { image: { width: image.width, height: image.height, data }, stray };
}

export function detectSeams(image, cfg) {
  const findings = [];
  const extracted = extractLargestComponent(image, cfg);
  if (extracted.stray >= (cfg.seams.strayMinPixels ?? 8)) {
    findings.push({ kind: "stray-art", pixels: extracted.stray });
  }
  image = extracted.image;
  const box = bbox(image, cfg.alphaOpaque);
  if (!box) return { ok: false, findings: [{ kind: "empty-frame" }] };
  const exterior = exteriorMask(image, cfg);
  let holePixels = 0;
  let holeMinY = image.height;
  let holeMaxY = -1;
  let holeMinX = image.width;
  let holeMaxX = -1;
  for (let y = box.minY; y <= box.maxY; y += 1) {
    for (let x = box.minX; x <= box.maxX; x += 1) {
      if (nearBackground(image, x, y, cfg) && !exterior[y * image.width + x]) {
        holePixels += 1;
        if (y < holeMinY) holeMinY = y;
        if (y > holeMaxY) holeMaxY = y;
        if (x < holeMinX) holeMinX = x;
        if (x > holeMaxX) holeMaxX = x;
      }
    }
  }
  const holeH = holeMaxY - holeMinY + 1;
  const holeW = holeMaxX - holeMinX + 1;
  const legGap = holeMaxY >= box.minY + box.height * 0.55 && holeH > holeW * 1.4;
  if (holePixels >= (cfg.seams.minHolePixels ?? 4) && !legGap) {
    findings.push({ kind: "interior-hole", pixels: holePixels });
  }
  for (const [band, [a, b]] of Object.entries(cfg.seams.bands)) {
    const y0 = Math.round(box.minY + box.height * a);
    const y1 = Math.round(box.minY + box.height * b);
    let bandRuns = 0;
    let maxRun = 0;
    for (let y = y0; y <= y1; y += 1) {
      let left = -1;
      let right = -1;
      for (let x = box.minX; x <= box.maxX; x += 1) {
        if (!opaque(image, x, y, cfg.alphaOpaque)) continue;
        if (left < 0) left = x;
        right = x;
      }
      if (left < 0) continue;
      let run = 0;
      let runStart = 0;
      for (let x = left; x <= right; x += 1) {
        if (nearBackground(image, x, y, cfg)) {
          if (run === 0) runStart = x;
          run += 1;
        } else if (run) {
          const bounded = opaque(image, runStart - 1, y, cfg.alphaOpaque) && opaque(image, x, y, cfg.alphaOpaque);
          const mid = (runStart + x - 1) / 2;
          const centerGap =
            (band === "waist" || band === "ankle") &&
            mid > box.minX + box.width * 0.35 &&
            mid < box.minX + box.width * 0.65;
          if (bounded && !centerGap && run >= cfg.seams.minRunPx && run <= cfg.seams.maxRunPx) {
            bandRuns += 1;
            if (run > maxRun) maxRun = run;
          }
          run = 0;
        }
      }
    }
    if (bandRuns) findings.push({ kind: "interior-seam", band, runs: bandRuns, maxRun });
  }
  let fringe = 0;
  const headY1 = Math.round(box.minY + box.height * 0.32);
  for (let y = box.minY; y <= headY1; y += 1) {
    for (let x = box.minX; x <= box.maxX; x += 1) {
      if (!opaque(image, x, y, cfg.alphaOpaque)) continue;
      const edge =
        !opaque(image, x + 1, y, cfg.alphaOpaque) ||
        !opaque(image, x - 1, y, cfg.alphaOpaque) ||
        !opaque(image, x, y + 1, cfg.alphaOpaque) ||
        !opaque(image, x, y - 1, cfg.alphaOpaque);
      if (!edge) continue;
      const i = idx(image, x, y);
      if (
        image.data[i] >= cfg.seams.whiteFringeMinChannel &&
        image.data[i + 1] >= cfg.seams.whiteFringeMinChannel &&
        image.data[i + 2] >= cfg.seams.whiteFringeMinChannel
      ) {
        fringe += 1;
      }
    }
  }
  if (fringe >= cfg.seams.whiteFringeMinCount) findings.push({ kind: "white-fringe", count: fringe });
  return { ok: findings.length === 0, findings, holePixels, fringe };
}

function components(image, y0, y1, cfg) {
  const { width } = image;
  const seen = new Uint8Array(width * image.height);
  const out = [];
  for (let y = y0; y <= y1; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const p = y * width + x;
      if (seen[p] || !opaque(image, x, y, cfg.alphaOpaque)) continue;
      let n = 0;
      const stack = [p];
      seen[p] = 1;
      while (stack.length) {
        const q = stack.pop();
        n += 1;
        const cx = q % width;
        const cy = (q - cx) / width;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (ny < y0 || ny > y1 || nx < 0 || nx >= width) continue;
          const np = ny * width + nx;
          if (seen[np] || !opaque(image, nx, ny, cfg.alphaOpaque)) continue;
          seen[np] = 1;
          stack.push(np);
        }
      }
      if (n >= cfg.limbs.extraComponentMinPixels) out.push(n);
    }
  }
  return out;
}

export function detectLimbs(image, reference, cfg, pose = "idle") {
  const findings = [];
  const box = bbox(image, cfg.alphaOpaque);
  const refBox = bbox(reference, cfg.alphaOpaque);
  if (!box || !refBox) return { ok: false, findings: [{ kind: "empty-frame" }] };
  for (const [band, range] of [
    ["arm", cfg.limbs.armBand],
    ["leg", cfg.limbs.legBand],
  ]) {
    const y0 = Math.round(box.minY + box.height * range[0]);
    const y1 = Math.round(box.minY + box.height * range[1]);
    const ry0 = Math.round(refBox.minY + refBox.height * range[0]);
    const ry1 = Math.round(refBox.minY + refBox.height * range[1]);
    const got = components(image, y0, y1, cfg);
    const ref = components(reference, ry0, ry1, cfg);
    const poseAllow = pose === "walk" ? (band === "leg" ? 2 : 3) : 0;
    const allowed = Math.max(ref.length, poseAllow);
    if (got.length > allowed) {
      findings.push({ kind: "extra-limb", band, components: got.length, reference: ref.length, allowed });
    }
  }
  return { ok: findings.length === 0, findings };
}

export function sha256File(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

export function compareHashes(root, baseline, files) {
  const changed = [];
  const missing = [];
  const current = {};
  for (const file of files) {
    const path = join(root, file);
    if (!existsSync(path)) {
      missing.push(file);
      continue;
    }
    const hash = sha256File(path);
    current[file] = hash;
    if (baseline.files?.[file] && baseline.files[file] !== hash) changed.push(file);
    if (!baseline.files?.[file]) changed.push(file);
  }
  return { ok: changed.length === 0 && missing.length === 0, changed, missing, current };
}

function rgbToLab(r, g, b) {
  const f = (u) => {
    u /= 255;
    return u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4;
  };
  const R = f(r);
  const G = f(g);
  const B = f(b);
  let x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  let y = (R * 0.2126 + G * 0.7152 + B * 0.0722) / 1;
  let z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const m = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  x = m(x);
  y = m(y);
  z = m(z);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

export function deltaE(a, b) {
  const A = rgbToLab(a[0], a[1], a[2]);
  const B = rgbToLab(b[0], b[1], b[2]);
  return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
}

function hex(rgb) {
  return `#${rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("")}`;
}

function sampleSkin(image, box, cfg, y0f, y1f, minRed = cfg.consistency.skinMinRed) {
  const y0 = Math.round(box.minY + box.height * y0f);
  const y1 = Math.round(box.minY + box.height * y1f);
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let y = y0; y <= y1; y += 1) {
    for (let x = box.minX; x <= box.maxX; x += 1) {
      if (!opaque(image, x, y, cfg.alphaOpaque)) continue;
      const i = idx(image, x, y);
      const R = image.data[i];
      const G = image.data[i + 1];
      const B = image.data[i + 2];
      if (R >= minRed && R - B >= cfg.consistency.skinMinRedOverBlue && G > 40 && R > G - 8) {
        r += R;
        g += G;
        b += B;
        n += 1;
      }
    }
  }
  if (!n) return null;
  return [r / n, g / n, b / n];
}

function sampleBandColor(image, box, cfg, y0f, y1f) {
  const y0 = Math.round(box.minY + box.height * y0f);
  const y1 = Math.round(box.minY + box.height * y1f);
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let y = y0; y <= y1; y += 1) {
    for (let x = box.minX; x <= box.maxX; x += 1) {
      if (!opaque(image, x, y, cfg.alphaOpaque)) continue;
      const i = idx(image, x, y);
      r += image.data[i];
      g += image.data[i + 1];
      b += image.data[i + 2];
      n += 1;
    }
  }
  if (!n) return null;
  return [r / n, g / n, b / n];
}

function headMetrics(image, cfg) {
  const box = bbox(image, cfg.alphaOpaque);
  if (!box) return null;
  const y1 = Math.round(box.minY + box.height * 0.28);
  let minX = image.width;
  let maxX = -1;
  let minY = image.height;
  let maxY = -1;
  let sx = 0;
  let sy = 0;
  let n = 0;
  for (let y = box.minY; y <= y1; y += 1) {
    for (let x = box.minX; x <= box.maxX; x += 1) {
      if (!opaque(image, x, y, cfg.alphaOpaque)) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      sx += x;
      sy += y;
      n += 1;
    }
  }
  if (!n) return null;
  return {
    width: maxX - minX + 1,
    height: maxY - minY + 1,
    cx: sx / n,
    cy: sy / n,
    relX: (sx / n - box.minX) / box.width,
    relY: (sy / n - box.minY) / box.height,
    footY: box.maxY,
  };
}

export function bottomPosition(image, cfg) {
  const box = bbox(image, cfg.alphaOpaque);
  if (!box) return null;
  return box.maxY;
}

function heelStats(mask, x0, x1, cfg) {
  let junction = Infinity;
  let bottom = -1;
  for (let y = 0; y < mask.height; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      if (mask.data[(y * mask.width + x) * 4 + 3] < cfg.alphaOpaque) continue;
      if (y < junction) junction = y;
      if (y > bottom) bottom = y;
    }
  }
  if (bottom < 0) return null;
  return { junction, bottom, height: bottom - junction };
}

export function measureHeels(image, masks, cfg) {
  if (!masks) return { status: "unresolved", left: null, right: null };
  const leftMask = masks.heelLeft ?? masks.heel ?? masks;
  const rightMask = masks.heelRight ?? masks.heel ?? masks;
  if (!leftMask?.data || !rightMask?.data) return { status: "unresolved", left: null, right: null };
  const mid = Math.floor(image.width / 2);
  const left = heelStats(leftMask, 0, masks.heelLeft ? leftMask.width : mid, cfg);
  const right = heelStats(rightMask, masks.heelRight ? 0 : mid, rightMask.width, cfg);
  if (!left || !right) return { status: "unresolved", left: left?.height ?? null, right: right?.height ?? null };
  return { status: "measured", left: left.height, right: right.height, leftDetail: left, rightDetail: right };
}

export function detectConsistency(frames, cfg) {
  const findings = [];
  const dirs = ["down", "right", "up", "left"];
  const metrics = {};
  for (const dir of dirs) {
    const raw = frames[dir];
    if (!raw) continue;
    const image = extractLargestComponent(raw, cfg).image;
    frames = { ...frames, [dir]: image };
    const box = bbox(image, cfg.alphaOpaque);
    const heels = measureHeels(image, raw.masks ?? frames.masks?.[dir] ?? null, cfg);
    metrics[dir] = {
      head: headMetrics(image, cfg),
      face: box ? sampleSkin(image, box, cfg, 0.08, 0.28) : null,
      leg: box ? sampleSkin(image, box, cfg, 0.62, 0.86, cfg.consistency.exposedSkinMinRed ?? 140) : null,
      tights: box ? sampleBandColor(image, box, cfg, 0.68, 0.86) : null,
      bottom: bottomPosition(image, cfg),
      heel: heels,
    };
  }
  const pairs = [
    ["down", "right"],
    ["down", "up"],
    ["down", "left"],
    ["right", "up"],
    ["right", "left"],
    ["up", "left"],
  ];
  for (const [a, b] of pairs) {
    const A = metrics[a];
    const B = metrics[b];
    if (!A?.head || !B?.head) continue;
    const sizeDelta = Math.max(Math.abs(A.head.width - B.head.width), Math.abs(A.head.height - B.head.height));
    const posDelta = Math.hypot((A.head.relX - B.head.relX) * 100, (A.head.relY - B.head.relY) * 100);
    if (sizeDelta > cfg.consistency.maxHeadSizeDeltaPx) {
      findings.push({ kind: "head-size", a, b, sizeDelta });
    }
    if (posDelta > cfg.consistency.maxHeadPosDeltaPx) {
      findings.push({ kind: "head-pos", a, b, posDelta: Number(posDelta.toFixed(2)) });
    }
    const skinA = A.face ?? (frames[a] ? sampleBandColor(frames[a], bbox(frames[a], cfg.alphaOpaque), cfg, 0.08, 0.28) : null);
    const skinB = B.face ?? (frames[b] ? sampleBandColor(frames[b], bbox(frames[b], cfg.alphaOpaque), cfg, 0.08, 0.28) : null);
    if (skinA && skinB) {
      const d = deltaE(skinA, skinB);
      if (d > cfg.consistency.maxSkinDeltaE) {
        findings.push({
          kind: "skin-tone",
          a,
          b,
          frontHex: hex(skinA),
          otherHex: hex(skinB),
          deltaE: Number(d.toFixed(2)),
        });
      }
    }
    if (A.tights && B.tights) {
      const d = deltaE(A.tights, B.tights);
      if (d > cfg.consistency.maxTightsDeltaE) {
        findings.push({ kind: "tights", a, b, deltaE: Number(d.toFixed(2)), aHex: hex(A.tights), bHex: hex(B.tights) });
      }
    }
    if (A.bottom != null && B.bottom != null && Math.abs(A.bottom - B.bottom) > cfg.consistency.maxHeelDeltaPx) {
      findings.push({ kind: "bottom-position", a, b, delta: Math.abs(A.bottom - B.bottom), note: "ground contact only, not heel height" });
    }
    if (A.heel?.status === "measured" && B.heel?.status === "measured") {
      const delta = Math.max(Math.abs(A.heel.left - B.heel.left), Math.abs(A.heel.right - B.heel.right));
      if (delta > cfg.consistency.maxHeelDeltaPx) {
        findings.push({ kind: "heel-height", a, b, delta, left: [A.heel.left, B.heel.left], right: [A.heel.right, B.heel.right] });
      }
    } else if (A.heel?.status === "unresolved" || B.heel?.status === "unresolved") {
      findings.push({ kind: "heel-height", a, b, status: "unresolved", review: true });
    }
  }
  for (const dir of dirs) {
    const m = metrics[dir];
    if (m?.face && m?.leg) {
      const d = deltaE(m.face, m.leg);
      if (d > cfg.consistency.maxSkinDeltaE) {
        findings.push({
          kind: "skin-tone",
          a: `${dir}-face`,
          b: `${dir}-leg`,
          frontHex: hex(m.face),
          otherHex: hex(m.leg),
          deltaE: Number(d.toFixed(2)),
        });
      }
    }
  }
  return { ok: findings.filter((f) => !f.review).length === 0, findings, metrics };
}

function meanAbsDiff(a, b) {
  const w = Math.min(a.width, b.width);
  const h = Math.min(a.height, b.height);
  let sum = 0;
  let n = 0;
  let changed = 0;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const ia = idx(a, x, y);
      const ib = idx(b, x, y);
      if (a.data[ia + 3] < 16 && b.data[ib + 3] < 16) continue;
      const d =
        Math.abs(a.data[ia] - b.data[ib]) +
        Math.abs(a.data[ia + 1] - b.data[ib + 1]) +
        Math.abs(a.data[ia + 2] - b.data[ib + 2]) +
        Math.abs(a.data[ia + 3] - b.data[ib + 3]);
      sum += d;
      n += 4;
      if (d > 24) changed += 1;
    }
  }
  return { mean: n ? sum / n : 0, changed, compared: n / 4 };
}

export function flipImage(image) {
  const out = new Uint8ClampedArray(image.data.length);
  for (let y = 0; y < image.height; y += 1) {
    for (let x = 0; x < image.width; x += 1) {
      const si = idx(image, x, y);
      const di = idx(image, image.width - 1 - x, y);
      out[di] = image.data[si];
      out[di + 1] = image.data[si + 1];
      out[di + 2] = image.data[si + 2];
      out[di + 3] = image.data[si + 3];
    }
  }
  return { width: image.width, height: image.height, data: out };
}

export function detectMirror(left, right, cfg) {
  const flipped = flipImage(right);
  const match = meanAbsDiff(left, flipped);
  const asym = meanAbsDiff(left, right);
  const findings = [];
  const changedRatio = match.compared ? match.changed / match.compared : 0;
  if (match.mean > cfg.mirror.maxMeanAbsDiff || (match.changed >= 8 && changedRatio >= 0.002)) {
    findings.push({
      kind: "mirror-asymmetry",
      matchScore: Number(match.mean.toFixed(3)),
      asymmetryScore: Number(asym.mean.toFixed(3)),
      changedPixels: match.changed,
    });
  }
  return {
    ok: findings.length === 0,
    findings,
    matchScore: Number(match.mean.toFixed(3)),
    asymmetryScore: Number(asym.mean.toFixed(3)),
    changedPixels: match.changed,
  };
}

function meanColor(image, cfg) {
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let i = 0; i < image.data.length; i += 4) {
    if (image.data[i + 3] < cfg.alphaOpaque) continue;
    r += image.data[i];
    g += image.data[i + 1];
    b += image.data[i + 2];
    n += 1;
  }
  return n ? [r / n, g / n, b / n] : [0, 0, 0];
}

function handBarDistance(image, cfg) {
  const skin = [];
  const bars = [];
  for (let y = 0; y < image.height; y += 1) {
    for (let x = 0; x < image.width; x += 1) {
      if (!opaque(image, x, y, cfg.alphaOpaque)) continue;
      const i = idx(image, x, y);
      const R = image.data[i];
      const G = image.data[i + 1];
      const B = image.data[i + 2];
      if (R >= cfg.consistency.skinMinRed && R - B >= cfg.consistency.skinMinRedOverBlue && G > 40) skin.push([x, y]);
      else if (R < 50 && G < 50 && B < 50) bars.push([x, y]);
    }
  }
  if (skin.length < cfg.riding.skinSampleMin || !bars.length) return null;
  let best = Infinity;
  const stepS = Math.max(1, Math.floor(skin.length / 80));
  const stepB = Math.max(1, Math.floor(bars.length / 80));
  for (let i = 0; i < skin.length; i += stepS) {
    for (let j = 0; j < bars.length; j += stepB) {
      const d = Math.hypot(skin[i][0] - bars[j][0], skin[i][1] - bars[j][1]);
      if (d < best) best = d;
    }
  }
  return Number.isFinite(best) ? best : null;
}

function sameList(a = [], b = []) {
  if (a.length !== b.length) return false;
  const left = [...a].map(String).sort();
  const right = [...b].map(String).sort();
  return left.every((value, i) => value === right[i]);
}

const PHASE_RENDERER = {
  walk: "native-walk",
  ride: "native-ride",
  trial: "trial-preview",
  "after-trial": "native-walk",
  "after-ride": "native-walk",
};

function slotKeys(slots) {
  return Object.keys(slots ?? {}).sort();
}

export function detectConfirmedLook({ confirmed, actual, phase = "walk" } = {}) {
  const findings = [];
  if (!confirmed?.slots || typeof confirmed.slots !== "object" || slotKeys(confirmed.slots).length === 0) {
    findings.push({ kind: "missing-slot", slot: "*", detail: "confirmed look has no slots" });
    return { ok: false, findings };
  }
  if (!actual?.slots || typeof actual.slots !== "object" || slotKeys(actual.slots).length === 0) {
    for (const slot of slotKeys(confirmed.slots)) {
      findings.push({ kind: "missing-slot", slot, phase });
    }
    return { ok: false, findings };
  }
  const expectedKeys = slotKeys(confirmed.slots);
  const actualKeys = slotKeys(actual.slots);
  for (const slot of expectedKeys) {
    if (!Object.prototype.hasOwnProperty.call(actual.slots, slot)) {
      findings.push({ kind: "missing-slot", slot, phase });
    }
  }
  for (const slot of actualKeys) {
    if (!Object.prototype.hasOwnProperty.call(confirmed.slots, slot)) {
      findings.push({ kind: "extra-slot", slot, phase });
    }
  }
  for (const slot of expectedKeys) {
    if (!Object.prototype.hasOwnProperty.call(actual.slots, slot)) continue;
    const expected = confirmed.slots[slot];
    const got = actual.slots[slot];
    if (expected == null || got == null) {
      if (expected != null || got != null) {
        findings.push({ kind: "slot-mismatch", slot, phase, expectedId: expected?.id ?? null, actualId: got?.id ?? null });
      }
      continue;
    }
    if (got.id !== expected.id || String(got.version) !== String(expected.version)) {
      findings.push({
        kind: "slot-mismatch",
        slot,
        phase,
        expectedId: expected.id,
        expectedVersion: expected.version,
        actualId: got.id,
        actualVersion: got.version,
      });
    }
  }
  const expectedLayers = confirmed.visibleLayers ?? expectedKeys.filter((slot) => confirmed.slots[slot] != null);
  if (!sameList(expectedLayers, actual.visibleLayers ?? [])) {
    findings.push({
      kind: "layer-mismatch",
      phase,
      expected: expectedLayers,
      actual: actual.visibleLayers ?? [],
    });
  }
  const expectedRenderer = PHASE_RENDERER[phase] ?? confirmed.rendererBinding ?? null;
  const walkLike = phase === "walk" || phase === "after-trial" || phase === "after-ride";
  const renderer = walkLike ? (confirmed.rendererBinding ?? expectedRenderer) : expectedRenderer;
  if ((actual.rendererBinding ?? null) !== renderer) {
    findings.push({
      kind: "renderer-mismatch",
      phase,
      expected: renderer,
      actual: actual.rendererBinding ?? null,
    });
  }
  if (phase === "after-trial" && (actual.rendererBinding === "trial-preview" || Object.values(actual.slots).some((slot) => slot && String(slot.version) === "trial"))) {
    findings.push({ kind: "stale-trial", phase });
  }
  if (phase === "after-ride" && (actual.rendererBinding === "ride-layers" || actual.rendererBinding === "native-ride" || (actual.visibleLayers ?? []).includes("ride-body"))) {
    findings.push({ kind: "stale-ride", phase });
  }
  return { ok: findings.length === 0, findings };
}

export function confirmedSlotIds(look) {
  return Object.values(look?.slots ?? {})
    .filter((slot) => slot && slot.id)
    .map((slot) => slot.id);
}

export const APPROVED_CODE_FORM = {
  companion: "motuan",
  periodMs: 14000,
  startMs: 10800,
  endMs: 12600,
};

export function isApprovedCodeForm(input = {}) {
  if (input.companion !== APPROVED_CODE_FORM.companion || input.codeForm !== true) return false;
  if (input.worldElapsedMs == null) return true;
  const t = Number(input.worldElapsedMs) % APPROVED_CODE_FORM.periodMs;
  return t >= APPROVED_CODE_FORM.startMs && t < APPROVED_CODE_FORM.endMs;
}

export function detectMissingTexture(image, input = {}) {
  if (isApprovedCodeForm(input)) return { ok: true, findings: [], whitelisted: true };
  let blue = 0;
  let opaqueCount = 0;
  for (let i = 0; i < image.data.length; i += 4) {
    if (image.data[i + 3] < 16) continue;
    opaqueCount += 1;
    const r = image.data[i];
    const g = image.data[i + 1];
    const b = image.data[i + 2];
    if (b > r + 20 && b > g && b >= 60) blue += 1;
  }
  const findings = [];
  if (opaqueCount > 0 && blue / opaqueCount >= 0.6) {
    findings.push({ kind: "missing-texture", bluePixels: blue, opaquePixels: opaqueCount });
  }
  return { ok: findings.length === 0, findings, whitelisted: false };
}

export function detectRiding(input, cfg) {
  const findings = [];
  const walkMean = meanColor(input.walkFrame, cfg);
  const rideMean = meanColor(input.rideFrame, cfg);
  const outfitDistance = deltaE(walkMean, rideMean);
  if (input.mode === "adapter") {
    const identity = input.rider?.identity;
    const pieces = input.rider?.pieces ?? [];
    const confirmed = input.confirmedLook ?? input.rider?.look ?? null;
    const slotIds = confirmedSlotIds(confirmed);
    const piecesMatchSlots = slotIds.length > 0 && pieces.length > 0 && pieces.every((piece) => slotIds.includes(piece));
    if (!input.rider?.visible || (!piecesMatchSlots && (identity !== input.outfit || pieces.some((piece) => piece !== input.outfit)))) {
      findings.push({
        kind: "rider-outfit-mismatch",
        outfit: input.outfit,
        rider: input.rider ?? null,
      });
    }
    if (confirmed && (input.actualLook || input.rider?.look)) {
      const look = detectConfirmedLook({
        confirmed,
        actual: input.actualLook ?? input.rider.look,
        phase: input.phase ?? "ride",
      });
      for (const f of look.findings) findings.push(f);
    }
  } else if (input.heroHiddenWhileRiding) {
    findings.push({
      kind: "generic-rider",
      knownFailure: true,
      detail: "walk-scene-runtime hides the walking hero while riding and draws baked vehicle art",
    });
  }
  if (input.rideFrameOtherOutfit) {
    const other = meanAbsDiff(input.rideFrame, input.rideFrameOtherOutfit);
    if (other.mean <= 1) {
      findings.push({
        kind: "generic-rider",
        knownFailure: true,
        detail: "ride frames for two outfits are identical, so the rider does not follow the selected outfit",
      });
    }
  }
  if (outfitDistance > cfg.riding.maxOutfitMatchDistance) {
    findings.push({
      kind: "outfit-mismatch",
      knownFailure: true,
      outfitDistance: Number(outfitDistance.toFixed(2)),
      walkHex: hex(walkMean),
      rideHex: hex(rideMean),
    });
  }
  const handBar = handBarDistance(input.rideFrame, cfg);
  if (handBar != null && handBar > cfg.riding.maxHandBarDistancePx) {
    findings.push({ kind: "hand-bar-distance", distancePx: Number(handBar.toFixed(2)) });
  }
  return {
    ok: findings.length === 0,
    findings,
    outfitDistance: Number(outfitDistance.toFixed(2)),
    handBarDistancePx: handBar == null ? null : Number(handBar.toFixed(2)),
  };
}

export function detectCompanionOverlap(input, cfg) {
  const heroFront = input.heroPos.y > input.catPos.y;
  const front = heroFront ? "hero" : "cat";
  const canvasW = 160;
  const canvasH = 160;
  const hero = input.hero;
  const cat = input.cat;
  let overlap = 0;
  let heroOnly = 0;
  let catOnly = 0;
  const place = (img, pos) => {
    const ax = Math.round(pos.x - img.width / 2);
    const ay = Math.round(pos.y - img.height);
    return { ax, ay };
  };
  const hp = place(hero, input.heroPos);
  const cp = place(cat, input.catPos);
  for (let y = 0; y < canvasH; y += 1) {
    for (let x = 0; x < canvasW; x += 1) {
      const hx = x - hp.ax;
      const hy = y - hp.ay;
      const cx = x - cp.ax;
      const cy = y - cp.ay;
      const hOn = hx >= 0 && hy >= 0 && hx < hero.width && hy < hero.height && opaque(hero, hx, hy, cfg.alphaOpaque);
      const cOn = cx >= 0 && cy >= 0 && cx < cat.width && cy < cat.height && opaque(cat, cx, cy, cfg.alphaOpaque);
      if (hOn && cOn) overlap += 1;
      else if (hOn) heroOnly += 1;
      else if (cOn) catOnly += 1;
    }
  }
  const findings = [];
  const expectedFront = input.catPos.y > input.heroPos.y ? "cat" : input.heroPos.y > input.catPos.y ? "hero" : front;
  if (front !== expectedFront) {
    findings.push({ kind: "companion-z-order", direction: input.direction, overlap, front, expectedFront });
  }
  return {
    ok: findings.length === 0,
    findings,
    overlapPixels: overlap,
    heroOnly,
    catOnly,
    zOrder: { front, heroY: input.heroPos.y, catY: input.catPos.y, rule: "larger y draws in front, matching groups[at].zIndex = point.y" },
  };
}
