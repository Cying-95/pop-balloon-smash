import { field, hands, pastels, type Bubble } from "./flow";
import { reduced } from "./impact";
type Theme = "matrix" | "disco" | "normal";
const clamp = (n: number) => Math.max(0, Math.min(1, n));
let portal:
  | {
      target: Bubble;
      neighbors: { b: Bubble; x: number; y: number }[];
      x: number;
      y: number;
      r: number;
      theme: Theme;
      since: number;
    }
  | undefined;
let flashAt = -Infinity,
  theme: Theme = "normal",
  final = false;
export let buildup = 0;
export let desaturate = 0;
let backdrop: HTMLDivElement | undefined;
export function bridgeStage() {
  const layer = document.createElement("div");
  Object.assign(layer.style, {
    position: "absolute",
    inset: "0",
    pointerEvents: "none",
    background: getComputedStyle(document.body).background,
  });
  document.querySelector("#stage")!.before(layer);
  backdrop = layer;
  const fade = layer.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 460,
    easing: "ease-out",
  });
  fade.onfinish = () => layer.remove();
}
export function resetTransitions() {
  desaturate = 0;
  backdrop?.remove();
  backdrop = undefined;
  portal = undefined;
  flashAt = -Infinity;
  buildup = 0;
  document.body.classList.remove("tracking");
}
export function openPortal(b: Bubble, t: number) {
  portal = {
    target: b,
    neighbors: field
      .filter((f) => f.live && f !== b)
      .map((b) => ({ b, x: b.x, y: b.y })),
    x: b.x,
    y: b.y,
    r: b.r,
    theme: b.shades ? "matrix" : "disco",
    since: t,
  };
}
export function reveal(el: HTMLElement, elapsed: number) {
  const p = portal;
  if (!p || elapsed >= 0) {
    desaturate = 0;
    el.style.clipPath = "";
    if (!document.body.classList.contains("tracking")) {
      for (const b of field) b.live = false;
      document.body.classList.add("tracking");
    }
    return;
  }
  const u = clamp(1 + elapsed / 460);
  if (reduced) {
    el.style.opacity = String(u);
    return;
  }
  const b = p.target;
  desaturate = p.theme === "matrix" ? Math.min(1, u * 2.2) : 0;
  b.pop = Infinity;
  b.r = p.r * (1 + u * u * 3);
  b.wobble = 0.2;
  b.x = p.x + (innerWidth / 2 - p.x) * u * u;
  b.y = p.y + (innerHeight / 2 - p.y) * u * u;
  for (const { b: f, x, y } of p.neighbors) {
    const dist = Math.hypot(x - p.x, y - p.y) || 1;
    const push = p.theme === "matrix" ? 0 : (innerHeight * 0.4 * u * u) / dist;
    f.x = x + (x - p.x) * push;
    f.y = y + (y - p.y) * push;
  }
  const radius =
    clamp((u - 0.26) / 0.74) ** 2 * Math.hypot(innerWidth, innerHeight);
  const lens = p.theme === "matrix" ? p.r * 0.29 * (1 - u) : 0;
  el.style.clipPath = `circle(${radius}px at ${b.x - lens}px ${b.y}px)`;
  if (p.theme === "disco")
    el.style.transform = `rotate(${-22 * (1 - u) ** 2}deg)`;
}
export function release(mode: Theme, t: number, isFinal = false) {
  theme = mode;
  flashAt = t;
  final = isFinal;
  portal = undefined;
  buildup = 0;
  document.body.classList.remove("tracking");
}
export function charge(mode: Theme, left: number) {
  theme = mode;
  buildup = reduced ? 0 : clamp(1 - left / 2000);
}
function fractures(c: CanvasRenderingContext2D, size: number) {
  c.lineWidth = 1.6;
  c.strokeStyle = "#aeffdc";
  c.beginPath();
  for (let i = 0; i < 16; i++) {
    c.rotate(0.393);
    c.moveTo(0, 0);
    for (let j = 1; j <= 7; j++) {
      const x = (size * j) / 7,
        y = Math.sin(i * 31 + j * 79) * size * 0.04;
      c.lineTo(x, y);
      if (j === 3 || j === 5) {
        c.lineTo(x * 1.28, y + x * 0.24);
        c.moveTo(x, y);
      }
    }
  }
  c.stroke();
}
export function transitionFX(
  c: CanvasRenderingContext2D,
  t: number,
  waiting = false,
) {
  if (reduced) return;
  const w = innerWidth,
    h = innerHeight,
    d = Math.hypot(w, h),
    p = portal;
  c.save();
  c.globalCompositeOperation = "lighter";
  if (waiting) {
    const green =
      p?.theme === "matrix" ||
      document.querySelector(".matrixCue:not([hidden])");
    if (p && t - p.since < 460) {
      const u = clamp((t - p.since) / 460);
      c.save();
      c.translate(p.target.x, p.target.y);
      if (green) {
        c.font = "bold 20px monospace";
        c.fillStyle = "#67ffab";
        for (let i = 0; i < 70; i++) {
          const a = i * 2.4,
            dist = u * h * (0.16 + (i % 12) * 0.065);
          c.fillText(i % 2 ? "0" : "1", Math.cos(a) * dist, Math.sin(a) * dist);
        }
      }
      c.rotate(u * 5);
      c.strokeStyle = green ? "#38ff97" : "#ff48ac";
      c.lineWidth = 6;
      for (let k = 0; k < 3; k++) {
        c.beginPath();
        c.arc(0, 0, p.r * (1 + u * 4 + k * 0.28), 0, 5.5);
        c.stroke();
      }
      c.restore();
    }
    for (const hand of hands) {
      if (t - hand.seen > 170) continue;
      hand.trail = hand.trail.filter((v) => t - v.t < 250);
      hand.trail.forEach((v, i) => {
        const f = 1 - (t - v.t) / 250;
        c.globalAlpha = f;
        c.fillStyle = green ? "#55ff94" : `hsl(${i * 29 + t * 0.25} 100% 65%)`;
        if (green) {
          c.font = "bold 19px monospace";
          c.fillText(i % 2 ? "01" : "10", v.x, v.y + 60 * (1 - f));
        } else {
          const a = 6 + 22 * Math.abs(Math.sin(i * 0.8 + t * 0.015));
          c.fillRect(v.x - 2, v.y - a, 5, 2 * a);
        }
      });
    }
  }
  const age = t - flashAt;
  if (buildup > 0 || age < 600) {
    const u = clamp(age / 600),
      power = buildup || 1 - u;
    c.save();
    c.translate(
      w / 2,
      theme === "disco" && (buildup || final) ? h * 0.09 : h * 0.5,
    );
    c.globalAlpha = power;
    if (theme === "matrix") {
      fractures(c, d * (buildup ? 0.45 * buildup : 0.35 + u));
    } else if (theme === "disco") {
      for (let i = 0; i < 22; i++) {
        c.rotate(Math.PI / 11);
        c.fillStyle = `hsla(${i * 41 + t * 0.3},100%,65%,.25)`;
        c.fillRect(0, -3, d, 6);
      }
    }
    const r = h * (0.12 + power * 0.3);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, theme === "matrix" ? "#66ffc9" : "#ffb462");
    g.addColorStop(1, "transparent");
    c.fillStyle = g;
    c.globalAlpha = power * (buildup ? 0.42 : 0.85);
    c.fillRect(-r, -r, r * 2, r * 2);
    c.restore();
    if (age < 600 && final) {
      c.globalCompositeOperation = "source-over";
      c.globalAlpha = 1 - u;
      for (let i = 0; i < 56; i++) {
        const a = i * 2.4,
          dist =
            d * (0.08 + 0.54 * (1 - (1 - u) ** 3)) * (0.45 + (i % 8) * 0.08);
        c.fillStyle = pastels[i % 5];
        c.beginPath();
        c.arc(
          w * 0.5 + dist * Math.cos(a),
          h * (theme === "disco" ? 0.09 : 0.5) + dist * Math.sin(a),
          h * (1 - u) * (0.018 + (i % 5) * 0.011),
          0,
          7,
        );
        c.fill();
      }
    }
  }
  c.restore();
}
