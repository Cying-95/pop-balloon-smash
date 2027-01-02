import { cocoa, field, hands, pastels, type Cursor, type XY } from "./flow";
import { reduced } from "./impact";
export const feverDemo = new URLSearchParams(location.search).has("fever");
let dirtyBudget = Math.random();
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
  prank = undefined;
  milestoneAt = -Infinity;
  dirtyBudget = Math.random();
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
  if (milestone) {
    boost = t + 3000;
    milestoneAt = t;
  }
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
    // Each wave has two balloons. Carry fractional slots forward to prevent clumps.
    dirtyBudget += 2 * (remaining <= 5 ? 0.12 : 0.1);
    const dirtySide = dirtyBudget >= 1 ? Math.floor(Math.random() * 2) : -1;
    if (dirtySide >= 0) dirtyBudget -= 1;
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
        color:
          side === dirtySide ? cocoa : pastels[(wave * 3 + side + fan * 2) % 5],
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
      spread * (0.108 + 0.128 * b.vx) +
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

let prank: { x: number; y: number; time: number } | undefined;
let milestoneAt = -Infinity;
export function prankHit(b: XY, t: number) {
  prank = { x: b.x, y: b.y, time: t };
}
export function comboDisplay(c: CanvasRenderingContext2D, t: number) {
  const u = (t - opened) / 1200;
  if (u >= 0 && u < 1) {
    c.save();
    c.translate(innerWidth / 2, innerHeight / 2);
    const scale = reduced ? 1 : 1 - 0.74 * Math.exp(-u * 10) * Math.cos(21 * u);
    c.scale(scale, scale);
    c.rotate(-0.09);
    c.globalAlpha = Math.min(1, (1 - u) * 5);
    const size = Math.min(innerWidth * 0.15, innerHeight * 0.21);
    c.font = "italic 1000 " + size + "px system-ui";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    c.lineWidth = size * 0.14;
    c.strokeStyle = "#9c144c";
    c.strokeText("FEVER!!!", 0, size * 0.052);
    c.lineWidth = size * 0.095;
    c.strokeStyle = "#fffbe7";
    c.strokeText("FEVER!!!", 0, 0);
    const fill = c.createLinearGradient(0, -size * 0.4, 0, size * 0.36);
    fill.addColorStop(0, "#ffdf32");
    fill.addColorStop(0.54, "#ff7214");
    fill.addColorStop(1, "#f00062");
    c.fillStyle = fill;
    c.fillText("FEVER!!!", 0, 0);
    c.restore();
    return;
  }

  const age = t - last;
  const count = age < 1550 ? chain : 0;
  const size = Math.min(innerHeight * 0.107, innerWidth * 0.077);
  const cx = innerWidth * 0.5,
    cy = innerHeight * 0.5;
  const pulse = reduced
    ? 0
    : Math.exp(-age / 112) * Math.sin(Math.min(age, 310) * 0.032);
  const major = t - milestoneAt;
  const scale =
    1 +
    pulse * 0.25 +
    (!reduced && major < 380 ? 0.19 * Math.sin((major / 380) * Math.PI) : 0);
  c.save();
  c.translate(cx, cy);
  c.scale(size * scale, size * scale);
  c.textAlign = "center";
  c.lineJoin = "round";
  c.textBaseline = "alphabetic";
  if (!reduced && major < 530) {
    const u = major / 530;
    c.save();
    c.globalAlpha = 1 - u;
    c.fillStyle = "#ffac25";
    for (let i = 0; i < 20; i++) {
      c.rotate(Math.PI / 10);
      c.fillRect(-0.022, 1 + u * 0.63, 0.044, 0.36 * (1 - u));
    }
    c.restore();
  }
  function label(
    s: string,
    y: number,
    px: number,
    fill: string | CanvasGradient,
  ) {
    c.save();
    c.scale(0.01, 0.01);
    c.font = "italic 1000 " + px + "px system-ui,sans-serif";
    c.strokeStyle = "#801842";
    c.lineWidth = 12;
    c.strokeText(s, 0, y + 5);
    c.strokeStyle = "#fffaf2";
    c.lineWidth = 8;
    c.strokeText(s, 0, y);
    c.fillStyle = fill;
    c.fillText(s, 0, y);
    c.restore();
  }
  const g = c.createLinearGradient(0, -22, 0, 56);
  g.addColorStop(0, t < boost ? "#ffae00" : "#ff6844");
  g.addColorStop(1, "#e41262");
  label("×" + count, 52, 96, g);
  label(link && t - link.time < 500 ? "双手连击" : "连击", 103, 32, "#8a2145");
  if (prank) {
    const elapsed = t - prank.time;
    if (elapsed >= 0 && elapsed < 2200) {
      const f = reduced ? 1 : Math.min(1, elapsed / 340);
      const fall = reduced ? 0 : Math.max(0, (elapsed - 1900) / 300);
      const x = ((prank.x - cx) / (size * scale)) * (1 - f) + 0.27 * f;
      const y =
        ((prank.y - cy) / (size * scale)) * (1 - f) -
        0.21 * f -
        3 * f * (1 - f) +
        fall * fall * 2;
      c.save();
      c.translate(x, y);
      c.rotate(
        reduced ? 0 : (1 - f) * 5 + Math.sin(elapsed * 0.014) * 0.12 + fall * 2,
      );
      c.globalAlpha = Math.min(1, (2200 - elapsed) / 240);
      const squash = reduced
        ? 0
        : Math.exp(-Math.abs(elapsed - 340) / 70) * 0.34;
      c.scale(1 + squash, 1 - squash);
      function oval(x: number, y: number, w: number, h: number, color: string) {
        c.fillStyle = color;
        c.beginPath();
        c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
        c.fill();
      }
      for (const side of [-1, 1])
        oval(0.17 * side, -0.04, 0.117, 0.066, "#55243a");
      c.fillStyle = "#884125";
      c.beginPath();
      c.moveTo(-0.19, -0.51);
      c.quadraticCurveTo(0.07, -0.62, -0.08, -0.95);
      c.quadraticCurveTo(0.38, -0.72, 0.18, -0.48);
      c.fill();
      for (let i = 0; i < 3; i++) {
        const y = -0.58 + i * 0.166,
          w = 0.27 + i * 0.09;
        oval(0, y, w, 0.169, "#663124");
        oval(0, y - 0.043, w * 0.96, 0.134, i === 0 ? "#c37841" : "#ac592d");
      }
      for (const side of [-1, 1]) {
        oval(0.16 * side, -0.465, 0.095, 0.119, "white");
        oval(0.16 * side + 0.018, -0.46, 0.051, 0.073, "#351d29");
      }
      c.fillStyle = "#fff";
      c.beginPath();
      c.arc(0, -0.31, 0.119, 0, Math.PI);
      c.fill();
      c.restore();
    }
  }
  c.restore();
}

// Keep the count above the combo and its mascot.
export function countdown(c: CanvasRenderingContext2D, remaining: number) {
  if (remaining <= 0 || remaining > 5) return;
  const digit = Math.ceil(remaining),
    u = digit - remaining;
  const size = Math.min(innerWidth * 0.21, innerHeight * 0.205);
  const bounce = reduced ? 0 : Math.exp(-6 * u) * Math.cos(18 * u);
  c.save();
  c.translate(innerWidth / 2, innerHeight * 0.24 - size * bounce * 0.04);
  c.scale(size * (1 + 0.26 * bounce), size * (1 + 0.38 * bounce));
  if (!reduced) {
    c.strokeStyle = "#fff8be";
    c.lineWidth = 0.048;
    c.globalAlpha = (1 - u) ** 3;
    c.beginPath();
    c.arc(0, 0, 0.57 + u * 0.78, 0, 2 * Math.PI);
    c.stroke();
    c.globalAlpha = 1;
  }
  c.scale(0.01, 0.01);
  c.font = "italic 1000 100px system-ui";
  c.textAlign = "center";
  c.lineJoin = "round";
  const s = String(digit);
  c.strokeStyle = "#891743";
  c.lineWidth = 15;
  c.strokeText(s, 0, 38);
  c.strokeStyle = "#fff";
  c.lineWidth = 10;
  c.strokeText(s, 0, 33);
  const g = c.createLinearGradient(0, -40, 0, 34);
  g.addColorStop(0, "#ffce26");
  g.addColorStop(1, digit <= 2 ? "#e70447" : "#ff5220");
  c.fillStyle = g;
  c.fillText(s, 0, 33);
  c.restore();
}
