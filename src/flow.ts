export const cocoa = "#99532e";
export const pastels = ["#ffde98", "#9fe4eb", "#ffb5c8", "#c6b9f7", "#acf0cd"];
export const targetFor = [2, 0, 1] as readonly number[]; // rock, paper, scissors
export type XY = { x: number; y: number };
export type Cursor = XY & {
  pose: number;
  seen: number;
  trail: (XY & { t: number })[];
};
export const hands: Cursor[] = Array.from({ length: 2 }, () => ({
  x: 0,
  y: 0,
  seen: -Infinity,
  pose: -1,
  trail: [],
}));
export const field = Array.from({ length: 22 }, () => ({
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  r: 0,
  pose: 0,
  color: pastels[0],
  born: 0,
  pop: Infinity,
  live: false,
}));
export type Bubble = (typeof field)[number];
const rand = (a: number, b: number) => a + Math.random() * (b - a);
let last = 0,
  next = 0;
function launch(t: number, seed = false) {
  const b = field.find((b) => !b.live);
  if (!b) return;
  const w = innerWidth,
    h = innerHeight;
  const r = Math.min(w * 0.087, h * 0.088) * rand(0.78, 1.16);
  let x = 0,
    y = 0;
  for (let k = 0; k < 16; k++) {
    x = rand(r, w - r);
    y = seed ? rand(h * 0.28, h * 0.81) : h + r;
    if (
      !field.some(
        (f) => f.live && Math.hypot(f.x - x, f.y - y) < (r + f.r) * 1.16,
      )
    )
      break;
  }
  const counts = [0, 0, 0];
  for (const f of field) if (f.live && !isFinite(f.pop)) counts[f.pose]++;
  const pose = counts.includes(0)
    ? counts.indexOf(0)
    : Math.floor(Math.random() * 3);
  Object.assign(b, {
    x,
    y,
    r,
    pose,
    color:
      Math.random() < 0.105
        ? cocoa
        : pastels[Math.floor(Math.random() * pastels.length)],
    live: true,
    born: t,
    pop: Infinity,
    vx: rand(-0.16, 0.16) * Math.min(w, h),
    vy: -h * rand(0.125, 0.224),
  });
}
export function resetFlow(t: number) {
  field.forEach((b) => (b.live = false));
  hands.forEach((h) => {
    h.seen = -Infinity;
    h.trail = [];
    h.pose = -1;
  });
  last = t;
  next = t + 200;
  for (let i = 0; i < 10; i++) launch(t, true);
}
export function flow(t: number, slow: boolean, fever: boolean) {
  const dt = Math.min(0.09, (t - last) / 1000) * (slow ? 0.16 : 1);
  last = t;
  if (t >= next) {
    const n = Math.floor(rand(1, fever ? 6 : 4));
    for (let i = 0; i < n; i++) launch(t);
    next = t + rand(365, 840) * (fever ? 0.61 : 1);
  }
  for (const b of field) {
    if (!b.live) continue;
    if (isFinite(b.pop)) {
      if (t - b.pop > 610) b.live = false;
      continue;
    }
    b.vx = Math.max(-innerWidth * 0.23, Math.min(innerWidth * 0.23, b.vx));
    b.x +=
      (b.vx + Math.sin((t - b.born) * 0.002 + b.y * 0.002) * b.r * 0.43) * dt;
    b.y += b.vy * dt * (fever ? 1.24 : 1.06);
    if (b.x < b.r || b.x > innerWidth - b.r) {
      b.x = Math.max(b.r, Math.min(innerWidth - b.r, b.x));
      b.vx *= -1;
    }
    if (b.y < -2 * b.r) b.live = false;
  }
  // Soft separation keeps the gesture silhouettes readable.
  field.forEach((a, i) => {
    if (!a.live || isFinite(a.pop)) return;
    for (let j = 0; j < i; j++) {
      const b = field[j];
      if (!b.live || isFinite(b.pop)) continue;
      const dx = a.x - b.x,
        dy = a.y - b.y,
        d = Math.hypot(dx, dy) || 1;
      const push =
        (Math.max(0, (a.r + b.r) * 0.97 - d) * Math.min(0.4, dt * 6)) / d;
      a.x += dx * push;
      b.x -= dx * push;
      a.y += dy * push;
      b.y -= dy * push;
    }
  });
}
export function sweep(a: XY, b: XY, p: XY) {
  const x = b.x - a.x,
    y = b.y - a.y;
  const u = Math.min(
    1,
    Math.max(0, ((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1)),
  );
  return Math.hypot(p.x - a.x - u * x, p.y - a.y - u * y);
}
