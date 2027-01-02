import { buildup } from "./transitions";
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
const beat = 330;
let pulse: { x: number; y: number; r: number; start: number } | undefined;
let owner: Cursor | undefined;
// Limit inward travel only. Moving away always releases the hand immediately.
export function approach(
  h: Cursor,
  x: number,
  y: number,
  t: number,
  gap: number,
  alpha: number,
) {
  if (!matrix || reduced || owner !== h || !locked || isFinite(locked.pop))
    return alpha;
  const age = t - lockStart;
  const dx = x - h.x,
    dy = y - h.y;
  if (
    age >= 2 * beat ||
    dx * (locked.x - h.x) + dy * (locked.y - h.y) <= 0 ||
    Math.hypot(x - locked.x, y - locked.y) > 2.1 * locked.r
  )
    return alpha;
  const cap = (locked.r * 1.55 * Math.min(65, gap)) / 1000;
  const slow = Math.min(alpha, cap / (Math.hypot(dx, dy) || 1));
  return slow + (alpha - slow) * Math.max(0, (age - 510) / 150);
}
function drawPulse(c: CanvasRenderingContext2D, t: number) {
  if (!pulse) return;
  const { x, y, r, start } = pulse;
  const u = (t - start) / 460;
  c.save();
  if (u < 1 && !reduced) {
    c.globalCompositeOperation = "lighter";
    const radius = r * (0.7 + 6 * (1 - (1 - u) ** 2));
    const gradient = c.createRadialGradient(x, y, radius * 0.72, x, y, radius);
    gradient.addColorStop(0, "transparent");
    gradient.addColorStop(0.9, "#21ffb566");
    gradient.addColorStop(1, "#defff8");
    c.globalAlpha = 0.8 * (1 - u) ** 2;
    c.fillStyle = gradient;
    c.beginPath();
    c.arc(x, y, radius, 0, 2 * Math.PI);
    c.fill();
  }
  if (locked && owner && !isFinite(locked.pop) && t - lockStart < beat * 2) {
    const f = (t - lockStart) / beat;
    const part = f % 1;
    c.globalCompositeOperation = "source-over";
    const size = Math.max(22, r * 0.58);
    const side = owner.x < locked.x ? 1 : -1;
    const offset = locked.x + side * 1.38 * r;
    c.translate(
      Math.max(size, Math.min(innerWidth - size, offset)),
      locked.y - r * 0.82,
    );
    c.globalAlpha = reduced ? 1 : Math.min(1, (1 - part) * 5);
    const scale = reduced ? 1 : 1 + 0.48 * Math.exp(-part * 6);
    c.scale(scale, scale);
    c.fillStyle = "#021c19";
    c.strokeStyle = "#76ffce";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, size * 0.72, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(0, 0, size * 0.72, -Math.PI / 2, Math.PI * (1.5 - 2 * part));
    c.stroke();
    c.font = "900 " + size + "px monospace";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#dbfff2";
    c.fillText(f < 1 ? "1" : "2", 0, 1);
  }
  c.restore();
}

export function inFocus(t: number) {
  return !!locked && !isFinite(locked.pop) && t - lockStart < beat * 2;
}
export const recoil = new Map<Cursor, number[]>();
export function fire(hand: Cursor, time: number) {
  const events = recoil.get(hand) ?? [];
  events.push(time);
  recoil.set(hand, events);
}
const faces = ["wink", "tongue", "smug", "panic", "flinch", "stunned"] as const;
let locked: Bubble | undefined;
export const responses = new Map<
  Bubble,
  {
    amount: number;
    x: number;
    y: number;
    face: (typeof faces)[number];
    expression: number;
    holdUntil: number;
  }
>();
const shots: { x: number; y: number; time: number; angle: number }[] = [];
export function setMatrix(on: boolean) {
  matrix = on;
  document.body.classList.toggle("matrix", on);
  owner = undefined;
  pulse = undefined;
  responses.clear();
  recoil.clear();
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
  const dt =
    Math.min(0.06, Math.max(0, (ms - lastFrame) / 1000)) *
    (1 - 0.88 * buildup ** 3);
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
  const close = target && closest < (target === locked ? 2.05 : 1.82);
  if (!close) {
    locked = undefined;
    owner = undefined;
  } else if (
    target &&
    pursuer &&
    (target !== locked || owner !== pursuer) &&
    (!pulse || t - pulse.start > 700)
  ) {
    locked = target;
    owner = pursuer;
    lockStart = t;
    pulse = { x: pursuer.x, y: pursuer.y, r: radius, start: t };
    for (const other of live) {
      if (other === target) continue;
      const dx = other.x - pulse.x,
        dy = other.y - pulse.y,
        d = Math.hypot(dx, dy) || 1;
      const impulse =
        radius * Math.max(0, 1 - d / (radius * 7)) * (reduced ? 3 : 16);
      other.kickX += (dx / d) * impulse;
      other.kickY += (dy / d) * impulse;
    }
  }
  for (const b of live) {
    const focused = b === target && pursuer;

    const age = locked === b ? t - lockStart : Infinity;
    const pressure = focused ? Math.min(1, (3.05 - closest) / 1.5) : 0;
    const react = responses.get(b)!;
    react.amount +=
      (pressure - react.amount) * (1 - Math.exp(-dt * (focused ? 10 : 14)));
    // Hold the facial reaction independently of the physical dent.
    if (pressure > 0.38) react.holdUntil = t + 1100;
    const intensity = t < react.holdUntil ? 1 : 0;
    react.expression +=
      (intensity - react.expression) *
      (1 - Math.exp(-dt * (intensity ? 11 : 4)));
    if (focused) {
      const dir = Math.atan2(focused.y - b.y, focused.x - b.x);
      react.x = Math.cos(dir);
      react.y = Math.sin(dir);
      if (
        targetFor[focused.pose] !== b.pose &&
        closest < 1.2 &&
        t - b.miss > 680
      ) {
        b.miss = t;
        b.kickX = -react.x * radius * 4;
        b.kickY = -react.y * radius * 4;
      }
    }
    const rate = focused && age < beat * 2 ? 0.09 : 1;
    b.r = radius;
    const dodge =
      focused && age < 320 && !reduced ? pressure * radius * 0.76 : 0;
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
      const available = faces.filter(
        (face) => !live.some((other) => responses.get(other)?.face === face),
      );
      responses.set(b, {
        amount: 0,
        x: 0,
        y: 0,
        face: available[Math.floor(Math.random() * available.length)],
        expression: 0,
        holdUntil: 0,
      });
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
  drawPulse(c, t);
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
