import { field, hands, pastels, type Cursor, type XY } from "./flow";
import { reduced } from "./impact";
export const feverDemo = new URLSearchParams(location.search).has("fever");
let opened = -1,
  next = 0,
  wave = 0,
  last = -Infinity,
  chain = 0,
  boost = -Infinity;
let pending: { hand: Cursor; time: number; point: XY } | undefined;
let link: { a: XY; b: XY; time: number } | undefined;
const sparks: { x: number; y: number; time: number }[] = [];
export function resetFever() {
  opened = -1;
  wave = chain = 0;
  last = boost = -Infinity;
  pending = link = undefined;
  sparks.length = 0;
  document.body.classList.remove("fever");
}
export function multiplier(t: number) {
  return t < boost ? 4 : 2;
}
export function reward(t: number, h: Cursor, b: XY) {
  if (t - last > 1550) chain = 0;
  last = t;
  chain++;
  const point = { x: b.x, y: b.y };
  const duo = !!pending && pending.hand !== h && t - pending.time <= 370;
  if (duo && pending) {
    link = { a: pending.point, b: point, time: t };
    pending = undefined;
  } else pending = { hand: h, time: t, point };
  const milestone = chain % 5 === 0;
  if (milestone) boost = t + 3000;
  if (duo || milestone) sparks.push({ ...point, time: t });
  return { duo, milestone, chain };
}
export function fountains(t: number, remaining: number) {
  const w = innerWidth,
    h = innerHeight;
  if (opened < 0) {
    opened = next = t;
    document.body.classList.add("fever");
    for (const b of field) b.live = false;
    for (const hand of hands) hand.count = 0;
  }
  const interval = remaining < 5 ? 166 : 192;
  const life = interval * 10;
  for (const b of field)
    if (b.live && (isFinite(b.pop) ? t - b.pop > 580 : t - b.born > life))
      b.live = false;
  next = Math.max(next, t - 9 * interval);
  while (next <= t) {
    const slots = field.filter((b) => !b.live);
    if (slots.length < 2) break;
    // Three neighboring bubbles share a pose so one sweep can pop a whole fan.
    for (let side = 0; side < 2; side++) {
      const fan = Math.floor(wave / 3);
      const pose = (fan + (fan % 2 ? side : 0)) % 3;
      Object.assign(slots[side], {
        live: true,
        dj: false,
        shades: false,
        born: next,
        pop: Infinity,
        lane: 1 + side,
        pose,
        color: pastels[(wave * 3 + side + fan * 2) % 5],
        vx: (wave % 3) - 1,
        vy: life,
        kickX: 0,
        kickY: 0,
        wobble: 0,
        power: 1,
        angle: 0,
        miss: -Infinity,
      });
    }
    wave++;
    next += interval;
  }
  for (const b of field) {
    if (!b.live || isFinite(b.pop)) continue;
    const u = (t - b.born) / b.vy;
    const spread = 1 - Math.exp(-8 * u);
    const x =
      0.112 +
      spread * (0.14 + 0.148 * b.vx) +
      0.019 * Math.sin(8 * u + b.born * 0.004);
    b.x = w * (b.lane === 1 ? x : 1 - x);
    b.y = h * (1.045 - 1.24 * u + 0.26 * u * u);
    b.r =
      Math.min(h * 0.084, w * 0.068) *
      (0.88 + 0.12 * spread) *
      Math.max(0.01, Math.min(1, (1 - u) * 5));
    b.wobble = reduced ? 0 : 0.16 * Math.exp(-u * 9);
  }
}
export function celebrate(c: CanvasRenderingContext2D, t: number) {
  if (reduced) return;
  const w = innerWidth,
    h = innerHeight;
  c.save();
  c.globalCompositeOperation = "lighter";
  for (const side of [0, 1]) {
    const x = w * (side ? 0.888 : 0.112);
    const glow = c.createRadialGradient(x, h, 0, x, h, h * 0.27);
    glow.addColorStop(0, "#fff6cd");
    glow.addColorStop(1, "transparent");
    c.fillStyle = glow;
    c.fillRect(x - h * 0.27, h * 0.73, h * 0.54, h * 0.27);
    for (let i = 0; i < 38; i++) {
      const u = ((t - opened + i * 137) % 930) / 930;
      c.globalAlpha = (1 - u) ** 2;
      c.strokeStyle = "#fff";
      c.lineWidth = 1.8;
      c.beginPath();
      c.arc(
        x + (side ? -1 : 1) * w * u * (0.14 + 0.26 * Math.sin(i * 4)),
        h * (1 - u * 0.65),
        h * (0.004 + (0.013 * (i % 5)) / 5),
        0,
        Math.PI * 2,
      );
      c.stroke();
    }
  }
  if (link && t - link.time < 460) {
    const { a, b } = link,
      u = (t - link.time) / 460;
    c.globalAlpha = 1 - u;
    c.lineWidth = 7 * (1 - u);
    c.shadowBlur = 16;
    c.shadowColor = "#ffac22";
    c.strokeStyle = "white";
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.quadraticCurveTo(
      (a.x + b.x) / 2,
      (a.y + b.y) / 2 - h * 0.25 * u,
      b.x,
      b.y,
    );
    c.stroke();
    c.shadowBlur = 0;
  }
  c.globalCompositeOperation = "source-over";
  while (sparks.length && t - sparks[0].time > 830) sparks.shift();
  for (const s of sparks) {
    const u = (t - s.time) / 830;
    c.globalAlpha = 1 - u;
    for (let i = 0; i < 32; i++) {
      const a = i * 2.4,
        d = h * (0.14 + 0.06 * (i % 5)) * (1 - (1 - u) ** 3);
      c.save();
      c.translate(
        s.x + Math.sin(a) * d,
        s.y + Math.cos(a) * d + h * u * u * 0.32,
      );
      c.rotate(a + u * 8);
      c.fillStyle = ["#ff5083", "#ffb137", "#27caba", "#9054fc"][i % 4];
      c.fillRect(-3, -7, 6, 14);
      c.restore();
    }
  }
  c.restore();
}
