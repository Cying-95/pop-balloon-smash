import { field, cocoa, pastels } from "./flow";
import { reduced } from "./impact";
export const demo = new URLSearchParams(location.search).has("disco");
export const duration = demo ? 18 : 60;
let began = -1,
  nextDJ = 15000,
  source: AudioBufferSourceNode | undefined,
  gain: GainNode | undefined,
  buffer: AudioBuffer | undefined;
let meter: AnalyserNode | undefined;
const spectrum = new Uint8Array(512);
const echoes = [-Infinity, -Infinity];
export let bounce = 0;
let bass = 0,
  treble = 0;
export function accent(lane: number) {
  if (phase >= 0 && !reduced && (lane === 1 || lane === 2))
    echoes[lane - 1] = phase;
}
function rhythm() {
  if (reduced) return;
  // Read music before mute, isolated from hit sounds.
  if (meter) {
    meter.getByteFrequencyData(spectrum);
    const bin = meter.context.sampleRate / meter.fftSize;
    const level = (lo: number, hi: number) => {
      let peak = 0;
      for (
        let i = Math.max(1, Math.ceil(lo / bin));
        i <= Math.min(spectrum.length - 1, hi / bin);
        i++
      )
        peak = Math.max(peak, spectrum[i]);
      return (peak / 255) ** 3;
    };
    bass = level(30, 145);
    treble = level(3200, 10000);
  }
  const f = phase % 1;
  bounce = Math.exp(-5 * f) * Math.cos(8 * f) * (0.7 + 0.55 * bass);
}
export let phase = -1;
let previous = -1,
  pairPose = -1;
const music = fetch("./club.mp3?v=2")
  .then((r) => r.arrayBuffer())
  .catch(() => null);
export async function prepare(a: AudioContext) {
  gain ??= a.createGain();
  if (!meter) {
    meter = a.createAnalyser();
    meter.fftSize = 1024;
    meter.smoothingTimeConstant = 0.28;
    meter.minDecibels = -75;
    meter.maxDecibels = -6;
    meter.connect(gain);
    gain.connect(a.destination);
  }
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
  echoes.fill(-Infinity);
  bass = treble = bounce = 0;
  began = t;
  phase = 0;
  previous = pairPose = -1;
  document.body.classList.add("club");
  if (gain && buffer) {
    source = gain.context.createBufferSource();
    source.buffer = buffer;
    source.connect(meter ?? gain);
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
    rhythm();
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
  const kick = reduced ? 0 : Math.max(0, bounce);
  c.save();
  c.globalCompositeOperation = "lighter";
  for (const lane of [0, 1]) {
    const lead = reduced || Math.floor(p / 2) % 2 === lane;
    const age = p - echoes[lane];
    const reply = p - echoes[1 - lane] - 0.4;
    c.save();
    c.translate(lane ? w : 0, 0);
    c.scale(lane ? -1 : 1, 1);
    for (let row = 0; row < 4; row++) {
      c.save();
      const f = (p % 1) - row * 0.055;
      const pulse = reduced ? 0 : Math.exp(-4 * (f < 0 ? f + 1 : f));
      const drive = Math.min(
        1,
        pulse * 0.82 + (row < 2 ? bass : treble) * 0.72,
      );
      const length = (lead ? 7 : 4) + drive * (lead ? 7 : 6);
      const hue =
        [26, 319, 266, 185][row] + 34 * Math.sin(p * 0.78) + row * treble * 36;
      c.translate(0, h * (0.092 + 0.106 * row));
      c.rotate(
        (0.45 - row * 0.085 + kick * 0.055) * Math.min(1, (h * 1.8) / w),
      );
      const step = w * 0.014,
        height = h * (0.018 + 0.014 * drive);
      c.fillStyle = "hsl(" + hue + " 98% 58%)";
      // One soft halo per strip, followed by crisp LED segments.
      c.shadowColor = c.fillStyle;
      c.shadowBlur = 16;
      c.globalAlpha = 0.32;
      c.fillRect(0, -height * 0.48, length * step, height);
      c.shadowBlur = 0;
      for (let i = 0; i < 15; i++) {
        const lit = Math.min(1, Math.max(0, length - i));
        c.globalAlpha = 0.08 + lit * (lead ? 0.78 : 0.48);
        c.fillRect(i * step, -height / 2, step * 0.87, height);
        const wave = (time: number) =>
          time < 0
            ? 0
            : Math.max(0, 1 - Math.abs(time * 23 - row * 1.7 - (14 - i)) / 4);
        const shine = Math.max(
          wave(age),
          wave(reply) * 0.68,
          lit * drive * 0.48,
        );
        if (shine > 0) {
          c.save();
          c.fillStyle = "#fff5ea";
          c.globalAlpha = shine;
          c.fillRect(i * step, -height * 0.37, step * 0.87, height * 0.74);
          c.restore();
        }
      }
      c.restore();
    }
    // A hit sends a curved ripple across the dance floor.
    if (age < 1.4) {
      const u = age / 1.4;
      c.strokeStyle = "#ffbfea";
      c.lineWidth = 4 * (1 - u);
      c.globalAlpha = (1 - u) ** 2 * 0.84;
      c.beginPath();
      c.ellipse(
        w * 0.355,
        h * 0.91,
        w * (0.025 + 0.36 * u),
        h * (0.015 + 0.096 * u),
        0,
        0,
        Math.PI * 2,
      );
      c.stroke();
    }
    c.restore();
  }
  c.globalAlpha = 0.105 * kick;
  c.fillStyle = "#ff70cd";
  c.fillRect(0, h * 0.825, w, h * 0.175);
  if (!reduced) {
    // Moving mirror facets catch the upbeat.
    for (let i = 0; i < 7; i++) {
      const a = p * 0.43 + i * 2.4;
      const x = w * (0.5 + 0.093 * Math.sin(a)),
        y = h * (0.025 + (0.115 * ((i * 3) % 7)) / 7);
      const r = h * (0.006 + 0.012 * treble + 0.009 * kick);
      c.globalAlpha = 0.72 * Math.max(0, Math.cos(a * 3));
      c.fillStyle = "#fff";
      c.beginPath();
      c.ellipse(x, y, r, r * 0.09, 0, 0, Math.PI * 2);
      c.ellipse(x, y, r * 0.09, r, 0, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
}
