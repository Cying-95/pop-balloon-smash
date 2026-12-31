import { cocoa } from "./flow";
import { splat, paintMess, clearMess } from "./mess";
import { targetFor } from "./flow";
let sound = true;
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
  feverUntil = 0,
  freeze = 0;
import { field, flow, hands, resetFlow, sweep, type Bubble } from "./flow";
const trail = document.createElement("canvas");
document.querySelector("#stage")!.after(trail);
const ctx = trail.getContext("2d")!;
const effects: (Bubble & {
  time: number;
  score: number;
  angle: number;
  chain: number;
})[] = [];
function paint(t: number) {
  if (trail.width !== innerWidth || trail.height !== innerHeight) {
    trail.width = innerWidth;
    trail.height = innerHeight;
  }
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  if (!active) return;
  paintMess(ctx, t);
  ctx.lineCap = "round";
  for (const h of hands) {
    h.trail = h.trail.filter((v) => t - v.t < 195);
    const color = ["#ff8051", "#18afa1", "#8f69ff"][h.pose] || "#596586";
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    for (let j = 1; j < h.trail.length; j++) {
      const a = h.trail[j - 1],
        b = h.trail[j];
      ctx.lineWidth = 15 * (1 - (t - b.t) / 200);
      ctx.strokeStyle = color;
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
    ctx.fillStyle = "#19284a";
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
    if (u < 0.34) {
      ctx.save();
      ctx.rotate(e.angle);
      ctx.lineWidth = (1 - u * 2.9) * 10;
      ctx.strokeStyle = "white";
      ctx.shadowBlur = 16;
      ctx.shadowColor = "#ff9c38";
      ctx.beginPath();
      ctx.moveTo(-e.r * 1.6, 0);
      ctx.lineTo(e.r * 1.6, 0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.translate(0, -u * 74);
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
  while (effects.length && t - effects[0].time > 680) effects.shift();
}
let noise: AudioBuffer | undefined;
function pop(i: number) {
  if (!audio || !sound) return;
  const a = audio,
    t = a.currentTime + i * 0.028;
  if (!noise) {
    noise = a.createBuffer(1, Math.floor(a.sampleRate * 0.14), a.sampleRate);
    const data = noise.getChannelData(0);
    for (let n = 0; n < data.length; n++) data[n] = Math.random() * 2 - 1;
  }
  const output = (
    node: AudioScheduledSourceNode,
    when: number,
    vol: number,
    length: number,
  ) => {
    const gain = a.createGain();
    gain.gain.setValueAtTime(vol, when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
    node.connect(gain).connect(a.destination);
    node.start(when);
    node.stop(when + length);
  };
  const crack = a.createBufferSource();
  crack.buffer = noise;
  crack.playbackRate.value = 0.9 + i * 0.1;
  output(crack, t + 0.022, 0.23, 0.075);
  const bass = a.createOscillator();
  bass.frequency.setValueAtTime(370 + 90 * i, t + 0.016);
  bass.frequency.exponentialRampToValueAtTime(52, t + 0.21);
  output(bass, t + 0.016, 0.23, 0.21);
  const snap = a.createOscillator();
  snap.frequency.setValueAtTime(650 + 110 * i + (combo % 5) * 36, t + 0.055);
  snap.frequency.exponentialRampToValueAtTime(1180 + i * 135, t + 0.19);
  output(snap, t + 0.055, 0.08, 0.14);
}
function finish(msg = "石头克剪刀 · 剪刀克布 · 布克石头") {
  session++;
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
  el("cam").hidden = true;
  el("reset").hidden = false;
  text("hint", "正在准备手势识别…");
  try {
    if (window.AudioContext) {
      audio ??= new AudioContext();
      void audio.resume();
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
    if (id !== session) return;
    active = true;
    points = combo = best = total = feverUntil = freeze = start = 0;
    last = -1;
    hit = -Infinity;
    resetFlow(performance.now());
    effects.length = 0;
    document.body.classList.add("play");
    el("notice").hidden = true;
  } catch {
    if (id === session) finish("手势识别未就绪，请检查设备及浏览器权限后重试");
  }
}
function track(t: number) {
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
    const alpha = fresh ? 1 : 1 - Math.exp(-gap / (d > 22 ? 10 : 40));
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
    h.trail.push({ x: h.x, y: h.y, t });
    if (shape < 0) continue;
    for (const b of field) {
      if (
        !b.live ||
        b.pose !== targetFor[shape] ||
        isFinite(b.pop) ||
        b.y < innerHeight * 0.13 ||
        b.y > innerHeight * 0.95
      )
        continue;
      if (sweep(from, h, b) > b.r * 1.16 + 12) continue;
      start ||= t;
      combo = t - hit < 1550 ? combo + 1 : 1;
      hit = t;
      total++;
      best = Math.max(best, combo);
      if (combo % 5 === 0) feverUntil = t + 3400;
      freeze = t + (combo >= 3 ? 65 : 36);
      b.pop = t;
      if (b.color === cocoa) splat(b, t + 65);
      pop(Math.min(5, n++));
      const bonus =
        (100 + 25 * Math.min(4, combo - 1)) * (t < feverUntil ? 2 : 1);
      points += bonus;
      effects.push({
        ...b,
        time: t,
        score: bonus,
        chain: combo,
        angle: Math.atan2(h.y - from.y, h.x - from.x),
      });
      for (const f of field) {
        const dx = f.x - b.x,
          dy = f.y - b.y,
          len = Math.hypot(dx, dy);
        if (f.live && len > 0 && len < b.r * 3.2)
          f.vx += (dx / len) * b.r * 1.45;
      }
    }
  }
}
el("cam").onclick = begin;
el("reset").onclick = () => {
  finish();
  text("clock", "00:45");
  text("score", "0 PTS");
  text("cam", "开始挑战");
  (el("bar").firstElementChild as HTMLElement).style.width = "100%";
};
el("sound").onclick = () => {
  sound = !sound;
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
    const remaining = start ? Math.max(0, 45 - (t - start) / 1000) : 45;
    const fever = t < feverUntil || remaining <= 8;
    if (remaining > 0) flow(t, t < freeze, fever);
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
    text("mode", total + " POPS  •  " + best + " BEST");
    text(
      "title",
      combo >= 2
        ? (fever ? "FEVER  " : "") + combo + "× COMBO"
        : fever
          ? "FEVER"
          : "",
    );
    text(
      "hint",
      !hands.some((h) => t - h.seen < 200)
        ? "抬手瞄准 · 石头克剪刀 · 剪刀克布 · 布克石头"
        : !start
          ? "划过你能克制的气球"
          : "换手势切不同气球 · 连切 5 个触发双倍",
    );
    (el("bar").firstElementChild as HTMLElement).style.width =
      (remaining / 45) * 100 + "%";
    if (!remaining && t - hit >= 930) {
      finish("共爆破 " + total + " 个气球 · 最高 " + best + " 连击");
      text("title", points + " PTS");
      text("mode", "ROUND COMPLETE");
      text("cam", "再来一局");
    }
  }
  draw(t, active, t - hit);
  paint(t);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
