export const burstMs = 58;
export const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
export function impact(
  c: CanvasRenderingContext2D,
  ms: number,
  r: number,
  angle: number,
  color: string,
  chain: number,
  pose: number,
  power: number,
) {
  const big = chain % 5 === 0 || power >= 1.4,
    gold = big ? "#ffba25" : color;
  const u = Math.max(0, (ms - burstMs) / (big ? 410 : 295));
  if (u >= 1) return;
  c.save();
  c.rotate(angle);
  c.scale(r, r);
  c.globalAlpha = (1 - u) ** 1.5;
  const radius = 1 - (1 - u) ** 4;
  if (ms < 110) {
    c.fillStyle = "#fff9e8";
    c.globalAlpha = 0.64 * (1 - ms / 110);
    c.beginPath();
    c.ellipse(0, 0, 1.08 + radius * 0.45, 0.86, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha = (1 - u) ** 1.5;
  if (!reduced && ms >= burstMs) {
    const count = big ? 20 : 11;
    for (let i = 0; i < count; i++) {
      c.rotate((2 * Math.PI) / count);
      const d =
        0.6 + radius * (big ? 2.25 : 1.44) * (0.78 + 0.22 * Math.sin(i * 17));
      const l = (0.32 + 0.34 * (i % 3)) * (1 - u);
      c.fillStyle = i % 2 ? gold : "#fffdf2";
      c.beginPath();
      c.moveTo(d, 0);
      c.lineTo(d + l * 0.38, -0.078);
      c.lineTo(d + l, 0);
      c.lineTo(d + l * 0.38, 0.078);
      c.fill();
    }
  }
  c.fillStyle = "#fff";
  c.shadowBlur = 10;
  c.shadowColor = gold;
  if (pose === 2) {
    c.strokeStyle = "#fffbe7";
    c.lineWidth = 0.055;
    for (let i = 0; i < 7; i++) {
      c.rotate(0.898);
      c.beginPath();
      c.moveTo(radius, 0);
      c.lineTo(0.38 + radius, 0.1);
      c.lineTo(0.48 + radius, -0.05);
      c.lineTo(0.9 + radius * 1.45, 0.13);
      c.stroke();
    }
  } else if (pose === 0) {
    c.strokeStyle = "#ffffff";
    c.lineWidth = 0.085 * (1 - u);
    c.beginPath();
    c.ellipse(
      0,
      0,
      0.75 + radius * 1.67,
      0.35 + radius * 0.83,
      0,
      0,
      Math.PI * 2,
    );
    c.stroke();
  } else {
    const end = 1.35 + radius * 1.52;
    c.beginPath();
    c.moveTo(-1.65 + radius, 0.27);
    c.quadraticCurveTo(0.1, -0.34, end, -0.12);
    c.quadraticCurveTo(0.3, 0.04, -1.65 + radius, 0.27);
    c.fill();
  }
  c.restore();
}

// Stable bolt geometry per strike, with a fast outward attack and fading forks.
export function laser(
  c: CanvasRenderingContext2D,
  ms: number,
  r: number,
  angle: number,
) {
  const t = (ms - burstMs) / 380;
  if (t < 0 || t >= 1) return;
  c.save();
  c.globalCompositeOperation = "lighter";
  const reach = reduced ? 1.1 : 0.42 + 2.65 * (1 - (1 - t) ** 9);
  const alpha = (1 - t) ** 1.45;
  const count = reduced ? 6 : 13;
  for (let i = 0; i < count; i++) {
    const seed = i * 17.13 + angle;
    const dir = angle + (2 * Math.PI * i) / count + 0.12 * Math.sin(seed);
    const length = r * reach * (0.78 + 0.22 * Math.cos(seed * 3));
    const kink = length * (i % 2 ? 1 : -1) * (0.055 + 0.04 * Math.sin(seed));
    c.save();
    c.rotate(dir);
    const bolt = new Path2D();
    bolt.moveTo(0, 0);
    bolt.lineTo(0.36 * length, kink);
    bolt.lineTo(0.31 * length, -0.5 * kink);
    bolt.lineTo(0.69 * length, 0.6 * kink);
    bolt.lineTo(0.62 * length, -kink);
    bolt.lineTo(length, 0);
    if (i % 2 === 0) {
      bolt.moveTo(0.36 * length, kink);
      bolt.lineTo(0.51 * length, kink * 2.8);
      bolt.lineTo(0.53 * length, kink * 2);
      bolt.lineTo(0.76 * length, kink * 3.7);
    }
    c.lineJoin = "bevel";
    c.strokeStyle = ["#00ddff", "#ff2ca9", "#974aff"][i % 3];
    const width = r * (0.055 + 0.04 * (i % 2)) * (1 - 0.7 * t);
    c.globalAlpha = 0.23 * alpha;
    c.lineWidth = width * 2.4;
    c.stroke(bolt);
    c.globalAlpha = alpha;
    c.lineWidth = width;
    c.stroke(bolt);
    c.strokeStyle = "#ffffff";
    c.lineWidth = width * 0.42;
    c.stroke(bolt);
    c.restore();
  }
  const size = r * (reduced ? 0.45 : 1.05);
  const flare = c.createRadialGradient(0, 0, 0, 0, 0, size);
  flare.addColorStop(0, "white");
  flare.addColorStop(0.35, "#ffbcff");
  flare.addColorStop(1, "transparent");
  c.fillStyle = flare;
  c.globalAlpha = (1 - t) ** 4;
  c.fillRect(-size, -size, size * 2, size * 2);
  c.restore();
}
