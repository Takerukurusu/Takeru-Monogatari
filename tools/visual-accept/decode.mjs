import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { decodePng } from "./png.mjs";

const cache = new Map();

export function decodeImageFile(path) {
  if (cache.has(path)) return cache.get(path);
  const lower = path.toLowerCase();
  let image;
  if (lower.endsWith(".png")) {
    image = decodePng(readFileSync(path));
  } else {
    const proc = spawnSync("ffmpeg", ["-v", "error", "-i", path, "-f", "image2pipe", "-vcodec", "png", "-"], {
      encoding: "buffer",
      maxBuffer: 64 * 1024 * 1024,
    });
    if (proc.status !== 0) {
      throw new Error(`ffmpeg decode failed for ${path}: ${proc.stderr?.toString() || proc.status}`);
    }
    image = decodePng(proc.stdout);
  }
  cache.set(path, image);
  return image;
}

export function cropFrame(atlas, spec, index) {
  const [cw, ch] = spec.cell;
  const cols = spec.cols;
  const sx = (index % cols) * cw;
  const sy = Math.floor(index / cols) * ch;
  const data = new Uint8ClampedArray(cw * ch * 4);
  for (let y = 0; y < ch; y += 1) {
    for (let x = 0; x < cw; x += 1) {
      const si = ((sy + y) * atlas.width + (sx + x)) * 4;
      const di = (y * cw + x) * 4;
      data[di] = atlas.data[si] ?? 0;
      data[di + 1] = atlas.data[si + 1] ?? 0;
      data[di + 2] = atlas.data[si + 2] ?? 0;
      data[di + 3] = atlas.data[si + 3] ?? 0;
    }
  }
  return { width: cw, height: ch, data };
}

export function flipX(image) {
  const { width, height, data } = image;
  const out = new Uint8ClampedArray(data.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const si = (y * width + x) * 4;
      const di = (y * width + (width - 1 - x)) * 4;
      out[di] = data[si];
      out[di + 1] = data[si + 1];
      out[di + 2] = data[si + 2];
      out[di + 3] = data[si + 3];
    }
  }
  return { width, height, data: out };
}
