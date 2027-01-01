// Visual acceptance detector unit tests. Synthetic fixtures only.
// Full atlas rendering is opt-in via npm run visual:accept and is not part of this gate.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "visual-accept");

async function load(name) {
  return import(join(root, name));
}

function solidBody({ width = 64, height = 96, fill = [196, 154, 122, 255], badge } = {}) {
  const data = new Uint8ClampedArray(width * height * 4);
  const set = (x, y, rgba) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const i = (y * width + x) * 4;
    data[i] = rgba[0];
    data[i + 1] = rgba[1];
    data[i + 2] = rgba[2];
    data[i + 3] = rgba[3];
  };
  // Head
  for (let y = 8; y < 28; y += 1) for (let x = 22; x < 42; x += 1) set(x, y, fill);
  // Neck
  for (let y = 28; y < 34; y += 1) for (let x = 28; x < 36; x += 1) set(x, y, fill);
  // Torso + arms
  for (let y = 34; y < 62; y += 1) for (let x = 18; x < 46; x += 1) set(x, y, [48, 52, 64, 255]);
  for (let y = 36; y < 58; y += 1) {
    for (let x = 12; x < 18; x += 1) set(x, y, fill);
    for (let x = 46; x < 52; x += 1) set(x, y, fill);
  }
  // Legs
  for (let y = 62; y < 88; y += 1) {
    for (let x = 22; x < 30; x += 1) set(x, y, [36, 40, 52, 255]);
    for (let x = 34; x < 42; x += 1) set(x, y, [36, 40, 52, 255]);
  }
  // Shoes / heels
  for (let y = 88; y < 94; y += 1) {
    for (let x = 20; x < 31; x += 1) set(x, y, [20, 20, 22, 255]);
    for (let x = 33; x < 44; x += 1) set(x, y, [20, 20, 22, 255]);
  }
  if (badge) {
    for (let y = badge.y; y < badge.y + badge.h; y += 1) {
      for (let x = badge.x; x < badge.x + badge.w; x += 1) set(x, y, badge.rgba);
    }
  }
  return { width, height, data };
}

test("thresholds are documented and none of the fail gates are zero-by-fiat", async () => {
  const { loadThresholds } = await load("thresholds.mjs");
  const cfg = loadThresholds();
  assert.ok(cfg.seams.minRunPx >= 1 && cfg.seams.minRunPx <= 3);
  assert.ok(cfg.seams.whiteFringeMinChannel < 255);
  assert.ok(cfg.limbs.extraComponentMinPixels >= 1);
  assert.ok(cfg.consistency.maxHeadSizeDeltaPx > 0);
  assert.ok(cfg.consistency.maxSkinDeltaE > 0);
  assert.ok(cfg.mirror.minAsymmetryScore > 0);
  assert.ok(cfg.riding.maxOutfitMatchDistance > 0);
  assert.ok(cfg.companion.minOverlapPixels > 0);
  for (const key of ["seams", "limbs", "hashes", "consistency", "mirror", "riding", "companion"]) {
    assert.equal(typeof cfg[key].doc, "string");
    assert.ok(cfg[key].doc.length > 12, key);
  }
});

test("enumerate outfits, directions and frames from a catalog, not a hardcoded list", async () => {
  const { enumerateCombos } = await load("enumerate.mjs");
  const dir = mkdtempSync(join(tmpdir(), "va-enum-"));
  const app = join(dir, "sites-v23", "app");
  mkdirSync(app, { recursive: true });
  writeFileSync(
    join(app, "walker-art-catalog.json"),
    JSON.stringify({
      heroes: {
        11: {
          front: {
            idle: { src: "/walker-art/a.webp", cell: [32, 48], cols: 2, anchor: [0.5, 0.97], height: 40, idle: [0], walk: [1] },
            move: { src: "/walker-art/a.webp", cell: [32, 48], cols: 2, anchor: [0.5, 0.97], height: 40, idle: [0], walk: [1] },
          },
          rear: {
            idle: { src: "/walker-art/b.webp", cell: [32, 48], cols: 1, anchor: [0.5, 0.97], height: 40, idle: [0], walk: [0] },
            move: { src: "/walker-art/b.webp", cell: [32, 48], cols: 1, anchor: [0.5, 0.97], height: 40, idle: [0], walk: [0] },
          },
          side: {
            idle: { src: "/walker-art/c.webp", cell: [32, 48], cols: 2, anchor: [0.5, 0.97], height: 40, idle: [0], walk: [1] },
            move: { src: "/walker-art/c.webp", cell: [32, 48], cols: 2, anchor: [0.5, 0.97], height: 40, idle: [0], walk: [1] },
          },
        },
      },
      cats: {
        rourou: {
          front: { idle: { src: "/walker-art/cat.webp", cell: [16, 16], cols: 1, anchor: [0.5, 0.9], frames: [0], height: 12 }, move: { src: "/walker-art/cat.webp", cell: [16, 16], cols: 1, anchor: [0.5, 0.9], frames: [0], height: 12 } },
          rear: { idle: { src: "/walker-art/cat.webp", cell: [16, 16], cols: 1, anchor: [0.5, 0.9], frames: [0], height: 12 }, move: { src: "/walker-art/cat.webp", cell: [16, 16], cols: 1, anchor: [0.5, 0.9], frames: [0], height: 12 } },
          side: { idle: { src: "/walker-art/cat.webp", cell: [16, 16], cols: 1, anchor: [0.5, 0.9], frames: [0], height: 12 }, move: { src: "/walker-art/cat.webp", cell: [16, 16], cols: 1, anchor: [0.5, 0.9], frames: [0], height: 12 } },
        },
      },
    }),
  );
  const combos = enumerateCombos(dir);
  const outfits = [...new Set(combos.heroes.map((c) => c.outfit))];
  assert.deepEqual(outfits, ["11"]);
  assert.ok(combos.heroes.every((c) => ["up", "down", "left", "right"].includes(c.direction)));
  assert.ok(combos.heroes.some((c) => c.direction === "left" && c.mirror === true));
  assert.ok(combos.heroes.some((c) => c.pose === "idle"));
  assert.ok(combos.heroes.some((c) => c.pose === "walk"));
  assert.ok(combos.companions.length >= 4);
});

test("runtime catalog on this tree enumerates every hero outfit and four directions", async () => {
  const { enumerateCombos } = await load("enumerate.mjs");
  const repo = join(here, "..");
  const catalog = JSON.parse(readFileSync(join(repo, "sites-v23/app/walker-art-catalog.json"), "utf8"));
  const combos = enumerateCombos(repo);
  const outfits = new Set(combos.heroes.map((c) => String(c.outfit)));
  for (const id of Object.keys(catalog.heroes)) assert.ok(outfits.has(id), id);
  for (const id of outfits) {
    for (const direction of ["up", "down", "left", "right"]) {
      assert.ok(combos.heroes.some((c) => String(c.outfit) === id && c.direction === direction), `${id}/${direction}`);
    }
  }
});

test("negative fixture: 1-3 px interior seam is caught", async () => {
  const { detectSeams } = await load("detectors.mjs");
  const { loadThresholds } = await load("thresholds.mjs");
  const body = solidBody();
  // 2 px transparent run across the neck band, inside the silhouette.
  for (let x = 30; x < 32; x += 1) {
    const i = (30 * body.width + x) * 4;
    body.data[i + 3] = 0;
  }
  const result = detectSeams(body, loadThresholds());
  assert.equal(result.ok, false);
  assert.ok(result.findings.some((f) => f.kind === "interior-seam" && f.band === "neck"));
});

test("negative fixture: white fringe on the silhouette edge is caught", async () => {
  const { detectSeams } = await load("detectors.mjs");
  const { loadThresholds } = await load("thresholds.mjs");
  const body = solidBody();
  for (let x = 22; x < 42; x += 1) {
    const i = (8 * body.width + x) * 4;
    body.data[i] = 250;
    body.data[i + 1] = 250;
    body.data[i + 2] = 250;
    body.data[i + 3] = 255;
  }
  const result = detectSeams(body, loadThresholds());
  assert.equal(result.ok, false);
  assert.ok(result.findings.some((f) => f.kind === "white-fringe"));
});

test("negative fixture: duplicated arm component is caught", async () => {
  const { detectLimbs } = await load("detectors.mjs");
  const { loadThresholds } = await load("thresholds.mjs");
  const reference = solidBody();
  const broken = solidBody();
  // Extra arm blob detached on the left of the arm band.
  for (let y = 40; y < 54; y += 1) {
    for (let x = 2; x < 8; x += 1) {
      const i = (y * broken.width + x) * 4;
      broken.data[i] = 196;
      broken.data[i + 1] = 154;
      broken.data[i + 2] = 122;
      broken.data[i + 3] = 255;
    }
  }
  const result = detectLimbs(broken, reference, loadThresholds());
  assert.equal(result.ok, false);
  assert.ok(result.findings.some((f) => f.kind === "extra-limb"));
});

test("negative fixture: changed source hash is reported with the file path", async () => {
  const { compareHashes } = await load("detectors.mjs");
  const dir = mkdtempSync(join(tmpdir(), "va-hash-"));
  const file = join(dir, "atlas.webp");
  writeFileSync(file, Buffer.from("original-bytes"));
  const baseline = {
    files: {
      "atlas.webp": createHash("sha256").update("original-bytes").digest("hex"),
    },
  };
  writeFileSync(file, Buffer.from("changed-bytes"));
  const result = compareHashes(dir, baseline, ["atlas.webp"]);
  assert.equal(result.ok, false);
  assert.deepEqual(result.changed, ["atlas.webp"]);
});

test("negative fixture: skin-tone shift is caught and reported as hex plus deltaE", async () => {
  const { detectConsistency } = await load("detectors.mjs");
  const { loadThresholds } = await load("thresholds.mjs");
  const front = solidBody({ fill: [196, 154, 122, 255] });
  const side = solidBody({ fill: [196, 154, 122, 255] });
  const back = solidBody({ fill: [90, 140, 200, 255] });
  const result = detectConsistency(
    { down: front, right: side, up: back, left: side },
    loadThresholds(),
  );
  assert.equal(result.ok, false);
  const skin = result.findings.find((f) => f.kind === "skin-tone");
  assert.ok(skin);
  assert.match(skin.frontHex, /^#[0-9a-f]{6}$/i);
  assert.ok(skin.deltaE > 0);
});

test("negative fixture: flipped badge on a left-facing frame is caught", async () => {
  const { detectMirror } = await load("detectors.mjs");
  const { loadThresholds } = await load("thresholds.mjs");
  const right = solidBody({ badge: { x: 20, y: 40, w: 6, h: 6, rgba: [220, 40, 40, 255] } });
  // Wrong left: copy of right without mirroring, so the badge stays on the same screen side.
  const wrongLeft = solidBody({ badge: { x: 20, y: 40, w: 6, h: 6, rgba: [220, 40, 40, 255] } });
  const result = detectMirror(wrongLeft, right, loadThresholds());
  assert.equal(result.ok, false);
  assert.ok(result.findings.some((f) => f.kind === "mirror-asymmetry"));
});

test("riding detector reports a generic baked rider as a known failure", async () => {
  const { detectRiding } = await load("detectors.mjs");
  const { loadThresholds } = await load("thresholds.mjs");
  const walk = solidBody({ fill: [196, 154, 122, 255] });
  const rideA = solidBody({ fill: [40, 40, 48, 255] });
  const rideB = solidBody({ fill: [40, 40, 48, 255] });
  const result = detectRiding(
    {
      outfit: "9",
      walkFrame: walk,
      rideFrame: rideA,
      rideFrameOtherOutfit: rideB,
      heroHiddenWhileRiding: true,
    },
    loadThresholds(),
  );
  assert.equal(result.ok, false);
  assert.ok(result.findings.some((f) => f.kind === "generic-rider" && f.knownFailure === true));
});

test("companion overlap uses runtime z-order: larger y draws in front", async () => {
  const { detectCompanionOverlap } = await load("detectors.mjs");
  const { loadThresholds } = await load("thresholds.mjs");
  const hero = solidBody();
  const cat = solidBody({ width: 32, height: 32, fill: [80, 50, 30, 255] });
  const result = detectCompanionOverlap(
    {
      direction: "down",
      hero,
      cat,
      heroPos: { x: 40, y: 80 },
      catPos: { x: 40, y: 96 },
    },
    loadThresholds(),
  );
  assert.equal(result.zOrder.front, "cat");
  assert.ok(result.overlapPixels >= 0);
});

test("png roundtrip preserves synthetic fixture pixels", async () => {
  const { encodePng, decodePng } = await load("png.mjs");
  const body = solidBody();
  const decoded = decodePng(encodePng(body));
  assert.equal(decoded.width, body.width);
  assert.equal(decoded.height, body.height);
  assert.equal(decoded.data[8 * body.width * 4 + 22 * 4 + 3], 255);
});

test("visual:accept script exists and is not wired into the default test gate", async () => {
  const pkg = JSON.parse(readFileSync(join(here, "../sites-v23/package.json"), "utf8"));
  assert.equal(pkg.scripts["visual:accept"], "node ../tools/visual-accept/run.mjs");
  assert.equal(pkg.scripts.test.includes("visual:accept"), false);
  const gate = readFileSync(join(here, "run_v61_gate.mjs"), "utf8");
  assert.equal(gate.includes("visual-accept/run.mjs"), false);
});

test("legacy mode is labelled as public-runtime only and not valid for 6.8 acceptance", async () => {
  const { resolveRunMode, LEGACY_LABEL } = await load("mode.mjs");
  const mode = resolveRunMode({ source: join(here, "..") });
  assert.equal(mode.id, "legacy");
  assert.match(LEGACY_LABEL, /legacy public-runtime only/i);
  assert.match(LEGACY_LABEL, /not valid for 6\.8 acceptance/i);
  const readme = readFileSync(join(here, "../docs/development/GROK_68_VISUAL_ACCEPTANCE.md"), "utf8");
  assert.match(readme, /legacy public-runtime only/i);
  assert.match(readme, /not valid for 6\.8 acceptance/i);
});

test("native-mix source without an adapter fails loudly instead of enumerating the legacy catalog", async () => {
  const { resolveRunMode } = await load("mode.mjs");
  const dir = mkdtempSync(join(tmpdir(), "va-native-"));
  const app = join(dir, "sites-v23", "app");
  mkdirSync(app, { recursive: true });
  writeFileSync(join(app, "walker-art-catalog.json"), JSON.stringify({ heroes: {}, cats: {} }));
  writeFileSync(join(app, "native-runtime.mjs"), "export function compileNativeMix(){}\nexport function prepareNativeWalk(){}\nexport function prepareNativeRide(){}\n");
  assert.throws(() => resolveRunMode({ source: dir }), /native-mix|adapter/i);
});

test("adapter contract enumerates independent left/right and captures layer masks plus rider identity", async () => {
  const { assertAdapterContract } = await load("adapter-contract.mjs");
  const adapter = {
    contractVersion: 1,
    enumerateCombos() {
      return {
        heroes: [
          { kind: "hero", outfit: "mix-a", direction: "left", pose: "idle", frame: 0, mirror: false },
          { kind: "hero", outfit: "mix-a", direction: "right", pose: "idle", frame: 0, mirror: false },
        ],
        companions: [],
        riding: [{ kind: "ride", outfit: "mix-a", direction: "left", pose: "ride", frame: 0 }],
        sources: ["declared/layer-a.bin"],
      };
    },
    captureCombo(_root, combo) {
      return {
        image: solidBody(),
        masks: { body: solidBody(), heelLeft: solidBody(), heelRight: solidBody() },
        rider: { identity: combo.outfit, visible: true, pieces: [combo.outfit] },
        displayedLayers: ["body", "shoes"],
        outfit: combo.outfit,
      };
    },
  };
  assertAdapterContract(adapter);
  const combos = adapter.enumerateCombos();
  assert.equal(combos.heroes.find((c) => c.direction === "left").mirror, false);
  assert.equal(combos.heroes.find((c) => c.direction === "right").mirror, false);
  const cap = adapter.captureCombo(".", combos.riding[0]);
  assert.equal(cap.rider.identity, "mix-a");
  assert.ok(cap.masks.body);
  assert.deepEqual(cap.displayedLayers, ["body", "shoes"]);
});

test("adapter riding fails when rider pieces differ from the confirmed outfit", async () => {
  const { detectRiding } = await load("detectors.mjs");
  const { loadThresholds } = await load("thresholds.mjs");
  const walk = solidBody();
  const ride = solidBody();
  const result = detectRiding(
    {
      mode: "adapter",
      outfit: "mix-a",
      walkFrame: walk,
      rideFrame: ride,
      rider: { identity: "generic-baked", visible: true, pieces: ["generic-baked"] },
      heroHiddenWhileRiding: false,
    },
    loadThresholds(),
  );
  assert.equal(result.ok, false);
  assert.ok(result.findings.some((f) => f.kind === "rider-outfit-mismatch"));
});

test("adapter mode does not require left to equal flipped right", async () => {
  const { shouldCheckForcedMirror } = await load("mode.mjs");
  assert.equal(shouldCheckForcedMirror("legacy"), true);
  assert.equal(shouldCheckForcedMirror("adapter"), false);
});

test("negative fixture: deleting an approved file is reported missing with affected combos", async () => {
  const { buildHashCheckList, compareHashes } = await load("hashes.mjs");
  const dir = mkdtempSync(join(tmpdir(), "va-missing-"));
  mkdirSync(join(dir, "sites-v23", "public", "vehicle-v66"), { recursive: true });
  const approved = "sites-v23/public/vehicle-v66/front-rear-v6-alpha-v2.png";
  writeFileSync(join(dir, approved), Buffer.from("approved-bytes"));
  const baseline = { files: { [approved]: createHash("sha256").update("approved-bytes").digest("hex") } };
  const files = buildHashCheckList({
    baseline,
    declaredSources: [approved],
    approvedManifest: { files: [approved] },
  });
  assert.ok(files.includes(approved));
  const { unlinkSync } = await import("node:fs");
  unlinkSync(join(dir, approved));
  const result = compareHashes(dir, baseline, files, {
    combosByFile: { [approved]: ["ride_0_down", "ride_0_up"] },
  });
  assert.equal(result.ok, false);
  assert.deepEqual(result.missing, [approved]);
  assert.deepEqual(result.missingCombos[approved], ["ride_0_down", "ride_0_up"]);
});

test("heel height uses a heel mask and differs for a cut-away heel; bottom position is ground only", async () => {
  const { measureHeels, bottomPosition } = await load("detectors.mjs");
  const { loadThresholds } = await load("thresholds.mjs");
  const cfg = loadThresholds();
  const flat = solidBody();
  const cut = solidBody();
  // Cut away the rear of each shoe so the heel bottom sits higher.
  for (let y = 90; y < 94; y += 1) {
    for (const x of [20, 21, 22, 23, 33, 34, 35, 36]) {
      cut.data[(y * cut.width + x) * 4 + 3] = 0;
    }
  }
  const flatMask = heelMaskFromShoes(flat);
  const cutMask = heelMaskFromShoes(cut);
  const flatHeels = measureHeels(flat, flatMask, cfg);
  const cutHeels = measureHeels(cut, cutMask, cfg);
  assert.equal(flatHeels.status, "measured");
  assert.equal(cutHeels.status, "measured");
  assert.notEqual(flatHeels.left, cutHeels.left);
  assert.ok(flatHeels.left > cutHeels.left);
  const unresolved = measureHeels(flat, null, cfg);
  assert.equal(unresolved.status, "unresolved");
  assert.equal(typeof bottomPosition(flat, cfg), "number");
});

function heelMaskFromShoes(image) {
  const data = new Uint8ClampedArray(image.data.length);
  const heelCols = [20, 21, 22, 23, 33, 34, 35, 36];
  for (let y = 88; y < 94; y += 1) {
    for (const x of heelCols) {
      const i = (y * image.width + x) * 4;
      if (image.data[i + 3] < 16) continue;
      data[i] = 255;
      data[i + 1] = 255;
      data[i + 2] = 255;
      data[i + 3] = 255;
    }
  }
  return { heelLeft: { width: image.width, height: image.height, data }, heelRight: { width: image.width, height: image.height, data } };
}

test("consistency checks include the left direction", async () => {
  const { detectConsistency } = await load("detectors.mjs");
  const { loadThresholds } = await load("thresholds.mjs");
  const front = solidBody({ fill: [196, 154, 122, 255] });
  const side = solidBody({ fill: [196, 154, 122, 255] });
  const back = solidBody({ fill: [196, 154, 122, 255] });
  const left = solidBody({ fill: [90, 140, 200, 255] });
  const result = detectConsistency({ down: front, right: side, up: back, left }, loadThresholds());
  assert.equal(result.ok, false);
  assert.ok(result.findings.some((f) => f.a === "left" || f.b === "left" || String(f.a).startsWith("left") || String(f.b).startsWith("left")));
});

const REQUIRED_LOOKS = 109;
const REQUIRED_DIRECTIONS = ["down", "up", "left", "right"];
let CONTRACT_LOOKS = [];
let REQUIRED_ACTIONS = [];

async function ensureContract() {
  if (CONTRACT_LOOKS.length) return;
  const { loadLookContract } = await load("contract.mjs");
  const contract = loadLookContract();
  CONTRACT_LOOKS = contract.looks;
  REQUIRED_ACTIONS = contract.requiredActions;
}

function lookId(n) {
  return CONTRACT_LOOKS[n]?.key ?? `look-${String(n).padStart(3, "0")}`;
}

function syntheticConfirmedLook(id) {
  const found = CONTRACT_LOOKS.find((look) => look.key === id);
  if (found) {
    return {
      lookId: id,
      key: id,
      revision: found.revision,
      slots: structuredClone(found.slots),
      visibleLayers: Object.entries(found.slots).filter(([, slot]) => slot != null).map(([name]) => name),
      rendererBinding: "native-walk",
    };
  }
  return {
    lookId: id,
    slots: {
      accessory: null,
      hair: { id: "original-hair", version: "1" },
      hosiery: null,
      lower: { id: `${id}-lower`, version: "1" },
      outer: null,
      shoe: { id: `${id}-shoe`, version: "1" },
      upper: { id: `${id}-upper`, version: "1" },
    },
    visibleLayers: ["hair", "lower", "shoe", "upper"],
    rendererBinding: "native-walk",
  };
}

function buildSyntheticEnumeration({ looks = REQUIRED_LOOKS, drop = null, duplicate = false } = {}) {
  const heroes = [];
  const riding = [];
  for (let i = 0; i < looks; i += 1) {
    const id = lookId(i);
    for (const direction of REQUIRED_DIRECTIONS) {
      for (const action of REQUIRED_ACTIONS) {
        for (const frame of action.frames) {
          const combo = {
            kind: action.kind,
            lookKey: id,
            lookId: id,
            outfit: id,
            direction,
            pose: action.pose,
            frame,
            mirror: false,
          };
          if (drop && drop(combo)) continue;
          if (action.kind === "ride") riding.push(combo);
          else heroes.push(combo);
        }
      }
    }
  }
  if (duplicate && heroes[0]) heroes.push({ ...heroes[0] });
  return {
    heroes,
    riding,
    companions: [],
    sources: ["declared/layer-a.bin"],
    lookKeys: Array.from({ length: looks }, (_, i) => lookId(i)),
    requiredActions: REQUIRED_ACTIONS,
    confirmedLooks: Array.from({ length: looks }, (_, i) => syntheticConfirmedLook(lookId(i))),
  };
}

function syntheticCaptures(enumerated, { omitKey = null } = {}) {
  const captures = new Map();
  for (const combo of [...enumerated.heroes, ...enumerated.riding, ...enumerated.companions]) {
    const key = [combo.kind, combo.lookKey ?? combo.lookId ?? combo.outfit, combo.direction, combo.pose, combo.frame].join("|");
    if (omitKey && key === omitKey) {
      captures.set(key, { image: null });
      continue;
    }
    captures.set(key, {
      image: solidBody(),
      masks: { body: solidBody(), heelLeft: solidBody(), heelRight: solidBody() },
      rider: {
        identity: combo.outfit,
        visible: true,
        pieces: [combo.outfit],
        look: syntheticConfirmedLook(combo.lookId ?? combo.outfit),
      },
      displayedLayers: ["top", "bottom", "shoes", "socks"],
      look: syntheticConfirmedLook(combo.lookId ?? combo.outfit),
      phase: combo.kind === "ride" ? "ride" : "walk",
    });
  }
  return captures;
}

test("adapter coverage requires 109 looks x 4 directions x every required action/frame with unique canonical keys", async () => {
  await ensureContract();
  const { validateAdapterCoverage, canonicalCaptureKey } = await load("coverage.mjs");
  const enumerated = buildSyntheticEnumeration();
  const captures = syntheticCaptures(enumerated);
  const ok = validateAdapterCoverage({ enumerated, captures, requiredLookCount: REQUIRED_LOOKS });
  assert.equal(ok.ok, true);
  assert.equal(ok.lookCount, REQUIRED_LOOKS);
  const frameCount = REQUIRED_ACTIONS.reduce((n, action) => n + action.frames.length, 0);
  assert.equal(ok.expectedCaptures, REQUIRED_LOOKS * REQUIRED_DIRECTIONS.length * frameCount);
  assert.equal(canonicalCaptureKey(enumerated.heroes[0]), `hero|${CONTRACT_LOOKS[0].key}|down|idle|0`);

  const short = buildSyntheticEnumeration({ looks: REQUIRED_LOOKS - 1 });
  const shortResult = validateAdapterCoverage({
    enumerated: short,
    captures: syntheticCaptures(short),
    requiredLookCount: REQUIRED_LOOKS,
  });
  assert.equal(shortResult.ok, false);
  assert.ok(shortResult.findings.some((f) => f.kind === "look-count"));

  const missingFrame = buildSyntheticEnumeration({
    drop: (combo) => combo.lookKey === CONTRACT_LOOKS[0].key && combo.direction === "left" && combo.pose === "walk" && combo.frame === 1,
  });
  const missingResult = validateAdapterCoverage({
    enumerated: missingFrame,
    captures: syntheticCaptures(missingFrame),
    requiredLookCount: REQUIRED_LOOKS,
  });
  assert.equal(missingResult.ok, false);
  assert.ok(missingResult.findings.some((f) => f.kind === "missing-frame"));

  const dup = buildSyntheticEnumeration({ duplicate: true });
  const dupResult = validateAdapterCoverage({
    enumerated: dup,
    captures: syntheticCaptures(dup),
    requiredLookCount: REQUIRED_LOOKS,
  });
  assert.equal(dupResult.ok, false);
  assert.ok(dupResult.findings.some((f) => f.kind === "duplicate-key"));

  const omitted = validateAdapterCoverage({
    enumerated,
    captures: syntheticCaptures(enumerated, { omitKey: `hero|${CONTRACT_LOOKS[0].key}|down|idle|0` }),
    requiredLookCount: REQUIRED_LOOKS,
  });
  assert.equal(omitted.ok, false);
  assert.ok(omitted.findings.some((f) => f.kind === "missing-capture"));
});

test("adapter runner records a missing capture and does not fall back to legacy render", async () => {
  const { runAccept } = await import(join(root, "run.mjs"));
  const dir = mkdtempSync(join(tmpdir(), "va-adapter-miss-"));
  const adapterPath = join(dir, "adapter.mjs");
  const out = join(dir, "out");
  writeFileSync(
    adapterPath,
    `
    const image = { width: 2, height: 2, data: new Uint8ClampedArray(16) };
    export default {
      contractVersion: 1,
      enumerateCombos() {
        return {
          heroes: [{ kind: "hero", lookId: "look-000", outfit: "look-000", direction: "down", pose: "idle", frame: 0, mirror: false }],
          riding: [],
          companions: [],
          sources: [],
          requiredActions: [{ kind: "hero", pose: "idle", frames: [0] }],
          confirmedLooks: [{ lookId: "look-000", slots: { top: { id: "t", version: "1" } }, visibleLayers: ["top"], rendererBinding: "walk-layers" }],
        };
      },
      captureCombo() {
        return { image: null, masks: null, displayedLayers: [], look: null };
      },
    };
    void image;
    `,
  );
  await assert.rejects(
    () => runAccept(["--source", join(here, ".."), "--adapter", adapterPath, "--out", out]),
    /missing-capture|coverage|109/i,
  );
  const report = JSON.parse(readFileSync(join(out, "report.json"), "utf8"));
  assert.ok(report.findings.some((f) => f.kind === "missing-capture" || f.kind === "look-count" || f.kind === "missing-frame"));
  assert.equal(existsSync(join(out, "heroes", "outfitlook-000", "down_idle_0.png")), false);
});

function confirmedLookFixture() {
  return syntheticConfirmedLook("look-000");
}

test("negative fixture: wrong shoe swapped fails confirmed slot look", async () => {
  const { detectConfirmedLook } = await load("detectors.mjs");
  const confirmed = confirmedLookFixture();
  const actual = structuredClone(confirmed);
  actual.slots.shoe = { id: "look-001-shoe", version: "1" };
  const result = detectConfirmedLook({ confirmed, actual, phase: "walk" });
  assert.equal(result.ok, false);
  assert.ok(result.findings.some((f) => f.kind === "slot-mismatch" && f.slot === "shoe"));
});

test("negative fixture: wrong garment swapped fails confirmed slot look", async () => {
  const { detectConfirmedLook } = await load("detectors.mjs");
  const confirmed = confirmedLookFixture();
  const actual = structuredClone(confirmed);
  actual.slots.upper = { id: "look-001-upper", version: "1" };
  const result = detectConfirmedLook({ confirmed, actual, phase: "walk" });
  assert.equal(result.ok, false);
  assert.ok(result.findings.some((f) => f.kind === "slot-mismatch" && f.slot === "upper"));
});

test("negative fixture: missing slot fails confirmed slot look", async () => {
  const { detectConfirmedLook } = await load("detectors.mjs");
  const confirmed = confirmedLookFixture();
  const actual = structuredClone(confirmed);
  delete actual.slots.hosiery;
  const result = detectConfirmedLook({ confirmed, actual, phase: "walk" });
  assert.equal(result.ok, false);
  assert.ok(result.findings.some((f) => f.kind === "missing-slot" && f.slot === "hosiery"));
});

test("negative fixture: state after exiting trial must restore the confirmed look", async () => {
  const { detectConfirmedLook } = await load("detectors.mjs");
  const confirmed = confirmedLookFixture();
  const actual = structuredClone(confirmed);
  actual.slots.upper = { id: "trial-upper", version: "trial" };
  actual.rendererBinding = "trial-preview";
  const result = detectConfirmedLook({ confirmed, actual, phase: "after-trial" });
  assert.equal(result.ok, false);
  assert.ok(result.findings.some((f) => f.kind === "slot-mismatch" || f.kind === "renderer-mismatch" || f.kind === "stale-trial"));
});

test("negative fixture: state after exiting ride must restore the confirmed look", async () => {
  const { detectConfirmedLook } = await load("detectors.mjs");
  const confirmed = confirmedLookFixture();
  const actual = structuredClone(confirmed);
  actual.visibleLayers = ["ride-body"];
  actual.rendererBinding = "ride-layers";
  const result = detectConfirmedLook({ confirmed, actual, phase: "after-ride" });
  assert.equal(result.ok, false);
  assert.ok(result.findings.some((f) => f.kind === "layer-mismatch" || f.kind === "renderer-mismatch" || f.kind === "stale-ride"));
});

test("private source hashes use a separate path to SHA-256 map and reject content drift", async () => {
  const { comparePrivateHashes } = await load("hashes.mjs");
  const dir = mkdtempSync(join(tmpdir(), "va-private-hash-"));
  const rel = "declared/layer-a.bin";
  mkdirSync(join(dir, "declared"), { recursive: true });
  writeFileSync(join(dir, rel), Buffer.from("private-bytes"));
  const expected = { [rel]: createHash("sha256").update("private-bytes").digest("hex") };
  const ok = comparePrivateHashes(dir, expected, { declaredSources: [rel] });
  assert.equal(ok.ok, true);

  writeFileSync(join(dir, rel), Buffer.from("changed-bytes"));
  const changed = comparePrivateHashes(dir, expected, { declaredSources: [rel] });
  assert.equal(changed.ok, false);
  assert.deepEqual(changed.changed, [rel]);

  const missing = comparePrivateHashes(dir, { "declared/missing.bin": expected[rel] }, { declaredSources: ["declared/missing.bin"] });
  assert.equal(missing.ok, false);
  assert.deepEqual(missing.missing, ["declared/missing.bin"]);

  writeFileSync(join(dir, "declared/extra.bin"), Buffer.from("new"));
  const extra = comparePrivateHashes(dir, expected, { declaredSources: [rel, "declared/extra.bin"] });
  assert.equal(extra.ok, false);
  assert.ok(extra.unapproved.includes("declared/extra.bin"));
});

test("fixed 190 contract hash is reproducible and fake 109 looks with empty frames fail", async () => {
  const { loadLookContract, canonicalSetHash, REQUIRED_LOOK_COUNT } = await load("contract.mjs");
  const { validateAdapterCoverage } = await load("coverage.mjs");
  const contract = loadLookContract();
  assert.equal(contract.looks.length, REQUIRED_LOOK_COUNT);
  assert.equal(contract.looks.filter((look) => look.rig === "female").length, 92);
  assert.equal(contract.looks.filter((look) => look.rig === "male").length, 17);
  assert.equal(canonicalSetHash(contract.looks.map((look) => look.key)), "b158611ad4878900a65828f2a30a922649b295049e155dc3ee8d66ac2661a28a");
  assert.equal(contract.canonicalSetHash, "b158611ad4878900a65828f2a30a922649b295049e155dc3ee8d66ac2661a28a");
  assert.ok(contract.requiredActions.every((action) => Array.isArray(action.frames) && action.frames.length > 0));
  assert.ok(contract.privateSources && Object.keys(contract.privateSources).length > 0);

  const fakeLooks = Array.from({ length: 109 }, (_, i) => `fake-${i}`);
  const heroes = fakeLooks.map((id) => ({
    kind: "hero",
    lookId: id,
    outfit: id,
    direction: "down",
    pose: "idle",
    frame: 0,
  }));
  const captures = new Map(heroes.map((combo) => [`hero|${combo.lookId}|down|idle|0`, { image: solidBody() }]));
  const fake = validateAdapterCoverage({
    enumerated: {
      heroes,
      riding: [],
      companions: [],
      requiredActions: [{ kind: "hero", pose: "idle", frames: [] }],
    },
    captures,
  });
  assert.equal(fake.ok, false);
  assert.notEqual(fake.expectedCaptures, 0);
  assert.ok(fake.findings.some((f) => f.kind === "look-set" || f.kind === "look-count" || f.kind === "missing-frame"));

  const short = validateAdapterCoverage({
    enumerated: { heroes: [], riding: [], companions: [], lookKeys: contract.looks.slice(1).map((look) => look.key) },
    captures: new Map(),
  });
  assert.equal(short.ok, false);

  const extra = validateAdapterCoverage({
    enumerated: {
      heroes: [],
      riding: [],
      companions: [],
      lookKeys: [...contract.looks.map((look) => look.key), "extra-look"],
    },
    captures: new Map(),
  });
  assert.equal(extra.ok, false);
});

test("detectConfirmedLook rejects empty slots, extra ride slots, wrong layers, and generic renderer", async () => {
  const { detectConfirmedLook } = await load("detectors.mjs");
  const empty = detectConfirmedLook({ confirmed: { slots: {} }, actual: { slots: {} }, phase: "walk" });
  assert.equal(empty.ok, false);

  const confirmed = {
    lookId: "look",
    revision: "rev-1",
    slots: {
      accessory: null,
      hair: { id: "original-hair", version: "1" },
      hosiery: null,
      lower: { id: "lower-a", version: "1" },
      outer: null,
      shoe: { id: "shoe-a", version: "1" },
      upper: { id: "upper-a", version: "1" },
    },
    visibleLayers: ["hair", "lower", "shoe", "upper"],
    rendererBinding: "native-walk",
  };
  const rideActual = structuredClone(confirmed);
  rideActual.slots.boots = { id: "wrong-extra", version: "1" };
  rideActual.visibleLayers = ["wrong"];
  rideActual.rendererBinding = "generic";
  const ride = detectConfirmedLook({ confirmed, actual: rideActual, phase: "ride" });
  assert.equal(ride.ok, false);
  assert.ok(ride.findings.some((f) => f.kind === "slot-mismatch" || f.kind === "extra-slot" || f.kind === "layer-mismatch" || f.kind === "renderer-mismatch"));

  const trialActual = structuredClone(confirmed);
  trialActual.rendererBinding = "generic";
  trialActual.visibleLayers = ["wrong"];
  const trial = detectConfirmedLook({ confirmed, actual: trialActual, phase: "trial" });
  assert.equal(trial.ok, false);
});

test("detectRiding accepts independent top bottom and shoe slot identities", async () => {
  const { detectRiding } = await load("detectors.mjs");
  const { loadThresholds } = await load("thresholds.mjs");
  const confirmed = {
    lookId: "mix-look",
    revision: "rev-1",
    slots: {
      accessory: null,
      hair: { id: "original-hair", version: "1" },
      hosiery: null,
      lower: { id: "lower-a", version: "1" },
      outer: null,
      shoe: { id: "shoe-a", version: "1" },
      upper: { id: "upper-a", version: "1" },
    },
    visibleLayers: ["hair", "lower", "shoe", "upper"],
    rendererBinding: "native-ride",
  };
  const walk = solidBody();
  const ride = solidBody();
  const result = detectRiding(
    {
      mode: "adapter",
      outfit: "mix-look",
      walkFrame: walk,
      rideFrame: ride,
      rider: {
        identity: "mix-look",
        visible: true,
        pieces: ["upper-a", "lower-a", "shoe-a"],
        look: confirmed,
      },
      confirmedLook: confirmed,
      actualLook: confirmed,
      phase: "ride",
      heroHiddenWhileRiding: false,
    },
    loadThresholds(),
  );
  assert.equal(result.findings.some((f) => f.kind === "rider-outfit-mismatch"), false);
});

test("gateExitCode fails severe physical defects even when review or knownFailure is set", async () => {
  const { gateExitCode } = await load("gate.mjs");
  for (const kind of ["empty-frame", "interior-hole", "interior-seam", "extra-limb", "white-fringe", "hand-bar-distance", "generic-rider"]) {
    assert.equal(
      gateExitCode({
        mode: "adapter",
        findings: [{ kind, review: true, knownFailure: true }],
        unresolvedRequired: [],
        hashOk: true,
        coverageOk: true,
      }),
      1,
      kind,
    );
  }
  assert.equal(
    gateExitCode({
      mode: "adapter",
      findings: [{ kind: "heel-height", status: "unresolved", review: true }],
      unresolvedRequired: [],
      hashOk: true,
      coverageOk: true,
    }),
    1,
  );
  assert.equal(
    gateExitCode({
      mode: "legacy",
      findings: [{ kind: "generic-rider", knownFailure: true }],
      unresolvedRequired: [],
      hashOk: true,
      coverageOk: true,
    }),
    1,
  );
});

test("adapter private verification cannot be skipped by an empty self-reported source list", async () => {
  const { verifyPrivateSources } = await load("hashes.mjs");
  const { loadLookContract } = await load("contract.mjs");
  const contract = loadLookContract();
  const dir = mkdtempSync(join(tmpdir(), "va-private-skip-"));
  const result = verifyPrivateSources(dir, { declaredSources: [], expectedMap: null, contract });
  assert.equal(result.ok, false);
  assert.ok(result.missing.length > 0);
});

test("Motuan timed blue code form is whitelisted and not treated as missing texture", async () => {
  const { isApprovedCodeForm, detectMissingTexture } = await load("detectors.mjs");
  const approved = {
    companion: "motuan",
    codeForm: true,
    worldElapsedMs: 11000,
  };
  assert.equal(isApprovedCodeForm(approved), true);
  const image = solidBody({ fill: [0x12, 0x3b, 0x62, 255] });
  for (let i = 0; i < image.data.length; i += 4) {
    if (image.data[i + 3] < 16) continue;
    image.data[i] = 0x12;
    image.data[i + 1] = 0x3b;
    image.data[i + 2] = 0x62;
  }
  const allowed = detectMissingTexture(image, approved);
  assert.equal(allowed.ok, true);
  const missing = detectMissingTexture(image, { companion: "rourou", codeForm: false, worldElapsedMs: 11000 });
  assert.equal(missing.ok, false);
  assert.ok(missing.findings.some((f) => f.kind === "missing-texture"));
});

test("severe adapter defects and unresolved required layers do not exit zero", async () => {
  const { gateExitCode } = await load("gate.mjs");
  assert.equal(
    gateExitCode({
      mode: "adapter",
      findings: [{ kind: "slot-mismatch", slot: "shoes" }],
      unresolvedRequired: [],
      hashOk: true,
      coverageOk: true,
    }),
    1,
  );
  assert.equal(
    gateExitCode({
      mode: "adapter",
      findings: [],
      unresolvedRequired: ["body"],
      hashOk: true,
      coverageOk: true,
    }),
    1,
  );
  assert.equal(
    gateExitCode({
      mode: "adapter",
      findings: [],
      unresolvedRequired: [],
      hashOk: false,
      coverageOk: true,
    }),
    1,
  );
  assert.equal(
    gateExitCode({
      mode: "legacy",
      findings: [{ kind: "generic-rider", knownFailure: true }],
      unresolvedRequired: [],
      hashOk: true,
      coverageOk: true,
    }),
    1,
  );
});
