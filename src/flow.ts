export const cocoa = "#99532e";
export const pastels = ["#ffde98", "#9fe4eb", "#ffb5c8", "#c6b9f7", "#acf0cd"];
export const targetFor = [2, 0, 1] as readonly number[]; // rock, paper, scissors
export type XY = { x: number; y: number };
export type Cursor = XY & {
  speed: number;
  changed: number;
  count: number;
  strike: number;
  direction: number;
  whoosh: number;
  pose: number;
  seen: number;
  trail: (XY & { t: number })[];
};
export const hands: Cursor[] = Array.from({ length: 2 }, () => ({
  x: 0,
  y: 0,
  speed: 0,
  changed: 0,
  count: 0,
  strike: -Infinity,
  direction: 0,
  whoosh: 0,
  seen: -Infinity,
  pose: -1,
  trail: [],
}));
export const field = Array.from({ length: 22 }, () => ({
  x: 0,
  y: 0,
  kickX: 0,
  kickY: 0,
  wobble: 0,
  angle: 0,
  power: 1,
  miss: -Infinity,
  vx: 0,
  vy: 0,
  r: 0,
  lane: 0,
  dj: false,
  shades: false,
  pose: 0,
  color: pastels[0],
  born: 0,
  pop: Infinity,
  live: false,
  panicUntil: 0,
  tease: false,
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
      !seed && Math.random() < 0.105
        ? cocoa
        : pastels[Math.floor(Math.random() * pastels.length)],
    live: true,
    panicUntil: 0,
    tease: false,
    kickX: 0,
    kickY: 0,
    wobble: 0,
    angle: 0,
    power: 1,
    miss: -Infinity,
    dj: false,
    shades: false,
    lane: 0,
    born: t,
    pop: Infinity,
    vx: rand(-0.16, 0.16) * Math.min(w, h),
    vy: -h * rand(0.22, 0.31),
  });
  return b;
}
export function resetFlow(t: number) {
  field.forEach((b) => (b.live = false));
  hands.forEach((h) => {
    h.speed = h.count = h.whoosh = 0;
    h.strike = -Infinity;
    h.seen = -Infinity;
    h.trail = [];
    h.pose = -1;
  });
  last = t;
  next = t;
  lastPose = -1;
  // Three stable silhouettes until the first hit. Keep one of each in reach.
  const offset = Math.floor(rand(0, 3));
  for (let i = 0; i < 3; i++) {
    const b = launch(t, true)!;
    Object.assign(b, {
      pose: (i + offset) % 3,
      x: innerWidth * [0.23, 0.5, 0.77][i],
      y: innerHeight * [0.6, 0.38, 0.65][i],
      r: Math.min(innerWidth * 0.096, innerHeight * 0.105),
      vx: 0,
      vy: 0,
    });
  }
}
let lastPose = -1;
function scatter(t: number, age: number) {
  const w = innerWidth,
    h = innerHeight;
  const speed = Math.min(1, age / 7200);
  const live = field.filter((b) => b.live && !isFinite(b.pop));
  next = t + rand(245, 395) - speed * 100;
  if (live.length >= 6 + Math.floor(speed * 5)) return;
  const b = launch(t);
  if (!b) return;
  // Pick the least crowded path, including where balloons will be shortly.
  const side = Math.random() < 0.28 ? (Math.random() < 0.5 ? -1 : 1) : 0;
  const vy = -h * rand(0.31, 0.4 + speed * 0.09);
  let best = -Infinity;
  for (let i = 0; i < 12; i++) {
    const x = side ? (side === 1 ? w - b.r : b.r) : rand(b.r, w - b.r);
    const y = side ? rand(0.75, 0.97) * h : h + b.r;
    const vx = side ? -side * w * rand(0.16, 0.29) : (0.5 - x / w) * w * 0.32;
    const gap = Math.min(
      ...live.map((f) =>
        Math.min(
          ...[0, 0.4, 0.85].map(
            (dt) =>
              Math.hypot(
                x - f.x + (vx - f.vx) * dt,
                y - f.y + (vy - f.vy) * dt,
              ) /
              (b.r + f.r),
          ),
        ),
      ),
    );
    if (gap > best) {
      best = gap;
      Object.assign(b, { x, y, vx, vy });
    }
  }
  if (best < 0.97) {
    b.live = false;
    next = t + 95;
    return;
  }
  if (b.pose === lastPose) b.pose = (b.pose + 1 + Math.floor(rand(0, 2))) % 3;
  lastPose = b.pose;
  if (age < 3000 && b.color === cocoa)
    b.color = pastels[Math.floor(rand(0, 5))];
}
export function flow(t: number, slow: boolean, start: number, hit: number) {
  const dt = Math.min(0.09, (t - last) / 1000) * (slow ? 0.16 : 1);
  last = t;
  if (start && t >= next) scatter(t, t - start);
  for (const b of field) {
    if (!b.live) continue;
    if (isFinite(b.pop)) {
      if (t - b.pop > 610) b.live = false;
      continue;
    }
    if (b.dj) {
      const u = (t - b.born) / 1000;
      if (u >= 5) {
        b.live = false;
        continue;
      }
      b.y =
        innerHeight *
        (0.65 -
          0.043 * u +
          0.48 * Math.max(0, 1 - u / 0.7) ** 3 -
          0.61 * Math.max(0, u - 4) ** 2);
      continue;
    }
    const decay = Math.exp(-dt * 8);
    b.x += (b.kickX * (1 - decay)) / 8;
    b.y += (b.kickY * (1 - decay)) / 8;
    b.kickX *= decay;
    b.kickY *= decay;
    b.wobble *= Math.exp(-dt * 5);
    b.vx = Math.max(-innerWidth * 0.23, Math.min(innerWidth * 0.23, b.vx));
    if (start)
      b.x +=
        (b.vx + Math.sin((t - b.born) * 0.002 + b.y * 0.002) * b.r * 0.43) * dt;
    b.tease = !!start && t - hit > 1150;
    if (b.tease) b.x += Math.cos(t * 0.012 + b.born) * b.r * 2.7 * dt;
    if (!start) {
      const hand = hands.find(
        (h) => t - h.seen < 200 && targetFor[h.pose] === b.pose,
      );
      if (hand) {
        b.x += (hand.x - b.x) * dt * 1.65;
        b.y += (hand.y - b.y) * dt * 1.65;
      }
    }
    if (start && b.vy === 0) b.vy = -innerHeight * 0.22;
    b.y += b.vy * dt;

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
      if (a.dj || b.dj) continue;
      const push =
        (Math.max(0, (a.r + b.r) * 0.97 - d) * Math.min(0.4, dt * 6)) / d;
      if (push > 0) {
        const compression = Math.min(0.19, push * 0.9);
        a.wobble = Math.max(a.wobble, compression);
        b.wobble = Math.max(b.wobble, compression);
        const impulse = push * 4;
        a.kickX += dx * impulse;
        b.kickX -= dx * impulse;
        a.kickY += dy * impulse;
        b.kickY -= dy * impulse;
      }
      a.x += dx * push;
      b.x -= dx * push;
      a.y += dy * push;
      b.y -= dy * push;
    }
  });
  const special = field.find((b) => b.live && b.dj && !isFinite(b.pop));
  if (special)
    for (const other of field) {
      if (!other.live || other === special || isFinite(other.pop)) continue;
      const gap = 1.86 * special.r + 1.2 * other.r,
        dx = other.x - special.x,
        dy = other.y - special.y;
      if (Math.hypot(dx, dy) < gap) {
        const direction = Math.atan2(dy, dx);
        other.x = special.x + Math.cos(direction) * gap;
        other.y = special.y + Math.sin(direction) * gap;
      }
    }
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

export function ripple(b: Bubble) {
  for (const f of field) {
    if (!f.live || isFinite(f.pop)) continue;
    const dx = f.x - b.x,
      dy = f.y - b.y,
      d = Math.hypot(dx, dy);
    if (!d || d > b.r * 5) continue;
    const force = (1 - d / (5 * b.r)) ** 2 * b.power;
    const kick = (Math.min(10, force * (b.pose === 2 ? 15 : 10)) * b.r) / d;
    f.kickX += dx * kick;
    f.kickY += dy * kick;
    f.wobble = Math.min(0.42, f.wobble + force * 0.62);
  }
}
