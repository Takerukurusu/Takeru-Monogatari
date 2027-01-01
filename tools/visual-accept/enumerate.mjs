import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const DIRECTIONS = [
  { id: "down", atlas: "front", mirror: false },
  { id: "up", atlas: "rear", mirror: false },
  { id: "right", atlas: "side", mirror: false },
  { id: "left", atlas: "side", mirror: true },
];

export function resolveSourceRoot(input) {
  const root = input || process.cwd();
  if (existsSync(join(root, "sites-v23", "app", "walker-art-catalog.json"))) return root;
  if (existsSync(join(root, "app", "walker-art-catalog.json"))) return root;
  throw new Error(`walker-art-catalog.json not found under ${root}`);
}

export function appDir(root) {
  if (existsSync(join(root, "sites-v23", "app", "walker-art-catalog.json"))) return join(root, "sites-v23", "app");
  return join(root, "app");
}

export function publicDir(root) {
  if (existsSync(join(root, "sites-v23", "public"))) return join(root, "sites-v23", "public");
  return join(root, "public");
}

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function uniqueFrames(spec, pose) {
  if (Array.isArray(spec.frames) && spec.frames.length) return [...new Set(spec.frames)];
  if (pose === "walk") return [...new Set(spec.walk ?? spec.idle ?? [0])];
  return [...new Set(spec.idle ?? [0])];
}

function discoverCatalogs(root) {
  const dir = appDir(root);
  const catalogs = [];
  const primary = join(dir, "walker-art-catalog.json");
  catalogs.push({ path: primary, data: readJson(primary) });
  for (const name of readdirSync(dir)) {
    if (name === "walker-art-catalog.json") continue;
    if (!/\.json$/i.test(name)) continue;
    if (!/(wardrobe|outfit|walker|atlas|manifest)/i.test(name)) continue;
    try {
      const data = readJson(join(dir, name));
      if (data && typeof data === "object" && (data.heroes || data.outfits || data.slots)) {
        catalogs.push({ path: join(dir, name), data });
      }
    } catch {
      // Ignore non-catalog JSON.
    }
  }
  return catalogs;
}

function heroesFrom(data) {
  if (data.heroes && typeof data.heroes === "object") return data.heroes;
  if (data.outfits && typeof data.outfits === "object") return data.outfits;
  return {};
}

export function enumerateCombos(sourceRoot) {
  const root = resolveSourceRoot(sourceRoot);
  const catalogs = discoverCatalogs(root);
  const heroes = [];
  const companions = [];
  const sources = new Set();
  for (const catalog of catalogs) {
    const heroMap = heroesFrom(catalog.data);
    for (const [outfit, set] of Object.entries(heroMap)) {
      if (!set || typeof set !== "object") continue;
      for (const direction of DIRECTIONS) {
        const art = set[direction.atlas];
        if (!art) continue;
        for (const pose of ["idle", "walk"]) {
          const spec = pose === "walk" ? art.move ?? art.idle : art.idle ?? art.move;
          if (!spec?.src) continue;
          sources.add(spec.src.split("?")[0]);
          for (const frame of uniqueFrames(spec, pose)) {
            heroes.push({
              kind: "hero",
              outfit: String(outfit),
              direction: direction.id,
              atlasDir: direction.atlas,
              mirror: direction.mirror,
              pose,
              frame,
              spec,
              catalog: catalog.path,
            });
          }
        }
      }
    }
    const cats = catalog.data.cats && typeof catalog.data.cats === "object" ? catalog.data.cats : {};
    for (const [cat, set] of Object.entries(cats)) {
      for (const direction of DIRECTIONS) {
        const art = set[direction.atlas];
        if (!art) continue;
        for (const pose of ["idle", "walk"]) {
          const spec = pose === "walk" ? art.move ?? art.idle : art.idle ?? art.move;
          if (!spec?.src) continue;
          sources.add(spec.src.split("?")[0]);
          const frames = uniqueFrames(spec, pose);
          companions.push({
            kind: "companion",
            cat,
            direction: direction.id,
            atlasDir: direction.atlas,
            mirror: direction.mirror,
            pose,
            frame: frames[0] ?? 0,
            spec,
          });
        }
      }
    }
  }
  const pub = publicDir(root);
  const riding = [];
  const rideAssets = [
    "/vehicle-v66/front-rear-v6-alpha-v2.png",
    "/vehicle-v66/side-v9-master.webp",
    "/companion/rider-ride-left-nocat.webp",
    "/companion/rider-ride-right-nocat.webp",
  ];
  for (const src of rideAssets) sources.add(src);
  const rideAvailable = rideAssets.filter((src) => existsSync(join(pub, src.slice(1))));
  if (rideAvailable.length || rideAssets.length) {
    const outfits = [...new Set(heroes.map((h) => h.outfit))];
    for (const outfit of outfits) {
      for (const direction of DIRECTIONS) {
        riding.push({
          kind: "ride",
          outfit,
          direction: direction.id,
          mirror: direction.id === "left",
          pose: "ride",
          frame: 0,
        });
      }
    }
  }
  return { root, heroes, companions, riding, sources: [...sources].sort(), catalogs: catalogs.map((c) => c.path) };
}

export function publicFile(root, src) {
  return join(publicDir(root), src.split("?")[0].replace(/^\//, ""));
}
