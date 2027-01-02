import type { Bubble } from "./flow";
const clamp = (x: number) => Math.max(0, Math.min(1, x));
let previous = -1;
function stain(b: Bubble, time: number) {
  // Pick a different profile on each hit. Bake randomness once so the edges stay stable.
  const kind =
    previous < 0
      ? Math.floor(Math.random() * 4)
      : (previous + 1 + Math.floor(Math.random() * 3)) % 4;
  previous = kind;
  const r = Math.min(innerHeight, innerWidth) * (0.144 + 0.04 * Math.random());
  const tilt = (Math.random() - 0.5) * 0.85;
  const width = [1.24, 0.72, 1, 0.9][kind],
    height = [0.55, 1.07, 0.82, 0.74][kind];
  const phase = Math.random() * Math.PI * 2;
  const lobes = [5, 3, 11, 6][kind];
  const sign = Math.random() < 0.5 ? -1 : 1;
  const delay = 0.38 + 0.44 * Math.random();
  const project = (a: number, d: number) => {
    const u = Math.cos(a) * d * width,
      v = Math.sin(a) * d * height;
    return { x: u + tilt * v, y: v };
  };
  const x = Math.max(r, Math.min(innerWidth - r, b.x)),
    y = Math.max(r * 1.35, Math.min(innerHeight - r * 1.55, b.y));
  const dots = Array.from({ length: [15, 10, 32, 22][kind] }, () => {
    const a =
      kind === 3
        ? phase + (Math.random() - 0.5) * 1.9
        : Math.random() * Math.PI * 2;
    return {
      ...project(a, 0.84 + Math.random() * 1.25),
      r: 0.018 + Math.random() ** 2 * (kind === 1 ? 0.21 : 0.125),
    };
  });
  const edge = Array.from({ length: 60 }, (_, i) => {
    const a = (i * Math.PI) / 30;
    const ray =
      Math.max(0, Math.cos(lobes * a + phase)) ** (kind === 2 ? 4 : 2);
    const fan = kind === 3 ? 0.54 * Math.max(0, Math.cos(a - phase)) ** 4 : 0;
    return project(
      a,
      0.65 +
        0.1 * Math.sin(3 * a + phase) +
        0.1 * Math.random() +
        ray * [0.5, 0.24, 0.92, 0.31][kind] +
        fan,
    );
  });
  const count = [5, 2, 4, 3][kind];
  const drips = Array.from({ length: count }, (_, i) => ({
    x: width * ((i + 0.25 + Math.random() * 0.5) / count - 0.5),
    w: 0.04 + Math.random() * (kind === 1 ? 0.095 : 0.055),
    len: 0.48 + Math.random() * 1.28,
    lag: Math.random() * 0.52,
  }));
  return (c: CanvasRenderingContext2D, t: number) => {
    const age = (t - time) / 1000;
    if (age < 0) return true;
    if (age >= 3.25) return false;
    const fly = clamp(age / 0.18),
      spread = 1 - (1 - fly) ** 3,
      flow = Math.max(0, age - delay);
    c.save();
    c.translate(
      b.x + (x - b.x) * spread,
      b.y +
        (y - b.y) * spread +
        r * flow * flow * (0.14 + Math.max(0, flow - 1.8) * 0.38),
    );
    const s = r * (spread + 0.14 * Math.sin(fly * Math.PI));
    const bounce = Math.sin(fly * Math.PI) * 0.24;
    c.scale(s * (1 + bounce), s * (1 - bounce));
    c.globalAlpha = clamp((3.25 - age) / 0.69);
    c.shadowBlur = 0;
    const blob = new Path2D();
    const last = edge[edge.length - 1];
    blob.moveTo((last.x + edge[0].x) / 2, (last.y + edge[0].y) / 2);
    edge.forEach((p, i) => {
      const q = edge[(i + 1) % edge.length];
      blob.quadraticCurveTo(p.x, p.y, (p.x + q.x) / 2, (p.y + q.y) / 2);
    });
    blob.closePath();
    for (const d of dots) {
      const top = d.y + flow * flow * d.r * 1.3;
      blob.moveTo(d.x + d.r, top);
      blob.ellipse(d.x, top, d.r, d.r * (1 + flow * 0.45), 0, 0, Math.PI * 2);
    }
    for (const { x, w, len, lag } of drips) {
      const y = 0.39 + len * clamp((flow - lag) / 1.85) ** 1.6;
      blob.moveTo(x + w * 1.85, 0.22);
      blob.bezierCurveTo(x + w * 0.36, 0.6, x + w * 0.48, y - 0.23, x + w, y);
      blob.arc(x, y, w, 0, Math.PI);
      blob.bezierCurveTo(
        x - w * 0.48,
        y - 0.24,
        x - w * 0.36,
        0.6,
        x - w * 1.85,
        0.22,
      );
      blob.closePath();
    }
    const glaze = c.createLinearGradient(0, -0.86, 0, 1.6);
    glaze.addColorStop(0, "#b46a37");
    glaze.addColorStop(0.42, "#803c20");
    glaze.addColorStop(1, "#54240f");
    c.fillStyle = glaze;
    c.fill(blob);
    // A little coiled chocolate pile splats flat into the stain.
    if (age < 0.85) {
      c.save();
      c.translate(0, -0.09 - 0.19 * Math.sin(fly * Math.PI));
      c.rotate(tilt);
      c.scale(sign * width, height * 1.2 * clamp((0.85 - age) / 0.34));
      c.lineCap = "round";
      c.lineJoin = "round";
      c.beginPath();
      c.moveTo(-0.32, 0.22);
      c.quadraticCurveTo(0.6, 0.28, 0.27, 0.12);
      c.lineTo(-0.23, -0.02);
      c.quadraticCurveTo(-0.36, -0.13, 0.18, -0.12);
      c.quadraticCurveTo(0.24, -0.17, -0.05, -0.34);
      for (const [width, color] of [
        [0.25, "#55240f"],
        [0.2, "#ad5e30"],
        [0.04, "#da9258"],
      ] as const) {
        c.lineWidth = width;
        c.strokeStyle = color;
        c.stroke();
        c.translate(0, -0.022);
      }
      c.restore();
    }
    c.clip(blob);
    c.lineCap = "round";
    c.lineWidth = 0.046;
    c.strokeStyle = "#ffcf937a";
    c.beginPath();
    c.ellipse(-0.22, -0.18, 0.36, 0.23, -0.52, 3.42, 4.95);
    c.stroke();
    c.fillStyle = "#ffdbac99";
    for (const { x, w, len, lag } of drips) {
      const y = 0.39 + len * clamp((flow - lag) / 1.85) ** 1.6;
      if (y > 0.64) {
        c.beginPath();
        c.ellipse(x - w * 0.35, y, w * 0.21, w * 0.4, 0, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();
    return true;
  };
}
let stains: ReturnType<typeof stain>[] = [];
export function splat(b: Bubble, t: number) {
  stains.push(stain({ ...b }, t));
  if (stains.length > 2) stains.shift();
}
export function clearMess() {
  stains = [];
}
export function paintMess(c: CanvasRenderingContext2D, t: number) {
  if (stains.length) stains = stains.filter((render) => render(c, t));
}
