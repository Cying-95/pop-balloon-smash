import {
  bridgeStage,
  charge,
  openPortal,
  transitionFX,
  release,
} from "./transitions";
import {
  loadDJ,
  advanceIntro,
  cancelIntro,
  introVolume,
  showIntro,
} from "./intro";
import {
  feverDemo,
  comboDisplay,
  countdown,
  prankHit,
  resetFever,
  celebrate,
  fountains,
  reward,
  multiplier,
} from "./fever";
import { matrixDemo, matrix, fire, approach, shot, tracers } from "./matrix";
import {
  demo,
  duration,
  volume,
  prepare,
  playKick,
  startGroove,
  liftGroove,
  fadeGroove,
  transitionSound,
  untilFever,
  unstoppable,
  enter,
  schedule,
  accent,
  lights,
  beacon,
  phase,
  resetClub,
  finaleMusic,
  frenzy,
} from "./club";
import { laser, impact, burstMs, reduced } from "./impact";
import { ripple, cocoa } from "./flow";
import { splat, paintMess, clearMess } from "./mess";
import { targetFor } from "./flow";
let sound = true;
let cascade = 0,
  firstPopUntil = 0;
let shoutUntil = 0,
  shakeAngle = 0,
  shakeAt = -Infinity;
function shout(label: string, t: number) {
  if (t < firstPopUntil && label !== "POP!") return;
  el("feedback")
    .getAnimations()
    .forEach((a) => a.cancel());
  text("feedback", label);
  shoutUntil = t + 620;
  if (!reduced)
    el("feedback").animate(
      [
        { transform: "translate(-50%,-50%) scale(.65)", opacity: 0 },
        {
          transform: "translate(-50%,-50%) scale(1.12)",
          opacity: 1,
          offset: 0.2,
        },
        {
          transform: "translate(-50%,-65%) scale(1)",
          opacity: 1,
          offset: 0.65,
        },
        { transform: "translate(-50%,-85%)", opacity: 0 },
      ],
      { duration: 620 },
    );
}
import "./showdown.css";
import { draw } from "./arena";
import {
  FilesetResolver,
  HandLandmarker,
  type NormalizedLandmark as Point,
} from "@mediapipe/tasks-vision";
const el = (id: string) => document.getElementById(id)!;
const text = (id: string, s: string) => {
  if (el(id).textContent !== s) el(id).textContent = s;
};
const video = document.querySelector("video")!;
const names = ["石头", "布", "剪刀"];
let audio: AudioContext | undefined;
const dist = (a: Point, b: Point) =>
  Math.hypot((a.x - b.x) * video.videoWidth, (a.y - b.y) * video.videoHeight);
function classify(p: Point[]) {
  const [a, b, c, d] = [8, 12, 16, 20].map(
    (i) => dist(p[i], p[0]) > 1.13 * dist(p[i - 2], p[0]),
  );
  if (a && b && !c && !d) return 2;
  if (a && b && c && d) return 1;
  if (!a && !b && !c && !d) return 0;
  return -1;
}
let model: HandLandmarker | undefined,
  session = 0,
  active = false,
  points = 0,
  combo = 0,
  start = 0,
  last = -1,
  hit = -Infinity,
  best = 0,
  total = 0,
  freeze = 0;
import { field, flow, hands, resetFlow, sweep, type Bubble } from "./flow";
const trail = document.createElement("canvas");
document.querySelector("#stage")!.after(trail);
trail.id = "trails";
const ctx = trail.getContext("2d")!;
const effects: (Bubble & {
  time: number;
  fired?: boolean;
  score: number;

  chain: number;
})[] = [];
function paint(t: number) {
  if (trail.width !== innerWidth || trail.height !== innerHeight) {
    trail.width = innerWidth;
    trail.height = innerHeight;
  }
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  if (!active) return;
  const hot = frenzy(t, start);
  const charged = !hot && !matrix && phase < 0 && !reduced;
  if (hot && !reduced) {
    const g = ctx.createLinearGradient(0, 0, innerWidth, innerHeight);
    for (let i = 0; i <= 6; i++)
      g.addColorStop(i / 6, "hsla(" + (t * 0.14 + i * 60) + ",95%,68%,.36)");
    ctx.strokeStyle = g;
    ctx.lineWidth = innerHeight * 0.022;
    ctx.strokeRect(0, 0, innerWidth, innerHeight);
  }
  if (hot && !reduced) {
    ctx.save();
    ctx.globalAlpha = 0.11;
    ctx.lineWidth = innerHeight * 0.065;
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = ["#ff82ad", "#fff7af", "#87fff4"][i];
      const y = innerHeight * (0.47 + 0.33 * Math.sin(t * 0.003 + i));
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(
        innerWidth * 0.35,
        y - innerHeight * 0.5,
        innerWidth * 0.65,
        innerHeight * 1.2 - y,
        innerWidth,
        innerHeight - y,
      );
      ctx.stroke();
    }
    ctx.restore();
  }
  if (hot) celebrate(ctx, t);
  lights(ctx);
  if (matrix) tracers(ctx, t);
  paintMess(ctx, t);
  beacon(ctx, t);
  if (!start && !demo) {
    ctx.save();
    ctx.strokeStyle = "#fff";
    ctx.shadowColor = "#ff87bf";
    ctx.shadowBlur = 12;
    ctx.lineWidth = 3;
    const pulse = (1 - Math.cos(t * 0.01508)) / 2;
    ctx.globalAlpha = 0.85 - pulse * 0.5;
    for (const b of field) {
      if (!b.live || !hands.some(h => t - h.seen < 170 && targetFor[h.pose] === b.pose)) continue;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * (1.35 + pulse * 0.16), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.lineCap = "round";
  for (const h of hands) {
    h.trail = h.trail.filter((v) => t - v.t < 195);
    const color = ["#ff8051", "#18afa1", "#8f69ff"][h.pose] || "#596586";
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    for (let j = 1; j < h.trail.length; j++) {
      const a = h.trail[j - 1],
        b = h.trail[j];
      ctx.lineWidth =
        (3 + Math.min(1, h.speed) * (hot ? 27 : 15 + Math.min(combo, 8))) *
        (1 - (t - b.t) / 200);
      ctx.strokeStyle =
        hot || (charged && combo >= 3)
          ? "hsl(" + ((t * 0.35 + j * 31) % 360) + ",95%,66%)"
          : color;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.strokeStyle = "white";
      ctx.lineWidth *= 0.48;
      ctx.stroke();
    }
    if (t - h.seen > 170) continue;
    ctx.beginPath();
    if (charged && combo >= 8) {
      const glow = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, 78);
      glow.addColorStop(0, "#fffbad");
      glow.addColorStop(1, "#ffa70000");
      ctx.fillStyle = glow;
      ctx.fillRect(h.x - 78, h.y - 78, 156, 156);
    }
    ctx.arc(h.x, h.y, 17, 0, 7);
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = "white";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.arc(h.x, h.y, 4, 0, 7);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.textAlign = "center";
    ctx.font = "bold 16px system-ui";
    ctx.fillStyle = matrix || phase >= 0 ? "white" : "#19284a";
    ctx.fillText(
      h.pose < 0 ? "?" : names[h.pose] + " → " + names[targetFor[h.pose]],
      h.x,
      h.y - 26,
    );
  }
  ctx.shadowBlur = 0;
  for (const e of effects) {
    const u = (t - e.time) / 680;
    if (u < 0 || u >= 1) continue;
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.globalAlpha = Math.min(1, (1 - u) * 3);
    if (phase >= 0) laser(ctx, t - e.time, e.r, e.angle);
    else
      impact(ctx, t - e.time, e.r, e.angle, e.color, e.chain, e.pose, e.power);
    if (charged && e.chain >= 8 && u < 0.65) {
      ctx.strokeStyle = "rgba(255,255,255," + (1 - u / 0.65) + ")";
      ctx.lineWidth = 5 * (1 - u / 0.65);
      ctx.beginPath();
      ctx.arc(0, 0, e.r * (0.6 + 4 * u), 0, Math.PI * 2);
      ctx.stroke();
    }
    if (hot) {
      ctx.restore();
      continue;
    }
    const spring = reduced
      ? 1
      : 1 - 0.65 * Math.exp(-u * 13) * Math.cos(u * 26);
    ctx.translate(0, -e.r * (0.26 + 1.53 * (1 - (1 - u) ** 3)));
    const scale = spring * (e.chain % 5 === 0 ? 1.32 : 1);
    ctx.scale(scale, scale);
    ctx.textAlign = "center";
    ctx.font =
      "italic 1000 " + Math.max(22, Math.min(54, e.r * 0.79)) + "px Arial";
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#fffbee";
    ctx.fillStyle = e.chain >= 3 ? "#fe5522" : "#263862";
    ctx.strokeText("+" + e.score, 0, 0);
    ctx.fillText("+" + e.score, 0, 0);
    ctx.restore();
  }
  if (hot) {
    comboDisplay(ctx, t);
    countdown(ctx, duration - (t - start) / 1000);
  }
  while (effects.length && t - effects[0].time > 680) effects.shift();
}
let strike: AudioBuffer | undefined;
async function loadStrike(a: AudioContext) {
  if (strike) return;
  try {
    const response = await fetch("./strike.wav");
    if (response.ok)
      strike = await a.decodeAudioData(await response.arrayBuffer());
  } catch {
    /* Keep the procedural shot available offline. */
  }
}
let noise: AudioBuffer | undefined;
let limiter: DynamicsCompressorNode | undefined;
function getNoise(a: AudioContext) {
  if (!noise) {
    noise = a.createBuffer(1, Math.floor(a.sampleRate * 0.14), a.sampleRate);
    const data = noise.getChannelData(0);
    for (let n = 0; n < data.length; n++) data[n] = Math.random() * 2 - 1;
  }
  return noise;
}
function pop(
  i: number,
  dirty: boolean,
  shape: number,
  delay: number,
  strong: boolean,
) {
  if (!audio || !sound) return;
  const a = audio,
    t = a.currentTime + delay / 1000;
  if (!limiter) {
    limiter = a.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.ratio.value = 6;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.115;
    limiter.connect(a.destination);
  }
  const bus = limiter,
    big = strong || combo % 5 === 0,
    pitch =
      1 +
      Math.min(combo - 1, 9) * 0.059 +
      (combo >= 5 && !matrix && phase < 0 && !frenzy(performance.now(), start)
        ? 0.1
        : 0),
    burst = t + burstMs / 1000;

  if (!dirty && playKick(burst, (big ? 1 : 0.82) / Math.sqrt(1 + i))) return;
  const sample = getNoise(a);
  const output = (
    node: AudioScheduledSourceNode,
    when: number,
    vol: number,
    length: number,
  ) => {
    const gain = a.createGain();
    gain.gain.setValueAtTime(vol / Math.sqrt(1 + i), when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
    node.connect(gain).connect(bus);
    node.start(when);
    node.stop(when + length);
  };
  if (matrix) {
    if (strike) {
      const fx = a.createBufferSource();
      fx.buffer = strike;
      const level = a.createGain();
      const power = (big ? 1.08 : 0.92) / Math.sqrt(1 + i);
      level.gain.setValueAtTime(power, burst);
      // Bring the two metal slide clicks forward after the shot decays.
      level.gain.setValueAtTime(power, burst + 0.138);
      level.gain.linearRampToValueAtTime(power * 1.35, burst + 0.175);
      fx.connect(level).connect(bus);
      fx.start(burst);
      return;
    }
    // Short fly-by, supersonic crack and a quieter reflected tail.
    for (const [offset, rate, level, length] of [
      [0, 2.5, 0.64, 0.052],
      [0.009, 0.55, 0.39, 0.18],
      [0.087, 0.74, 0.13, 0.19],
    ]) {
      const snap = a.createBufferSource();
      snap.buffer = sample;
      snap.playbackRate.value = rate;
      output(snap, burst + offset, level, length);
    }
    bend(t, 3100, 710, 0.094, 0.12);
    bend(burst, 215, 46, big ? 0.64 : 0.48, 0.34);
    bend(burst + 0.085, 132, 42, 0.13, 0.31);
    return;
  }
  const crack = a.createBufferSource();
  crack.buffer = sample;
  crack.playbackRate.value = [0.66, 1.05, 2.1][shape] + Math.random() * 0.25;
  output(crack, t, 0.24, 0.043);
  const thump = a.createBufferSource();
  thump.buffer = sample;
  thump.playbackRate.value = dirty ? 0.32 : 0.75;
  output(thump, burst, 0.13, dirty ? 0.24 : 0.094);
  function bend(
    at: number,
    from: number,
    to: number,
    volume: number,
    duration: number,
  ) {
    const o = a.createOscillator();
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(to, at + duration * 0.57);
    output(o, at, volume, duration);
  }
  if (frenzy(performance.now(), start)) {
    const peak = 650 + Math.min(combo, 18) * 54;
    bend(burst + 0.023, peak * 0.65, peak, 0.19, 0.136);
    if (combo % 5 === 0) {
      bend(burst + 0.05, 120, 36, 0.48, 0.45);
      bend(burst + 0.1, 780, 2350, 0.22, 0.22);
    }
    if (dirty) bend(burst + 0.34, 330, 75, 0.32, 0.22);
  }
  if (shape === 0) bend(t, 156, 39, 0.43, 0.32);
  if (shape === 1) {
    bend(t, 280, 720, 0.21, 0.095);
    bend(burst + 0.064, 530, 190, 0.16, 0.15);
  }
  if (shape === 2) bend(t, 1950, 425, 0.075, 0.09);
  bend(burst, 255, big ? 43 : 65, big ? 0.48 : 0.34, big ? 0.33 : 0.205);
  bend(burst, dirty ? 225 : 810 * pitch, dirty ? 82 : 205 * pitch, 0.23, 0.13);
  if (dirty) bend(burst + 0.105, 160, 56, 0.28, 0.21);
  else bend(burst + 0.038, 560 * pitch, 1050 * pitch, 0.093, 0.16);
  if (big) bend(burst + 0.099, 420, 1850, 0.17, 0.26);
}
function swish(miss = false) {
  if (!audio || !sound) return;
  const a = audio,
    t = a.currentTime,
    g = a.createGain();
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(miss ? 0.065 : 0.12, t + 0.022);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
  g.connect(limiter ?? a.destination);
  if (miss) {
    const o = a.createOscillator();
    o.frequency.setValueAtTime(180, t);
    o.frequency.linearRampToValueAtTime(310, t + 0.08);
    o.connect(g);
    o.start();
    o.stop(t + 0.13);
    return;
  }
  const sample = getNoise(a);
  const src = a.createBufferSource(),
    filter = a.createBiquadFilter();
  src.buffer = sample;
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(2800, t);
  filter.frequency.exponentialRampToValueAtTime(320, t + 0.13);
  src.connect(filter).connect(g);
  src.start();
}
function finish(msg = "石头克剪刀 · 剪刀克布 · 布克石头") {
  session++;
  cancelIntro();
  resetClub();
  resetFever();
  clearMess();
  active = false;
  (video.srcObject as MediaStream | null)?.getTracks().forEach((s) => s.stop());
  video.srcObject = null;
  document.body.classList.remove("play");
  el("reset").hidden = true;
  el("notice").hidden = el("cam").hidden = false;
  text("feedback", "");
  text("hint", msg);
  text("mode", "ROCK • PAPER • SCISSORS");
  el("title").innerHTML = "SQUISH <em>POP</em>";
}
async function begin() {
  const id = ++session;
  let ready = Promise.resolve();
  el("cam").hidden = true;
  el("reset").hidden = false;
  text("hint", "正在准备手势识别…");
  try {
    if (window.AudioContext) {
      audio ??= new AudioContext({ latencyHint: "interactive" });
      void audio.resume();
      ready = Promise.all([
        prepare(audio),
        loadStrike(audio),
        loadDJ(audio),
      ]).then(() => volume(sound));
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: 640, height: 480 },
      audio: false,
    });
    if (id !== session) {
      stream.getTracks().forEach((s) => s.stop());
      return;
    }
    stream.getVideoTracks()[0].onended = () => {
      if (session === id) finish("设备已断开，请重新连接");
    };
    video.srcObject = stream;
    await video.play();
    const base = new URL("./mediapipe/", location.href).href;
    model ??= await HandLandmarker.createFromOptions(
      await FilesetResolver.forVisionTasks(base + "wasm"),
      {
        baseOptions: { modelAssetPath: base + "hand_landmarker.task" },
        runningMode: "VIDEO",
        numHands: 2,
      },
    );
    await ready;
    if (id !== session) return;
    active = true;
    cascade = firstPopUntil = shoutUntil = 0;
    shakeAt = -Infinity;
    points = combo = best = total = freeze = start = 0;
    last = -1;
    hit = -Infinity;
    resetFlow(performance.now());
    if (!demo) startGroove();
    if (demo) {
      start = performance.now();
      if (!feverDemo)
        showIntro(matrixDemo ? "matrix" : "disco", start, audio, sound, strike);
    }
    effects.length = 0;
    document.body.classList.add("play");
    el("notice").hidden = true;
  } catch {
    if (id === session) finish("手势识别未就绪，请检查设备及浏览器权限后重试");
  }
}
function track(t: number, passive = false) {
  if (!model || video.readyState < 2 || last === video.currentTime) return;
  last = video.currentTime;
  const detected = model.detectForVideo(video, t).landmarks;
  const free = new Set(hands);
  let n = 0;
  for (const p of detected) {
    const shape = classify(p);
    // Use a stable point at the base of the fingers across pose changes.
    const palm = [5, 9, 13, 17].map((i) => p[i]);
    const clamp = (x: number) => Math.max(0.012, Math.min(0.988, x));
    const x =
      innerWidth *
      clamp(0.5 + (0.5 - palm.reduce((a, v) => a + v.x, 0) / 4) * 1.27);
    const y =
      innerHeight *
      clamp(0.5 + (palm.reduce((a, v) => a + v.y, 0) / 4 - 0.5) * 1.32);
    const distance = (h: (typeof hands)[number]) =>
      Math.hypot(h.x - x, h.y - y);
    const h = [...free].sort((a, b) => distance(a) - distance(b))[0];
    if (!h) break;
    free.delete(h);
    const gap = t - h.seen,
      d = distance(h);
    const fresh = gap > 190 || d > Math.hypot(innerWidth, innerHeight) * 0.55;
    const alpha = fresh
      ? 1
      : approach(h, x, y, t, gap, 1 - Math.exp(-gap / (d > 22 ? 10 : 40)));
    const from = { x: h.x, y: h.y },
      prev = h.pose;
    h.x += (x - h.x) * alpha;
    h.y += (y - h.y) * alpha;
    h.seen = t;
    h.pose = shape;
    if (fresh || shape !== prev) {
      h.trail = [];
      from.x = h.x;
      from.y = h.y;
    }
    h.speed =
      (Math.hypot(h.x - from.x, h.y - from.y) * 1000) /
      Math.max(1, gap) /
      innerHeight;
    if (fresh || shape !== prev) {
      h.changed = t;
      h.count = 0;
    }
    if (h.speed > 1.35 && t > h.whoosh) {
      swish();
      h.whoosh = t + 225;
    }
    h.trail.push({ x: h.x, y: h.y, t });
    if (passive || shape < 0) continue;
    const dx = h.x - from.x,
      dy = h.y - from.y,
      angle = Math.atan2(dy, dx);
    const regular = !matrix && phase < 0 && !frenzy(t, start);
    const reach = regular && combo >= 5 ? 1.38 : 1.16;
    const targets = field
      .filter(
        (b) =>
          b.live &&
          !isFinite(b.pop) &&
          b.y >= innerHeight * 0.13 &&
          b.y <= innerHeight * 0.95 &&
          sweep(from, h, b) <= (matrix ? b.r * 0.9 : b.r * reach + 12),
      )
      .sort((a, b) => (a.x - b.x) * dx + (a.y - b.y) * dy);

    const matches = targets.filter((b) => b.pose === targetFor[shape]);
    if (
      !matches.length &&
      targets.length &&
      t - targets[0].miss > 700 &&
      h.speed > 0.32
    ) {
      targets[0].miss = t;
      targets[0].wobble = 0.24;
      swish(true);
    }
    if (
      t - h.strike > 245 ||
      h.speed < 0.22 ||
      Math.cos(angle - h.direction) < 0.35
    )
      h.count = 0;
    for (const b of matches) {
      h.count++;
      h.strike = t;
      h.direction = angle;
      if (!start) liftGroove();
      start ||= t;
      combo = t - hit < 1550 ? combo + 1 : 1;
      hit = t;
      total++;
      best = Math.max(best, combo);
      const hot = frenzy(t, start);
      if (regular && !b.dj) {
        if (total === 1) {
          firstPopUntil = t + 620;
          shout("POP!", t);
        }
        if (combo >= 3)
          for (const f of field)
            if (f.live && Math.hypot(f.x - b.x, f.y - b.y) < b.r * 5)
              f.panicUntil = t + 640;
        if (combo === 10) {
          cascade = t + 250;
          freeze = cascade;
        }
        if (combo === 15 && sound) unstoppable();
      }
      if (b.dj) {
        const mode = b.shades ? "matrix" : "disco";
        points += 100 + 25 * Math.min(4, combo - 1);
        openPortal(b, t);
        fadeGroove(mode);
        if (!b.shades) transitionSound(false);
        showIntro(mode, t, audio, sound, strike, 460);
        return;
      }
      const result = hot ? reward(t, h, b) : undefined;
      if (!hot && h.count >= 2)
        shout("×" + h.count + " " + ["SMASH!", "SQUISH!", "SLICE!"][shape], t);
      else if (!hot && (combo === 3 || combo === 6))
        shout(combo === 3 ? "NICE!" : "AWESOME!", t);
      const strong =
        !!result?.duo || !!result?.milestone || h.count >= 3 || combo % 5 === 0;
      const delay = Math.min(n * 35, 140);
      b.pop = t + delay;
      if (matrix) fire(h, b.pop + burstMs);
      b.angle = angle;
      b.power =
        (regular && combo >= 5 ? 0.24 : 0) +
        (strong ? 1.4 : 1) +
        (hot ? 0.2 : 0);
      freeze = Math.max(freeze, b.pop + (strong ? 86 : 32));
      shakeAngle = angle;
      shakeAt = b.pop;
      if (b.color === cocoa) splat(b, b.pop + burstMs);
      pop(Math.min(5, n++), b.color === cocoa, shape, delay, strong);
      if (!reduced && !hot) {
        const badge = el(combo >= 2 ? "title" : "score");
        badge.getAnimations().forEach((a) => a.cancel());
        badge.animate(
          [
            { scale: ".91" },
            { scale: combo % 5 === 0 ? "1.35" : "1.15", offset: 0.32 },
            { scale: "1" },
          ],
          { duration: 255, easing: "ease-out" },
        );
      }
      const bonus =
        (100 + 25 * Math.min(4, combo - 1)) * (hot ? multiplier(t) : 1) +
        (result?.duo ? 500 : 0);
      points += bonus;
      effects.push({
        ...b,
        time: b.pop,
        score: bonus,
        chain: combo,
        angle: Math.atan2(h.y - from.y, h.x - from.x),
      });
    }
  }
}
text("clock", demo ? "00:18" : "00:45");
if (demo)
  text(
    "cam",
    feverDemo ? "试玩 FEVER" : matrixDemo ? "试玩 MATRIX" : "试玩 DISCO",
  );
el("cam").onclick = begin;
el("reset").onclick = () => {
  finish();
  text("clock", demo ? "00:18" : "00:45");
  text("score", "0 PTS");
  text("cam", "开始挑战");
  (el("bar").firstElementChild as HTMLElement).style.width = "100%";
};
el("sound").onclick = () => {
  sound = !sound;
  volume(sound);
  introVolume(sound);
  text("sound", sound ? "音效开" : "已静音");
};
el("full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen?.();
addEventListener("pagehide", () => finish());
function tick() {
  const t = performance.now();
  if (active) {
    const transition = advanceIntro(t);
    if (transition === "waiting") {
      try {
        track(t, true);
      } catch {
        finish("识别中断，请重新开始");
      }
      draw(t, active, Infinity, 0, 0);
      ctx.clearRect(0, 0, trail.width, trail.height);
      if (active) transitionFX(ctx, t, true);
      requestAnimationFrame(tick);
      return;
    }
    if (transition) {
      cascade = 0;
      start += transition.elapsed;
      if (transition.mode === "matrix") transitionSound(true);
      effects.length = 0;
      clearMess();
      for (const h of hands) {
        h.count = 0;
      }
      for (const b of field) b.live = false;
      enter(t, transition.mode === "matrix");
    }
    const remaining = start
      ? Math.max(0, duration - (t - start) / 1000)
      : duration;
    const fever = frenzy(t, start);
    if (cascade && t >= cascade) {
      cascade = 0;
      if (!fever && remaining > 0) {
        let n = 0;
        for (const b of field) {
          if (
            !b.live ||
            b.dj ||
            isFinite(b.pop) ||
            b.color === cocoa ||
            b.y < innerHeight * 0.13 ||
            b.y > innerHeight * 0.95
          )
            continue;
          const delay = n++ * 18;
          b.pop = t + delay;
          b.power = 1.42;
          points += 100;
          total++;
          pop(n, false, b.pose, delay, true);
          effects.push({ ...b, time: b.pop, score: 100, chain: 10 });
          if (n === 6) break;
        }
        if (n) shout("CHAIN BURST!", t);
      }
    }
    if (t >= shoutUntil) text("feedback", "");
    for (const e of effects)
      if (!e.fired && t >= e.time + burstMs) {
        e.fired = true;
        if (fever && e.color === cocoa) prankHit(e, t);
        if (matrix) shot(e.x, e.y, t, e.angle);
        accent(e.lane, e.x, e.y);
        if (!reduced) ripple(e);
      }
    const route = matrix ? "matrix" : phase >= 0 ? "disco" : "normal";
    if (fever && !demo && (matrix || phase >= 0)) bridgeStage();
    if (!fever) charge(route, untilFever(t, start));
    if (remaining > 0 && !schedule(t, start)) {
      if (fever) {
        if (!document.body.classList.contains("fever")) {
          clearMess();
          combo = 0;
          hit = -Infinity;
          if (!demo) {
            release(route, t, true);
            if (route === "matrix") transitionSound(true);
          }
          finaleMusic(remaining);
          text("feedback", "");
        }
        fountains(t, remaining);
      } else flow(t, t < freeze, start, hit);
    }
    if (remaining > 0)
      try {
        track(t);
      } catch {
        finish("识别中断，请重新开始");
        requestAnimationFrame(tick);
        return;
      }
    text("clock", "00:" + String(Math.ceil(remaining)).padStart(2, "0"));
    text("score", points + " PTS");
    if (t - hit > 1550) combo = 0;
    text(
      "mode",
      fever
        ? remaining <= 5
          ? ""
          : "FEVER  •  " + multiplier(t) + "× PTS"
        : matrix
          ? "BULLET TIME"
          : phase >= 0
            ? "DISCO"
            : total + " POPS  •  " + best + " BEST",
    );
    text("title", !fever && combo >= 2 ? combo + "× COMBO" : "");
    text(
      "hint",
      !hands.some((h) => t - h.seen < 200)
        ? "抬手瞄准 · 石头克剪刀 · 剪刀克布 · 布克石头"
        : !start
          ? "划过你能克制的气球"
          : fever
            ? "双手同步 +500 · 每 5 连击开启 4 倍得分"
            : phase >= 0
              ? "石头克剪刀 · 剪刀克布 · 布克石头"
              : "换手势击破气球",
    );
    (el("bar").firstElementChild as HTMLElement).style.width =
      (remaining / duration) * 100 + "%";
    if (!remaining && t - hit >= 930) {
      finish("共爆破 " + total + " 个气球 · 最高 " + best + " 连击");
      text("title", points + " PTS");
      text("mode", "ROUND COMPLETE");
      text("cam", "再来一局");
    }
  }
  draw(t, active, t - shakeAt, combo, shakeAngle);
  paint(t);
  if (active) transitionFX(ctx, t);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
