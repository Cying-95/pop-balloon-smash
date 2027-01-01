import { field, pastels } from "./flow";
import { reduced } from "./impact";
export const matrixDemo = new URLSearchParams(location.search).has("matrix");
export let matrix = false;
let columns = 4;
let layer: HTMLCanvasElement | undefined,
  wave = -1,
  lastHit = -Infinity;
const shots: { x: number; y: number; time: number; angle: number }[] = [];
export function setMatrix(on: boolean) {
  matrix = on;
  document.body.classList.toggle("matrix", on);
  wave = -1;
  shots.length = 0;
  lastHit = -Infinity;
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
  if (wave < 0) columns = w >= h ? 4 : 3;
  const index = Math.floor(ms / 2000);
  if (index !== wave && index < 9) {
    wave = index;
    const seed = Math.floor(Math.random() * 3);
    const count = columns;
    for (let i = 0; i < count; i++) {
      const b = field.find((b) => !b.live);
      if (!b) break;
      Object.assign(b, {
        live: true,
        dj: false,
        shades: false,
        lane: i + 1,
        born: t,
        pop: Infinity,
        pose: (seed + i) % 3,
        color: pastels[(i + wave * 2) % 5],
        kickX: 0,
        kickY: 0,
        wobble: 0,
        angle: 0,
        power: 1,
        miss: -Infinity,
        vx: 0,
        vy: -h * 0.13,
      });
    }
  }
  const count = columns;
  for (const b of field) {
    if (!b.live) continue;
    if (isFinite(b.pop)) {
      if (t - b.pop > 610) b.live = false;
      continue;
    }
    const u = (t - b.born) / 1000;
    const slow = reduced ? 1 : Math.min(1, Math.max(0, (t - lastHit) / 360));
    b.r =
      Math.min(h * 0.101, (w * 0.38) / count) *
      Math.min(1, Math.max(0, (3.65 - u) * 3));
    b.x = w * ((b.lane - 0.5) / count + 0.028 * Math.sin(u * 2 + b.lane));
    b.y =
      h *
      (0.765 -
        0.135 * u +
        0.045 * Math.sin(b.lane * 4) +
        0.32 * Math.exp(-u * 8));
    b.wobble = reduced ? 0 : 0.16 * (1 - slow);
    if (u >= 3.65) b.live = false;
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
  lastHit = time;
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
