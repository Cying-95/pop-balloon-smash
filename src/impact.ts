export const burstMs = 34;
export const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
export function impact(
  c: CanvasRenderingContext2D,
  ms: number,
  r: number,
  angle: number,
  color: string,
  chain: number,
) {
  const big = chain % 5 === 0,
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
  const end = 1.35 + radius * 1.52;
  c.beginPath();
  c.moveTo(-1.65 + radius, 0.27);
  c.quadraticCurveTo(0.1, -0.34, end, -0.12);
  c.quadraticCurveTo(0.3, 0.04, -1.65 + radius, 0.27);
  c.fill();
  c.restore();
}
