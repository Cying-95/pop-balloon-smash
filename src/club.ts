import { field, cocoa, pastels } from "./flow";
import { reduced } from "./impact";
export const demo = new URLSearchParams(location.search).has("disco");
export const duration = demo ? 18 : 60;
let began = -1,
  nextDJ = 15000,
  source: AudioBufferSourceNode | undefined,
  gain: GainNode | undefined,
  buffer: AudioBuffer | undefined;
export let phase = -1;
let previous = -1,
  pairPose = -1;
const music = fetch("./club.mp3?v=2")
  .then((r) => r.arrayBuffer())
  .catch(() => null);
export async function prepare(a: AudioContext) {
  gain ??= a.createGain();
  gain.connect(a.destination);
  const bytes = await music;
  if (bytes && !buffer)
    buffer = await a.decodeAudioData(bytes.slice(0)).catch(() => undefined);
}
export function volume(on: boolean) {
  if (gain) gain.gain.value = on ? 0.73 : 0;
}
function stop() {
  source?.stop();
  source = undefined;
  phase = -1;
  document.body.classList.remove("club");
}
export function resetClub() {
  stop();
  began = -1;
  nextDJ = 15000;
}
export function enter(t: number) {
  if (began >= 0) return;
  began = t;
  phase = 0;
  previous = pairPose = -1;
  document.body.classList.add("club");
  if (gain && buffer) {
    source = gain.context.createBufferSource();
    source.buffer = buffer;
    source.connect(gain);
    source.start();
  }
}
export function frenzy(t: number, start: number) {
  return (
    !demo && start > 0 && (began >= 0 ? t - began >= 18000 : t - start >= 42000)
  );
}
export function schedule(t: number, start: number) {
  const age = t - start;
  if (began >= 0) {
    const ms = t - began;
    if (ms >= 18000) {
      if (phase >= 0) stop();
      return false;
    }
    phase = ms / 500;
    // 120 BPM. Leave the last two seconds for finishing the final target.
    const current = Math.min(16, Math.floor(phase / 2));
    if (previous < 0)
      for (const b of field) if (!isFinite(b.pop)) b.live = false;
    for (let cue = Math.max(previous + 1, current - 3); cue <= current; cue++) {
      previous = cue;
      const lane = 1 + (cue % 2);
      // Each left-right sweep uses one pose. Change only on the next left cue.
      if (lane === 1 || pairPose < 0)
        pairPose =
          pairPose < 0
            ? Math.floor(Math.random() * 3)
            : (pairPose + 1 + Math.floor(Math.random() * 2)) % 3;
      const b = field.find((b) => !b.live);
      if (!b) continue;
      Object.assign(b, {
        live: true,
        dj: false,
        lane,
        born: began + cue * 1000,
        pop: Infinity,
        pose: pairPose,
        color: pastels[Math.floor(Math.random() * 5)],
        kickX: 0,
        kickY: 0,
        wobble: 0,
        vx: 0,
        vy: -innerHeight * 0.248,
        power: 1,
        angle: 0,
        miss: -Infinity,
      });
    }
    for (const b of field) {
      if (!b.live) continue;
      if (isFinite(b.pop)) {
        if (t - b.pop > 610) b.live = false;
        continue;
      }
      const u = (t - b.born) / 500;
      b.r = Math.min(innerHeight * 0.107, innerWidth * 0.139);
      b.x = innerWidth * (b.lane === 1 ? 0.355 : 0.645);
      b.y = innerHeight * (0.833 - u * 0.124);
      b.wobble = reduced ? 0 : 0.074 * Math.exp(-5 * (phase % 1));
      if (b.y < -b.r * 1.5) b.live = false;
    }
    return true;
  }
  if (!start) return false;
  if (age >= 37000) {
    for (const b of field) b.dj = false;
  } else if (
    age >= nextDJ &&
    !field.some((b) => b.live && b.dj && !isFinite(b.pop))
  ) {
    const b = field.find(
      (b) =>
        b.live &&
        !isFinite(b.pop) &&
        b.color !== cocoa &&
        b.y > innerHeight * 0.63 &&
        b.y < innerHeight * 0.93,
    );
    if (b) {
      b.dj = true;
      b.r *= 1.22;
      b.vy = -innerHeight * 0.105;
      nextDJ = age + 10500;
    }
  }
  return false;
}
export function lights(c: CanvasRenderingContext2D) {
  if (phase < 0) return;
  const w = innerWidth,
    h = innerHeight,
    p = reduced ? 0 : phase;
  c.save();
  c.globalCompositeOperation = "lighter";
  for (const side of [1, -1]) {
    c.save();
    c.translate(side === 1 ? 0 : w, 0);
    c.scale(side, 1);
    for (let row = 0; row < 4; row++) {
      c.save();
      c.translate(0, h * (0.08 + 0.112 * row));
      c.rotate(0.47 - row * 0.09);
      const hue = [26, 319, 266, 185][row] + 40 * Math.sin(p * 0.7);
      c.shadowBlur = 5;
      c.shadowColor = c.fillStyle = "hsl(" + hue + " 96% 60%)";
      for (let i = 0; i < 10; i++) {
        c.globalAlpha =
          0.36 +
          0.5 * Math.max(0, Math.cos(i * 0.37 - p * 3 + row)) +
          0.13 * (1 - (p % 1));
        if (!reduced && (Math.floor(p / 2) % 2 === 0) !== (side === 1))
          c.globalAlpha *= 0.32;
        c.fillRect(i * w * 0.016, 0, w * 0.014, h * 0.028);
      }
      c.restore();
    }
    c.restore();
  }
  c.globalAlpha = 0.13 * (1 - (p % 1));
  c.fillStyle = "#ff70cd";
  c.fillRect(0, h * 0.825, w, h * 0.175);
  c.restore();
}
