import * as T from "three";
import { MarchingCubes } from "three/addons/objects/MarchingCubes.js";

// One continuous inflated surface per pose, shared across the balloon pool.
const grid = new MarchingCubes(
  48,
  new T.MeshBasicMaterial(),
  false,
  false,
  26000,
);
grid.isolation = 0;
function palm(pose: number) {
  const n = grid.size,
    span = 1.62;
  grid.reset();
  grid.field.fill(-5);
  const surfaces: ((x: number, y: number, z: number) => number)[] = [];
  function lobe(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    rotation = 0,
    stem = 0,
    blend = 0.15,
  ) {
    const cos = Math.cos(rotation),
      sin = Math.sin(rotation);
    function distance(px: number, py: number, pz: number) {
      const dx = px - x,
        dy = py - y,
        dz = pz - z;
      const a = (dx * cos + dy * sin) / rx,
        b = Math.max(0, Math.abs(dy * cos - dx * sin) - stem) / ry;
      return (
        (1 - Math.sqrt(a * a + b * b + (dz / rz) ** 2)) * Math.min(rx, ry, rz)
      );
    }
    surfaces.push(distance);
    for (let k = 0; k < n; k++)
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const value = distance(
            ((2 * i) / n - 1) * span,
            ((2 * j) / n - 1) * span + 0.12,
            ((2 * k) / n - 1) * span,
          );
          const idx = i + n * (j + n * k),
            old = grid.field[idx];
          const overlap = Math.max(0, blend - Math.abs(old - value));
          grid.field[idx] =
            Math.max(old, value) + (overlap * overlap) / (4 * blend);
        }
  }
  lobe(
    0,
    pose === 0 ? -0.13 : -0.23,
    0,
    pose === 0 ? 1 : 0.91,
    pose === 0 ? 0.92 : 0.84,
    0.68,
  );
  if (pose === 1) {
    for (const side of [-1, 1]) {
      lobe(side * 0.91, 0.16, 0, 0.243, 0.275, 0.26, -side * 0.89, 0.32, 0.19);
      lobe(side * 0.45, 0.72, 0, 0.245, 0.29, 0.265, -side * 0.34, 0.36, 0.105);
    }
    lobe(0, 0.84, 0, 0.246, 0.29, 0.264, 0, 0.38, 0.085);
  } else if (pose === 2) {
    for (const side of [-1, 1])
      lobe(side * 0.395, 0.8, 0, 0.294, 0.315, 0.31, -side * 0.32, 0.436, 0.11);
  }
  if (pose === 2) {
    lobe(-0.46, 0.213, 0.441, 0.427, 0.251, 0.26, -0.37, 0, 0.072);
    lobe(0.38, 0.218, 0.483, 0.491, 0.286, 0.28, -0.42, 0, 0.065);
  }
  if (pose === 0) {
    for (let j = 0; j < 4; j++)
      lobe(
        (j - 1.5) * 0.403,
        [0.426, 0.514, 0.49, 0.396][j],
        0.43 - j * 0.034,
        0.265,
        0.39,
        0.28,
        0.095 - j * 0.065,
        0,
        0.042,
      );
    lobe(0.525, 0.142, 0.573, 0.441, 0.253, 0.27, -0.24, 0, 0.06);
  }
  grid.update();
  const geo = new T.BufferGeometry();
  geo.setAttribute(
    "position",
    new T.BufferAttribute(grid.positionArray.slice(0, grid.count * 3), 3),
  );
  geo.setAttribute(
    "normal",
    new T.BufferAttribute(grid.normalArray.slice(0, grid.count * 3), 3),
  );
  geo.scale(span, span, span);
  geo.translate(0, 0.12, 0);
  // Bake soft contact shadows where folded fingers meet the palm.
  const pos = geo.getAttribute("position"),
    shade = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    let closest = -Infinity,
      second = -Infinity;
    for (const surface of surfaces) {
      const v = surface(x, y, z);
      if (v > closest) {
        second = closest;
        closest = v;
      } else second = Math.max(second, v);
    }
    const occlusion =
      (pose === 1 ? 0.17 : 0.58) * Math.exp(Math.min(0, second) * 13);
    shade.fill(1 - occlusion, 3 * i, 3 * i + 3);
  }
  geo.setAttribute("color", new T.BufferAttribute(shade, 3));
  return geo;
}
export const palms = [0, 1, 2].map(palm);
grid.geometry.dispose();
