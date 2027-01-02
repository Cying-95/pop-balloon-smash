import { buildup } from "./transitions";
import { feverDemo } from "./fever";
import { matrixDemo, matrix, inFocus, setMatrix, volley } from "./matrix";
import { field, hands, pastels } from "./flow";
import { reduced } from "./impact";
export const demo =
  feverDemo || matrixDemo || new URLSearchParams(location.search).has("disco");
export const duration = demo ? 18 : 45;
const hiddenMs = demo ? 18000 : 15000;
let shadesFirst = Math.random() < 0.5;
let began = -1,
  nextDJ = 10000,
  source: AudioBufferSourceNode | undefined,
  gain: GainNode | undefined,
  buffer: AudioBuffer | undefined;
let meter: AnalyserNode | undefined;
const spectrum = new Uint8Array(512);
const beatMs = 60000 / 156;
const lastCue = 21;
export function cueAge(born: number) {
  return Math.max(0, phase - (born - began) / beatMs);
}
let rig: HTMLCanvasElement | undefined;
// Keep the live WebGL layer aligned with hand tracking. Only the echoes drift.
const caption = document.querySelector("section")!;
let ghostPower = 0,
  sampled = -1;
const ghosts: HTMLCanvasElement[] = [];
export function afterimage(stage: HTMLCanvasElement) {
  if (phase < 0 || reduced) return;
  if (!ghosts.length) {
    for (let i = 0; i < 2; i++) {
      const layer = document.createElement("canvas");
      layer.className = "club-echo";
      stage.before(layer);
      ghosts.push(layer);
    }
  }
  const w = Math.min(800, innerWidth),
    h = Math.round((w * innerHeight) / innerWidth);
  // Alternate captures, leaving the previous two poses behind the player.
  const slot = Math.floor(phase * 10);
  for (let i = 0; i < 2; i++) {
    const layer = ghosts[i],
      sign = i ? 1 : -1;
    if (layer.width !== w || layer.height !== h) {
      layer.width = w;
      layer.height = h;
    }
    layer.style.opacity = String(0.52 * ghostPower);
    layer.style.transform = `translate(${sign * 3.3 * ghostPower}vh,${-sign * 0.9 * ghostPower}vh) scale(${1 + 0.018 * ghostPower})`;
    if (
      slot === sampled ||
      (sampled >= 0 && slot - sampled < 2 && i !== slot % 2)
    )
      continue;
    const ctx = layer.getContext("2d")!;
    ctx.globalCompositeOperation = "copy";
    ctx.drawImage(stage, 0, 0, w, h);
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = i ? "#ff228f" : "#16faff";
    ctx.fillRect(0, 0, w, h);
  }
  sampled = slot;
}
function sweep() {
  if (reduced) return;
  if (!rig) {
    rig = document.createElement("canvas");
    rig.id = "rig";
    document.body.prepend(rig);
  }
  const w = Math.min(960, innerWidth),
    h = Math.round((w * innerHeight) / innerWidth);
  if (rig.width !== w || rig.height !== h) {
    rig.width = w;
    rig.height = h;
  }
  const c = rig.getContext("2d")!;
  c.clearRect(0, 0, w, h);
  const f = phase % 2,
    hit = Math.exp(-6 * f);
  const last = echoes[echoes.length - 1];
  const age = last ? phase - last.beat : 1;
  const punch = Math.exp(-5 * age);
  const side = Math.floor(phase / 2) % 2 ? 1 : -1;
  const swing = side * hit * Math.cos(14 * f);
  const recoil =
    (last && last.x < innerWidth / 2 ? 1 : -1) * punch * Math.cos(23 * age);
  const dx = 0.82 * swing + 1.16 * recoil;
  const dy = 0.52 * hit * Math.sin(24 * f) - 0.95 * punch * Math.cos(31 * age);
  const zoom = 1.006 + 0.042 * hit + 0.056 * punch;
  rig.style.transform = `translate(${dx}%,${dy}%) rotate(${0.35 * swing + 0.55 * recoil}deg) scale(${zoom})`;
  const split = Math.min(1, 0.62 * hit + punch);
  caption.style.setProperty("--split", `${(side * split * 0.62).toFixed(3)}vh`);
  ghostPower = split;
  c.globalCompositeOperation = "lighter";
  for (let j = 0; j < 4; j++) {
    const x = w * (0.095 + j * 0.27);
    const end =
      w *
      (0.5 +
        0.45 *
          Math.sin((phase * Math.PI) / 3 + j * 1.83 + 6 * buildup * buildup));
    const hue =
      (310 +
        j * 79 +
        phase * 23 +
        23 * (1 - hit) +
        23 * Math.floor(phase / 2)) %
      360;
    const length = Math.hypot(end - x, h);
    c.save();
    c.translate(x, 0);
    c.rotate(Math.atan2(x - end, h));
    for (const halo of [true, false]) {
      const width = h * (halo ? 0.14 : 0.045) * (1 + 0.2 * hit);
      const g = c.createLinearGradient(-width, 0, width, 0);
      g.addColorStop(0, "transparent");
      g.addColorStop(0.5, `hsl(${hue} 100% ${halo ? 55 : 78}%)`);
      g.addColorStop(1, "transparent");
      c.globalAlpha = (halo ? 0.27 : 0.49) + 0.16 * hit;
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(-width * 0.42, 0);
      c.lineTo(width * 0.42, 0);
      c.lineTo(width, length);
      c.lineTo(-width, length);
      c.fill();
    }
    c.restore();
  }
}

let downbeat = 0;
const echoes: { x: number; y: number; beat: number }[] = [];
export let bounce = 0;
let bass = 0,
  treble = 0;
export function accent(lane: number, x: number, y: number) {
  if (phase >= 0 && !reduced && (lane === 1 || lane === 2))
    echoes.push({ x, y, beat: phase });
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
  lastPose = -1;
let score: AudioBuffer | undefined,
  tone: BiquadFilterNode | undefined,
  level: GainNode | undefined;
let focused = false;
let call: AudioBuffer | undefined;
let voice: AudioBuffer | undefined, playing: AudioBufferSourceNode | undefined;
const fish = new URLSearchParams(location.search).get("bgm") === "fish";
const grooveData = demo
  ? null
  : fetch(fish ? "./fish.mp3" : "./fizz.mp3")
      .then((r) => r.arrayBuffer())
      .catch(() => null);
let groove: AudioBuffer | undefined;
let backing: { track: AudioBufferSourceNode; mix: GainNode } | undefined;
export function startGroove() {
  if (!gain || !groove || backing) return;
  const a = gain.context,
    track = a.createBufferSource(),
    mix = a.createGain();
  track.buffer = groove;
  // Two bars while the player finds their first target.
  track.loop = true;
  track.loopEnd = 480 / (fish ? 136 : 144);
  mix.gain.value = 0.34;
  track.connect(mix).connect(gain);
  track.start();
  backing = { track, mix };
}
export function liftGroove() {
  if (!backing) return;
  const { track, mix } = backing;
  track.loop = false;
  mix.gain.setTargetAtTime(0.69, mix.context.currentTime, 0.18);
}
let pulseBus: BiquadFilterNode | undefined;
function createPulseBus(out: GainNode, hz: number) {
  pulseBus?.disconnect();
  pulseBus = out.context.createBiquadFilter();
  pulseBus.frequency.value = hz;
  pulseBus.Q.value = -3;
  pulseBus.connect(out);
  return pulseBus;
}
export function fadeGroove(mode?: "matrix" | "disco") {
  if (!backing) return;
  const { track, mix } = backing,
    now = mix.context.currentTime;
  mix.gain.cancelScheduledValues(now);
  if (mode) {
    const target = mode === "matrix" ? 0.93 : 156 / (fish ? 136 : 144);
    track.playbackRate.linearRampToValueAtTime(target, now + 0.68);
    // Carry a filtered kick through the cue, counting backwards from the drop.
    if (buffer && gain) {
      const pulse = createPulseBus(gain, mode === "matrix" ? 175 : 350);
      const beat = 60 / (mode === "matrix" ? 102 : 156);
      for (let i = Math.floor(3.46 / beat); i > 0; i--) {
        const hit = mix.context.createBufferSource(),
          env = mix.context.createGain();
        const at = now + 3.46 - i * beat;
        hit.buffer = buffer;
        env.gain.setValueAtTime(0.14 + 0.15 / i, at);
        env.gain.exponentialRampToValueAtTime(0.001, at + 0.17);
        hit.connect(env).connect(pulse);
        hit.start(at, 0.034, 0.18);
      }
    }
  }
  mix.gain.setTargetAtTime(0, now, mode ? 0.38 : 0.14);
  track.stop(now + (mode ? 1.55 : 0.65));
  backing = undefined;
}
const voiceData = fetch("./unstoppable.wav")
  .then((r) => r.arrayBuffer())
  .catch(() => null);
export function unstoppable() {
  if (!gain || !voice) return;
  if (backing) {
    const now = gain.context.currentTime;
    backing.mix.gain.setTargetAtTime(0.28, now, 0.035);
    backing.mix.gain.setTargetAtTime(0.69, now + 1.3, 0.13);
  }
  playing?.stop();
  playing = gain.context.createBufferSource();
  playing.buffer = voice;
  playing.connect(gain);
  playing.start();
}
let zap: AudioBuffer | undefined;
const zapData = fetch("./dj-zap.wav")
  .then((r) => r.arrayBuffer())
  .catch(() => null);
const callData = fetch("./fever-call.wav")
  .then((r) => r.arrayBuffer())
  .catch(() => null);
const soundtrack = fetch("./matrix.mp3?v=2")
  .then((r) => r.arrayBuffer())
  .catch(() => null);
const music = fetch("./club.mp3?v=4")
  .then((r) => r.arrayBuffer())
  .catch(() => null);
const cues = ["scratch", "glass"].map((name) =>
  fetch("./" + name + ".wav")
    .then((r) => r.arrayBuffer())
    .catch(() => null),
);
let sounds: (AudioBuffer | undefined)[] = [];
export function transitionSound(glass: boolean) {
  const clip = sounds[glass ? 1 : 0];
  if (!clip || !gain) return;
  const a = gain.context,
    s = a.createBufferSource(),
    mix = a.createGain();
  s.buffer = clip;
  mix.gain.value = 0.62;
  s.connect(mix).connect(gain);
  s.start();
}
export function untilFever(t: number, start: number) {
  return !start || demo
    ? Infinity
    : began < 0
      ? 27000 - (t - start)
      : hiddenMs - (t - began);
}
export async function prepare(a: AudioContext) {
  gain ??= a.createGain();
  if (!meter) {
    meter = a.createAnalyser();
    meter.fftSize = 1024;
    meter.smoothingTimeConstant = 0.28;
    meter.minDecibels = -75;
    meter.maxDecibels = -6;
    meter.connect(gain);
    // Limit the combined kick and backing track on coincident downbeats.
    const guard = a.createDynamicsCompressor();
    guard.threshold.value = -2;
    guard.knee.value = 1;
    guard.ratio.value = 18;
    guard.attack.value = 0.001;
    guard.release.value = 0.08;
    gain.connect(guard).connect(a.destination);
  }
  if (!sounds.length)
    sounds = await Promise.all(
      cues.map(async (p) => {
        const bytes = await p;
        return bytes
          ? a.decodeAudioData(bytes.slice(0)).catch(() => undefined)
          : undefined;
      }),
    );
  const data = await grooveData;
  if (data && !groove)
    groove = await a.decodeAudioData(data.slice(0)).catch(() => undefined);
  const voiceBytes = await voiceData;
  if (voiceBytes && !voice)
    voice = await a.decodeAudioData(voiceBytes.slice(0)).catch(() => undefined);
  const zapBytes = await zapData;
  if (zapBytes && !zap)
    zap = await a.decodeAudioData(zapBytes.slice(0)).catch(() => undefined);
  const bytesCall = await callData;
  if (bytesCall && !call)
    call = await a.decodeAudioData(bytesCall.slice(0)).catch(() => undefined);
  const matrixBytes = await soundtrack;
  if (matrixBytes && !score)
    score = await a
      .decodeAudioData(matrixBytes.slice(0))
      .catch(() => undefined);
  const bytes = await music;
  if (bytes && !buffer)
    buffer = await a.decodeAudioData(bytes.slice(0)).catch(() => undefined);
}
// Reuse the opening kick, ending before the first offbeat.
export function playKick(when: number, strength: number) {
  if (!buffer || !gain || phase < 0) return false;
  const a = gain.context;
  const kick = a.createBufferSource();
  kick.buffer = buffer;
  const envelope = a.createGain();
  envelope.gain.setValueAtTime(0, when);
  envelope.gain.linearRampToValueAtTime(strength, when + 0.002);
  envelope.gain.setValueAtTime(strength, when + 0.073);
  envelope.gain.exponentialRampToValueAtTime(0.0001, when + 0.174);
  kick.connect(envelope).connect(gain);
  kick.start(when, 0.034, 0.175);
  if (zap) {
    const fx = a.createBufferSource(),
      mix = a.createGain();
    fx.buffer = zap;
    fx.playbackRate.setValueAtTime(
      1.18 + 0.09 * Math.sin(Math.floor(phase / 2) * 2.4),
      when,
    );
    fx.playbackRate.exponentialRampToValueAtTime(0.84, when + 0.24);
    mix.gain.value = 0.74 * strength;
    fx.connect(mix).connect(gain);
    fx.start(when);
  }
  return true;
}
export function volume(on: boolean) {
  if (gain) gain.gain.value = on ? 0.98 : 0;
}
let countdownBus: GainNode | undefined;
function stop(continueDJ = false) {
  pulseBus?.disconnect();
  pulseBus = undefined;
  fadeGroove();
  playing?.stop();
  playing = undefined;
  countdownBus?.disconnect();
  countdownBus = undefined;
  if (!continueDJ) {
    source?.stop();
    source = undefined;
    level?.disconnect();
    level = undefined;
  }
  tone?.disconnect();
  tone = undefined;
  focused = false;
  sampled = -1;
  caption.style.removeProperty("--split");
  phase = -1;
  if (matrix) setMatrix(false);
  document.body.classList.remove("club");
}
export function resetClub() {
  stop();
  began = -1;
  nextDJ = 10000;
  shadesFirst = Math.random() < 0.5;
}
function loopClub(source: AudioBufferSourceNode) {
  source.loop = true;
  source.loopStart = 0.037 + (4 * 60) / 156;
  source.loopEnd = 0.037 + (44 * 60) / 156;
}
export function enter(t: number, useMatrix = matrixDemo) {
  if (began >= 0) return;
  echoes.length = 0;
  bass = treble = bounce = 0;
  began = t;
  if (useMatrix) {
    setMatrix(true);
    if (score && gain) {
      const a = gain.context;
      source = a.createBufferSource();
      source.buffer = score;
      tone = a.createBiquadFilter();
      tone.frequency.value = 18000;
      tone.Q.value = -3;
      level = a.createGain();
      level.gain.value = 0.8;
      source.connect(tone).connect(level).connect(gain);
      source.start();
    }
    return;
  }
  phase = 0;
  previous = lastPose = -1;
  document.body.classList.add("club");
  if (gain && buffer) {
    source = gain.context.createBufferSource();
    source.buffer = buffer;
    level = gain.context.createGain();
    source.connect(level).connect(meter ?? gain);
    // The first kick in club.mp3 starts 37 ms into the decoded track.
    downbeat = gain.context.currentTime + 0.037;
    if (!demo) loopClub(source);
    source.start(downbeat - 0.037);
  }
}
export function frenzy(t: number, start: number) {
  return (
    feverDemo ||
    (!demo &&
      start > 0 &&
      (began >= 0 ? t - began >= hiddenMs : t - start >= 27000))
  );
}
export function schedule(t: number, start: number) {
  if (feverDemo) return false;
  const left = untilFever(t, start);
  if (left > 0 && left <= 2000) {
    const drive = 1 - left / 2000;
    const track = source ?? backing?.track;
    if (left < 300 && level && matrix)
      level.gain.setTargetAtTime(0, level.context.currentTime, 0.095);
    if (track)
      track.playbackRate.setTargetAtTime(
        1 +
          (matrix
            ? 78 / 102 - 1
            : phase >= 0
              ? 0.06
              : 156 / (fish ? 136 : 144) - 1) *
            drive,
        track.context.currentTime,
        0.06,
      );
  }
  const age = t - start;
  if (began >= 0) {
    const ms = t - began;
    if (ms >= hiddenMs) {
      if (phase >= 0 || matrix) stop(!demo && phase >= 0);
      return false;
    }
    if (matrix) {
      volley(t, ms);
      const slow = inFocus(t);
      if (tone && level && left >= 300 && slow !== focused) {
        focused = slow;
        const now = tone.context.currentTime;
        tone.frequency.setTargetAtTime(
          slow ? 800 : 18000,
          now,
          slow ? 0.045 : 0.022,
        );
        level.gain.setTargetAtTime(slow ? 0.43 : 0.8, now, slow ? 0.04 : 0.12);
      }
      return true;
    }
    // Follow the samples reaching the speakers, including device latency.
    const a = source?.context as AudioContext | undefined;
    if (a && a.state === "running") {
      const stamp = a.getOutputTimestamp?.();
      const heard =
        stamp?.performanceTime && stamp.contextTime
          ? stamp.contextTime + (t - stamp.performanceTime) / 1000
          : a.currentTime - (a.outputLatency || a.baseLatency || 0);
      if (heard < downbeat && previous < 0) return true;
      const elapsed = (heard - downbeat) * 1000;
      const ramp = demo ? 0 : Math.max(0, elapsed - hiddenMs + 2000);
      phase = Math.max(phase, (elapsed + (0.03 * ramp * ramp) / 2000) / beatMs);
    } else phase = Math.max(phase, ms / beatMs);
    rhythm();
    sweep();
    const current = Math.min(lastCue, Math.floor(phase / 2));
    if (previous < 0)
      for (const b of field) if (!isFinite(b.pop)) b.live = false;
    for (let cue = Math.max(previous + 1, current - 3); cue <= current; cue++) {
      previous = cue;
      const lane = 1 + (cue % 2);
      lastPose =
        lastPose < 0
          ? Math.floor(Math.random() * 3)
          : (lastPose + 1 + Math.floor(Math.random() * 2)) % 3;
      const b = field.find((b) => !b.live);
      if (!b) continue;
      Object.assign(b, {
        live: true,
        dj: false,
        shades: false,
        lane,
        born: began + cue * 2 * beatMs,
        pop: Infinity,
        pose: lastPose,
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
      const u = cueAge(b.born);
      b.r = Math.min(innerHeight * 0.107, innerWidth * 0.139);
      b.x = innerWidth * (b.lane === 1 ? 0.355 : 0.645);
      const launch = Math.min(1, u / 0.52);
      const rise = reduced
        ? Math.min(1, u)
        : launch * launch * (3 - 2 * launch);
      b.y = innerHeight * (0.89 - u * 0.108 - 0.182 * rise);
      b.wobble = reduced ? 0 : 0.074 * Math.exp(-5 * (phase % 1));
      if (b.y < -b.r * 1.5) b.live = false;
    }
    return true;
  }
  if (!start) return false;
  if (age >= nextDJ && age < 20000) {
    // Reserve an entrance even when every pool slot is occupied.
    const b =
      field.find((b) => !b.live) ??
      field
        .filter((b) => !isFinite(b.pop) && !b.dj)
        .sort((a, b) => a.y - b.y)[0];
    if (b) {
      const w = innerWidth,
        h = innerHeight;
      const clearance = (x: number) =>
        Math.min(
          ...hands
            .filter((hand) => t - hand.seen < 200)
            .map((hand) => Math.hypot(hand.x - w * x, hand.y - h * 0.65)),
        );
      const x =
        clearance(0.37) > clearance(0.63)
          ? 0.37
          : clearance(0.63) > clearance(0.37)
            ? 0.63
            : Math.random() < 0.5
              ? 0.37
              : 0.63;
      Object.assign(b, {
        live: true,
        dj: true,
        shades: shadesFirst,
        pose: Math.floor(Math.random() * 3),
        color: shadesFirst ? pastels[4] : pastels[2],
        r: Math.min(w * 0.134, h * 0.116),
        born: t,
        pop: Infinity,
        x: x * w,
        y: h * 1.13,
        vx: 0,
        vy: 0,
        angle: 0,
        power: 1,
        lane: 0,
        wobble: 0,
        kickX: 0,
        kickY: 0,
        miss: -Infinity,
      });
      shadesFirst = !shadesFirst;
      nextDJ = nextDJ === 10000 ? 15000 : Infinity;
    }
  }
  return false;
}
export function lights(c: CanvasRenderingContext2D) {
  if (phase < 0 || reduced) return;
  const w = innerWidth,
    h = innerHeight;
  const r = Math.min(h * 0.107, w * 0.139);
  const kick = Math.max(0, bounce);
  c.save();
  c.globalCompositeOperation = "lighter";
  function glow(
    x: number,
    y: number,
    size: number,
    color: string,
    alpha: number,
    aspect = 1,
  ) {
    c.save();
    c.translate(x, y);
    c.scale(1, aspect);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, size);
    g.addColorStop(0, color);
    g.addColorStop(1, "transparent");
    c.globalAlpha = Math.min(1, alpha);
    c.fillStyle = g;
    c.fillRect(-size, -size, size * 2, size * 2);
    c.restore();
  }
  function ring(
    x: number,
    y: number,
    size: number,
    color: string,
    alpha: number,
  ) {
    c.strokeStyle = color;
    c.globalAlpha = alpha;
    c.lineWidth = Math.max(1, r * 0.052 * alpha);
    c.beginPath();
    c.arc(x, y, size, 0, Math.PI * 2);
    c.stroke();
  }
  // Each beam follows its balloon. Preview the next lane on the pickup.
  const next = Math.floor(phase / 2) + 1;
  for (let i = Math.max(0, next - 4); i <= Math.min(lastCue, next); i++) {
    const age = phase - 2 * i;
    if (age < -0.42) continue;
    const b = field.find((b) => b.live && b.born === began + i * 2 * beatMs);
    if (age >= 0 && (!b || isFinite(b.pop))) continue;
    const x = w * (i % 2 ? 0.645 : 0.355),
      y = age < 0 ? h * 0.89 : b!.y;
    if (y < r) continue;
    const drive = age < 0 ? (1 + age / 0.42) ** 2 : age < 2 ? 1 : 0.23;
    const color = i % 2 ? "#68deff" : "#ff72ce";
    glow(x, h * 0.91, r * 2.5, color, drive * (0.48 + 0.48 * kick), 0.21);
    glow(x, y, r * 1.9, color, drive * (0.12 + 0.16 * kick));
    if (age >= 0 && age < 2)
      ring(
        x,
        y,
        r * (1.16 + 0.46 * (age % 1)),
        color,
        0.72 * (1 - (age % 1)) ** 3,
      );
  }
  glow(
    w * 0.5,
    h * 0.065,
    h * 0.22,
    "#ffbaff",
    0.1 + 0.25 * treble + 0.28 * kick,
  );
  while (echoes.length && phase - echoes[0].beat >= 1) echoes.shift();
  for (const { x, y, beat } of echoes) {
    const u = phase - beat,
      fade = (1 - u) ** 2,
      spread = 1 - fade;
    glow(x, y, r * 1.55, "#ddaaff", 0.65 * fade);
    ring(x, y, r * (0.6 + 1.2 * spread), "#ff80db", fade * 0.7);
  }
  c.restore();
}

export function finaleMusic(seconds: number) {
  fadeGroove();
  if (!gain) return;
  const a = gain.context,
    now = a.currentTime,
    end = now + seconds;
  const rush = Math.max(now, end - 5);
  countdownBus = a.createGain();
  countdownBus.connect(gain);
  if (call) {
    const voice = a.createBufferSource();
    voice.buffer = call;
    voice.connect(countdownBus);
    voice.start(now);
  }
  // Alternate a hard tick on each number with a softer tock in between.
  const click = a.createBuffer(
    1,
    Math.ceil(a.sampleRate * 0.065),
    a.sampleRate,
  );
  const data = click.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const u = i / a.sampleRate;
    data[i] =
      (Math.random() * 2 - 1) * Math.exp(-u * 270) * 0.66 +
      (0.32 * Math.sin(u * 11200) + 0.24 * Math.sin(u * 17900)) *
        Math.exp(-u * 85);
  }
  for (let j = 0; j < 10; j++) {
    const at = end - 5 + j * 0.5;
    if (at < now - 0.05) continue;
    const tick = a.createBufferSource(),
      level = a.createGain();
    tick.buffer = click;
    tick.playbackRate.value = j % 2 ? 0.65 : 1;
    level.gain.value = j % 2 ? 0.35 : 0.65;
    tick.connect(level).connect(countdownBus);
    tick.start(at);
    if (j % 2 === 0) {
      const bass = a.createOscillator(),
        env = a.createGain();
      bass.frequency.setValueAtTime(156, at);
      bass.frequency.exponentialRampToValueAtTime(44, at + 0.085);
      env.gain.setValueAtTime(0.32, at);
      env.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
      bass.connect(env).connect(countdownBus);
      bass.start(at);
      bass.stop(at + 0.23);
    }
  }
  if (!buffer) return;
  // DJ and Fever use the same recording. Keep its playback position.
  const continuing = !!source && !!level;
  source ??= a.createBufferSource();
  const mix = level ?? a.createGain();
  if (!continuing) {
    source.buffer = buffer;
    source.connect(mix).connect(gain);
    loopClub(source);
    source.start(now);
  }
  source.playbackRate.cancelScheduledValues(now);
  source.playbackRate.setValueAtTime(continuing ? 1.06 : 1, now);
  source.playbackRate.linearRampToValueAtTime(1.1, rush);
  source.playbackRate.linearRampToValueAtTime(1.2, end);
  mix.gain.setValueAtTime(continuing ? 1 : 0.19, now);
  mix.gain.linearRampToValueAtTime(call ? 0.32 : 0.58, now + 0.11);
  mix.gain.linearRampToValueAtTime(0.58, Math.min(now + 1.35, rush));
  mix.gain.linearRampToValueAtTime(0.72, rush);
  mix.gain.linearRampToValueAtTime(0.88, end - 0.16);
  mix.gain.linearRampToValueAtTime(0, end);
  source.stop(end);
}

export function beacon(c: CanvasRenderingContext2D, t: number) {
  const b = field.find((b) => b.live && b.dj && !isFinite(b.pop));
  if (!b) return;
  const age = t - b.born,
    r = b.r;
  const color = b.shades ? "#006457" : "#9d237a";
  c.save();
  c.translate(b.x, b.y);
  const radius = r * (1.48 + (reduced ? 0 : 0.045 * Math.sin(age * 0.007)));
  c.shadowColor = b.shades ? "#34ffc1" : "#ff48cd";
  c.shadowBlur = 12;
  for (const [width, stroke] of [
    [6, color],
    [3, "white"],
  ] as const) {
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.beginPath();
    c.arc(0, 0, radius, 0, Math.PI * 2);
    c.stroke();
  }
  c.shadowBlur = 0;
  const size = Math.max(13, Math.min(24, r * 0.285));
  const label = b.shades ? "墨镜 · MATRIX" : "耳机 · DISCO";
  c.font = "900 " + size + "px system-ui";
  c.textAlign = "center";
  c.textBaseline = "middle";
  const w = c.measureText(label).width + size * 1.5;
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(-w / 2, -radius - size * 0.95, w, size * 1.75, size);
  c.fill();
  c.fillStyle = "white";
  c.fillText(label, 0, -radius);
  c.restore();
}
