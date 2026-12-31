let sound = true;
import "./showdown.css";
import { draw, slots } from "./arena";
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
  candidate = -1,
  pose = -1,
  round = 0,
  start = 0,
  last = -1,
  stable = 0,
  hit = -Infinity,
  previous = -1;
const layout = Array.from({ length: slots }, (_, i) => i % 3);
const popped = Array<number>(slots).fill(Infinity);
function deal(t: number) {
  for (let i = slots - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [layout[i], layout[j]] = [layout[j], layout[i]];
  }
  popped.fill(Infinity);
  round = t;
  stable = 0;
  candidate = -1;
}
function remainingShapes() {
  return [...new Set(layout.filter((_, i) => popped[i] === Infinity))];
}
let noise: AudioBuffer | undefined;
function pop(i: number) {
  if (!audio || !sound) return;
  const a = audio,
    t = a.currentTime + i * 0.076;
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
  output(crack, t + 0.094, 0.23, 0.075);
  const bass = a.createOscillator();
  bass.frequency.setValueAtTime(370 + 90 * i, t + 0.09);
  bass.frequency.exponentialRampToValueAtTime(52, t + 0.21);
  output(bass, t + 0.09, 0.32, 0.21);
  const snap = a.createOscillator();
  snap.frequency.setValueAtTime(650 + 110 * i + (combo % 5) * 36, t + 0.13);
  snap.frequency.exponentialRampToValueAtTime(1180 + i * 135, t + 0.19);
  output(snap, t + 0.13, 0.08, 0.14);
}
function finish(msg = "照着气球比手势，一次爆一串") {
  session++;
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
    points = combo = stable = start = 0;
    deal(performance.now());
    hit = -Infinity;
    pose = last = -1;
    previous = -1;
    document.body.classList.add("play");
    el("notice").hidden = true;
  } catch {
    if (id === session) finish("手势识别未就绪，请检查设备及浏览器权限后重试");
  }
}
function track(t: number) {
  if (!model || video.readyState < 2 || last === video.currentTime) return;
  last = video.currentTime;
  const moves: number[] = model
    .detectForVideo(video, t)
    .landmarks.map(classify);
  const choices = remainingShapes();
  const pick = moves.find((m) => m !== previous && choices.includes(m));
  pose = pick ?? moves.find((m) => m >= 0) ?? -1;
  if (pick === undefined) {
    stable = 0;
    candidate = -1;
    return;
  }
  if (candidate !== pick) {
    candidate = pick;
    stable = t;
    return;
  }
  if (t - stable < 125 || t - round < 300) return;
  start ||= t;
  hit = t;
  previous = pick;
  combo++;
  let count = 0;
  layout.forEach((m, i) => {
    if (m !== pick || popped[i] !== Infinity) return;
    popped[i] = t + count * 76;
    pop(count++);
  });
  const bonus = count * 100;
  points += bonus;
  el("feedback")
    .getAnimations()
    .forEach((a) => a.cancel());
  text("feedback", "+" + bonus);
  el("feedback").animate(
    [
      { opacity: 0, scale: ".45" },
      { opacity: 1, scale: "1.22", offset: 0.24 },
      { opacity: 1, scale: "1", offset: 0.62 },
      { opacity: 0, translate: "0 -65px" },
    ],
    { duration: 850, fill: "forwards" },
  );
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
    if (remaining > 0 && !remainingShapes().length && t - hit >= 930) deal(t);
    if (remaining > 0 && t - hit > 300)
      try {
        track(t);
      } catch {
        finish("识别中断，请重新开始");
        requestAnimationFrame(tick);
        return;
      }
    text("clock", "00:" + String(Math.ceil(remaining)).padStart(2, "0"));
    text("score", points + " PTS");
    const available = remainingShapes();
    text("mode", combo + "× COMBO  •  " + points / 100 + " POPS");
    text(
      "title",
      !available.length
        ? "ALL CLEAR!"
        : !start
          ? "任选手势"
          : available.length === 3
            ? "换个手势"
            : available.map((n) => names[n]).join("  /  "),
    );
    text(
      "hint",
      !start
        ? "比出相同手势，首串爆破后开始计时"
        : !available.length
          ? "全消！下一波来了"
          : available.length === 3
            ? "换一个手势开始新一波"
            : "换手势引爆剩下的气球",
    );
    (el("bar").firstElementChild as HTMLElement).style.width =
      (remaining / 45) * 100 + "%";
    if (!remaining && t - hit >= 930) {
      finish("共爆破 " + points / 100 + " 个气球 · " + combo + " 次连击");
      text("title", points + " PTS");
      text("mode", "ROUND COMPLETE");
      text("cam", "再来一局");
    }
  }
  draw(t, active, layout, t - hit, pose, popped, round);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
