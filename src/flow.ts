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
  fan: false,
  unfolding: false,
  fanX: 0,
  fanY: 0,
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
    fan: false,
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
  next = t + 480;
  queue.length = 0;
  wave = 0;
  fanHits = 0;
  for (let i = 0; i < 6; i++) launch(t, true);
}

let wave = 0,
  fanHits = 0;
const queue: {
  at: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  pose: number;
  color: string;
}[] = [];
export function opening(t: number, hit: Bubble) {
  if (hit.fan) return ++fanHits === 5;
  const w = innerWidth,
    h = innerHeight;
  const dir = hit.x < w / 2 ? 1 : -1;
  const span = Math.min(
    0.72 * w,
    dir > 0 ? w * 0.92 - hit.x : hit.x - w * 0.08,
  );
  const center = Math.max(0.45 * h, Math.min(0.72 * h, hit.y));
  const offset = Math.floor(rand(0, 5));
  for (let i = 1; i <= 5; i++) {
    const b = launch(t, true);
    if (!b) break;
    const u = i / 5;
    Object.assign(b, {
      pose: hit.pose,
      color: pastels[(offset + i) % 5],
      fan: true,
      unfolding: true,
      r: Math.min(span * 0.092, h * 0.077),
      x: hit.x,
      y: hit.y,
      fanX: hit.x + dir * span * u,
      fanY: center - h * 0.17 * Math.sin(Math.PI * u),
      vx: 0,
      vy: -h * 0.072,
      wobble: 0.28,
    });
  }
  next = t + 1250;
  return false;
}
function formation(t: number, age: number) {
  const w = innerWidth,
    h = innerHeight;
  const type =
    age < 3000 ? 0 : wave === 0 ? 1 : wave === 1 ? 3 : Math.floor(rand(0, 5));
  if (age >= 3000) wave++;
  const count = [1, 5, 4, 7, 4][type],
    pose = Math.floor(rand(0, 3)),
    dir = Math.random() < 0.5 ? 1 : -1;
  const trap =
    type === 2
      ? Math.random() < 0.4
      : type !== 1 && age > 3000 && Math.random() < count * 0.085;
  const base = rand(0.24, 0.76);
  for (let i = 0; i < count; i++) {
    const u = count === 1 ? 0.5 : i / (count - 1);
    let x = base,
      y = 1.04,
      vx = 0,
      vy = -0.36,
      delay = 0;
    switch (type) {
      case 0:
        x = rand(0.15, 0.85);
        vx = (0.5 - x) * 0.48;
        vy = -0.45;
        break;
      case 1:
        x = 0.13 + 0.74 * u;
        delay = i * 68;
        vy = -0.31 - 0.12 * Math.sin(Math.PI * u);
        break;
      case 2:
        x = base + 0.04 * Math.sin(i);
        delay = i * 310;
        vy = -0.43;
        break;
      case 3:
        x = 0.1 + 0.8 * u;
        delay = 300;
        vx = (u - 0.5) * 0.1;
        vy = -rand(0.31, 0.54);
        break;
      case 4:
        x = i % 2 ? 0.92 : 0.08;
        y = 0.86;
        vx = i % 2 ? -0.23 : 0.23;
        vy = -0.31;
        delay = i * 195;
    }
    queue.push({
      at: t + delay,
      x: (dir > 0 ? x : 1 - x) * w,
      y: y * h,
      vx: vx * w,
      vy: vy * h,
      pose: type >= 3 ? (pose + i) % 3 : pose,
      color:
        trap && i === Math.min(2, count - 1) ? cocoa : pastels[(i + wave) % 5],
    });
  }
  next =
    t +
    (age < 3000
      ? 510
      : wave === 1
        ? 2400
        : count === 1
          ? 410
          : rand(1180, 1680));
}
export function flow(t: number, slow: boolean, start: number, hit: number) {
  const dt = Math.min(0.09, (t - last) / 1000) * (slow ? 0.16 : 1);
  last = t;
  if (t >= next) {
    if (start) formation(t, t - start);
    else {
      if (field.filter((b) => b.live).length < 8) launch(t, true);
      next = t + 360;
    }
  }
  while (queue.length && queue[0].at <= t) {
    const shot = queue.shift()!,
      b = launch(t);
    if (b)
      Object.assign(b, shot, {
        r: Math.min(innerWidth * 0.066, innerHeight * 0.078),
      });
  }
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
    if (b.fan && b.unfolding) {
      const ease = Math.min(1, (t - b.born) / 220);
      b.unfolding = ease < 1;
      b.x += (b.fanX - b.x) * ease;
      b.y += (b.fanY - b.y) * ease;
      continue;
    }
    const decay = Math.exp(-dt * 8);
    b.x += (b.kickX * (1 - decay)) / 8;
    b.y += (b.kickY * (1 - decay)) / 8;
    b.kickX *= decay;
    b.kickY *= decay;
    b.wobble *= Math.exp(-dt * 5);
    b.vx = Math.max(-innerWidth * 0.23, Math.min(innerWidth * 0.23, b.vx));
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
    b.y += b.vy * dt * (start ? 1 : 0.5);
    if (b.fan && t - b.born > 2350) b.vy = -innerHeight * 0.36;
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
      if (a.dj || b.dj || (a.fan && b.fan)) continue;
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
    if (!f.live || isFinite(f.pop) || f.fan) continue;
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
