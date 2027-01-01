import { decodeImageFile, cropFrame, flipX } from "./decode.mjs";
import { publicFile } from "./enumerate.mjs";

export function renderHeroCombo(root, combo) {
  const atlas = decodeImageFile(publicFile(root, combo.spec.src));
  let frame = cropFrame(atlas, combo.spec, combo.frame);
  if (combo.mirror) frame = flipX(frame);
  return frame;
}

export function renderRideCombo(root, combo, rideImages) {
  if (combo.direction === "left" || combo.direction === "right") {
    const src = rideImages.side;
    if (!src) return null;
    const half = Math.floor(src.width / 2);
    const x0 = combo.direction === "right" || combo.direction === "left" ? (combo.direction === "right" ? half : 0) : 0;
    // side-v9 master: left rider occupies the left half, right rider the right half.
    const data = new Uint8ClampedArray(half * src.height * 4);
    const origin = combo.direction === "right" ? half : 0;
    for (let y = 0; y < src.height; y += 1) {
      for (let x = 0; x < half; x += 1) {
        const si = (y * src.width + origin + x) * 4;
        const di = (y * half + x) * 4;
        data[di] = src.data[si];
        data[di + 1] = src.data[si + 1];
        data[di + 2] = src.data[si + 2];
        data[di + 3] = src.data[si + 3];
      }
    }
    return { width: half, height: src.height, data };
  }
  const atlas = rideImages.frontRear;
  if (!atlas) return null;
  const cell = Math.floor(atlas.width / 2);
  const index = combo.direction === "down" ? 1 : 3;
  const sx = (index % 2) * cell;
  const sy = Math.floor(index / 2) * cell;
  const data = new Uint8ClampedArray(cell * cell * 4);
  for (let y = 0; y < cell; y += 1) {
    for (let x = 0; x < cell; x += 1) {
      const si = ((sy + y) * atlas.width + sx + x) * 4;
      const di = (y * cell + x) * 4;
      data[di] = atlas.data[si];
      data[di + 1] = atlas.data[si + 1];
      data[di + 2] = atlas.data[si + 2];
      data[di + 3] = atlas.data[si + 3];
    }
  }
  return { width: cell, height: cell, data };
}

export function contactSheet(frames, cols = 8, pad = 4, bg = [18, 24, 38, 255]) {
  if (!frames.length) return { width: 1, height: 1, data: new Uint8ClampedArray(4) };
  const cellW = Math.max(...frames.map((f) => f.width));
  const cellH = Math.max(...frames.map((f) => f.height));
  const rows = Math.ceil(frames.length / cols);
  const width = cols * cellW + (cols + 1) * pad;
  const height = rows * cellH + (rows + 1) * pad;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = bg[0];
    data[i + 1] = bg[1];
    data[i + 2] = bg[2];
    data[i + 3] = bg[3];
  }
  frames.forEach((frame, n) => {
    const col = n % cols;
    const row = Math.floor(n / cols);
    const ox = pad + col * (cellW + pad) + Math.floor((cellW - frame.width) / 2);
    const oy = pad + row * (cellH + pad) + (cellH - frame.height);
    for (let y = 0; y < frame.height; y += 1) {
      for (let x = 0; x < frame.width; x += 1) {
        const si = (y * frame.width + x) * 4;
        if (frame.data[si + 3] < 8) continue;
        const di = ((oy + y) * width + ox + x) * 4;
        data[di] = frame.data[si];
        data[di + 1] = frame.data[si + 1];
        data[di + 2] = frame.data[si + 2];
        data[di + 3] = frame.data[si + 3];
      }
    }
  });
  return { width, height, data };
}
