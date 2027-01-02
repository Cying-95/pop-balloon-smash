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

// The white core follows the strike. Two delayed spectral copies peel away.
export function laser(
  c: CanvasRenderingContext2D,
  ms: number,
  r: number,
  angle: number,
) {
  const t = (ms - burstMs) / 410;
  if (t < 0 || t >= 1) return;
  c.save();
  c.globalCompositeOperation = "lighter";
  c.rotate(angle);
  const sweep = reduced ? 0 : 1 - (1 - t) ** 4;
  for (const side of [-1, 1, 0]) {
    const color = side < 0 ? "#10efff" : side ? "#ff20c5" : "#fff9ff";
    const length = r * (1.2 + sweep * (side ? 2.3 : 3.1));
    c.save();
    c.translate(0, side * r * (0.08 + 0.8 * sweep));
    c.rotate(side * sweep * 0.15);
    const beam = c.createLinearGradient(-length, 0, length, 0);
    beam.addColorStop(0, "transparent");
    beam.addColorStop(0.38, color);
    beam.addColorStop(0.62, color);
    beam.addColorStop(1, "transparent");
    c.fillStyle = beam;
    for (const width of [0.46, 0.16, 0.044]) {
      const h = r * width * (1 - t);
      c.globalAlpha =
        (1 - t) ** (side ? 1.6 : 3) *
        (width > 0.2 ? 0.16 : width > 0.1 ? 0.43 : 1);
      c.beginPath();
      c.ellipse(0, 0, length, h, 0, 0, 2 * Math.PI);
      c.fill();
    }
    c.restore();
  }
  c.restore();
}
