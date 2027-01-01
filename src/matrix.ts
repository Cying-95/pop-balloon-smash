import {
  field,
  pastels,
  hands,
  targetFor,
  type Bubble,
  type Cursor,
} from "./flow";
import { reduced } from "./impact";
export const matrixDemo = new URLSearchParams(location.search).has("matrix");
export let matrix = false;
let layer: HTMLCanvasElement | undefined,
  lastFrame = 0,
  nextSpawn = 0,
  lockStart = 0;
export let resisted: Cursor | undefined;
let locked: Bubble | undefined;
export const responses = new Map<
  Bubble,
  { amount: number; x: number; y: number; scared: boolean }
>();
const shots: { x: number; y: number; time: number; angle: number }[] = [];
export function setMatrix(on: boolean) {
  matrix = on;
  document.body.classList.toggle("matrix", on);
  resisted = undefined;
  responses.clear();
  locked = undefined;
  lastFrame = nextSpawn = 0;
  shots.length = 0;

  if (on) {
    layer ??= document.createElement("canvas");
    layer.id = "rain";
    document.body.prepend(layer);
    for (const b of field) if (!isFinite(b.pop) && !b.dj) b.live = false;
  } else layer?.remove();
}
export function volley(t: number, ms: number) {
  const w = innerWidth,
    h = innerHeight;
  const dt = Math.min(0.06, Math.max(0, (ms - lastFrame) / 1000));
  lastFrame = ms;
  const radius = Math.min(h * 0.106, w * 0.109);
  const live = field.filter((b) => b.live && !isFinite(b.pop));
  let closest = 3.05;
  let target: Bubble | undefined;
  let pursuer: Cursor | undefined;
  for (const b of field) {
    if (b.live && t - b.pop > 610) b.live = false;
  }
  for (const b of live)
    for (const hand of hands) {
      if (hand.pose < 0 || t - hand.seen > 160) continue;
      const distance = Math.hypot(b.x - hand.x, b.y - hand.y) / radius;
      if (distance < closest) {
        closest = distance;
        target = b;
        pursuer = hand;
      }
    }
  for (const b of live) {
    const focused = b === target && pursuer;
    if (focused && locked !== b) lockStart = t;
    const age = t - lockStart;
    const pressure = focused ? Math.min(1, (3.05 - closest) / 1.5) : 0;
    const react = responses.get(b)!;
    react.amount +=
      (pressure - react.amount) * (1 - Math.exp(-dt * (focused ? 10 : 14)));
    if (focused) {
      const dir = Math.atan2(focused.y - b.y, focused.x - b.x);
      react.x = Math.cos(dir);
      react.y = Math.sin(dir);
      react.scared = targetFor[focused.pose] === b.pose;
      if (!react.scared && closest < 1.2 && t - b.miss > 680) {
        b.miss = t;
        b.kickX = -react.x * radius * 4;
        b.kickY = -react.y * radius * 4;
      }
    }
    const rate = focused && age < 490 ? 0.19 : 1;
    b.r = radius;
    const dodge =
      focused && age < 320 && !reduced ? pressure * radius * 1.85 : 0;
    b.x += (rate * b.vx + b.kickX - react.x * dodge) * dt;
    b.y += (rate * b.vy + b.kickY - react.y * dodge) * dt;
    b.kickX *= Math.exp(-7 * dt);
    b.kickY *= Math.exp(-7 * dt);
    b.wobble = reduced ? 0 : 0.045 * react.amount;
    for (const other of live) {
      if (other === b) continue;
      const dx = b.x - other.x,
        dy = b.y - other.y,
        d = Math.hypot(dx, dy) || 1;
      const push =
        (Math.max(0, 2.45 * radius - d) * Math.min(0.45, dt * 6)) / d;
      b.x += dx * push;
      b.y += dy * push;
    }
    const left = radius * 1.15,
      top = h * 0.19 + radius,
      bottom = h * 0.91 - radius;
    if (b.x < left || b.x > w - left)
      b.vx = Math.abs(b.vx) * (b.x < left ? 1 : -1);
    if (b.y < top || b.y > bottom) b.vy = Math.abs(b.vy) * (b.y < top ? 1 : -1);
    b.x = Math.max(left, Math.min(w - left, b.x));
    b.y = Math.max(top, Math.min(bottom, b.y));
  }
  resisted =
    !reduced && t - lockStart < 390 && closest > 1.05 ? pursuer : undefined;
  locked = target;
  if (live.length < (w < h ? 4 : 5) && ms >= nextSpawn) {
    const b = field.find((b) => !b.live);
    if (b) {
      let x = 0,
        y = 0,
        best = -1;
      const avoid = [...live, ...hands.filter((h) => t - h.seen < 180)];
      for (let k = 0; k < 30; k++) {
        const px = radius * 1.2 + Math.random() * (w - radius * 2.4),
          py = h * (0.31 + Math.random() * 0.47);
        const gap = Math.min(
          ...avoid.map((o) => Math.hypot(o.x - px, o.y - py)),
        );
        if (gap > best) {
          best = gap;
          x = px;
          y = py;
        }
      }
      const speed = Math.min(w, h) * (0.24 + Math.random() * 0.12);
      const dir = Math.random() * Math.PI * 2;
      const missing = [0, 1, 2].filter((p) => !live.some((o) => o.pose === p));
      Object.assign(b, {
        live: true,
        x,
        y,
        r: radius,
        dj: false,
        shades: false,
        lane: 0,
        born: t,
        pop: Infinity,
        pose: missing[0] ?? Math.floor(Math.random() * 3),
        color: pastels[Math.floor(Math.random() * 5)],
        kickX: 0,
        kickY: 0,
        wobble: 0,
        angle: 0,
        power: 1,
        miss: -Infinity,
        vx: speed * Math.cos(dir),
        vy: speed * Math.sin(dir),
      });
      responses.set(b, { amount: 0, x: 0, y: 0, scared: false });
      nextSpawn = ms + 130;
    }
  }
  const canvas = layer!;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const c = canvas.getContext("2d")!;
  c.clearRect(0, 0, w, h);
  c.font = "bold 15px monospace";
  const time = reduced ? 0 : ms;
  for (let i = 0; i < w / 18; i++) {
    const top = Math.floor(
      (time * (0.004 + (0.006 * (i % 7)) / 7) + i * i * 17) % (h / 18 + 18),
    );
    for (let j = 0; j < 18; j++) {
      c.fillStyle = j ? "#28fca0" : "#ceffea";
      c.globalAlpha = (1 - j / 18) ** 2 * (i % 3 ? 0.34 : 0.58);
      c.fillText(
        "01アクネト78+X"[Math.floor(i * 73 + j * 17 + time / 340) % 10],
        18 * i,
        18 * (top - j),
      );
    }
  }
  c.globalAlpha = 0.24;
  c.strokeStyle = "#36ffaf";
  c.beginPath();
  for (let i = -12; i <= 12; i++) {
    c.moveTo(w * 0.5, h * 0.82);
    c.lineTo(w * (0.5 + i * 0.105), h);
  }
  for (let i = 0; i < 10; i++) {
    const y = h * (0.82 + 0.18 * ((i + (time % 800) / 800) / 10) ** 2);
    c.moveTo(0, y);
    c.lineTo(w, y);
  }
  c.stroke();
}
export function shot(x: number, y: number, time: number, angle: number) {
  if (!reduced) shots.push({ x, y, time, angle });
}
export function tracers(c: CanvasRenderingContext2D, t: number) {
  while (shots.length && t - shots[0].time > 560) shots.shift();
  for (const s of shots) {
    const u = (t - s.time) / 560;
    if (u < 0) continue;
    c.save();
    c.translate(s.x, s.y);
    c.rotate(s.angle);
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = (1 - u) ** 2;
    const r = innerHeight * 0.11;
    const g = c.createLinearGradient(-3 * r, 0, 3 * r, 0);
    g.addColorStop(0, "transparent");
    g.addColorStop(0.5, "#eefffa");
    g.addColorStop(1, "transparent");
    c.fillStyle = g;
    c.shadowColor = "#00ffab";
    c.shadowBlur = 12;
    c.fillRect(-3 * r, -3, r * 6, 6);
    c.strokeStyle = "#7affc6";
    c.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.ellipse(
        (i - 2) * r * 0.58,
        0,
        r * (0.09 + u * 0.22),
        r * (0.18 + u * 1.3),
        0,
        0,
        Math.PI * 2,
      );
      c.stroke();
    }
    c.restore();
  }
}
