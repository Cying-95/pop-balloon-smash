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
let audio: AudioContext | undefined,
  sound = true;
function beep(freq: number, duration = 0.12) {
  if (!sound || !audio) return;
  const a = audio,
    o = a.createOscillator(),
    g = a.createGain(),
    t = a.currentTime;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(freq * 0.3, t + duration);
  g.gain.setValueAtTime(0.14, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + duration);
  o.connect(g).connect(a.destination);
  o.start();
  o.stop(t + duration);
}
let secondPose = 0,
  pending = false;
let tracker: HandLandmarker | undefined,
  session = 0,
  lastFrame = -1;
let playing = false,
  usingCamera = false,
  start = 0,
  points = 0,
  combo = 0,
  best = 0,
  round = 0,
  deadline = 0,
  lock = 0,
  hitTime = -1000,
  win = false,
  pose = 0,
  tilt = 0,
  phase = 0,
  power = 0,
  held = 0,
  span = 0;
let targets = [2],
  side = 0,
  stable = "",
  since = 0,
  previous = "",
  message = "",
  success = false;
const now = () => performance.now();
const correct = (n: number) => (n + 1) % 3;
const next = (n: number) => (n + 1 + Math.floor(Math.random() * 2)) % 3;
function challenge(t: number) {
  round++;
  side = 0;
  stable = "";
  since = t;
  const first = round === 1 ? 2 : next(targets[0]);
  targets = phase === 2 ? [first, next(first)] : [first];
  deadline = t + [3600, 2000, 4400, 2400, 8000][phase];
}
function result(ok: boolean, msg: string) {
  const t = now();
  win = ok;
  message = msg;
  hitTime = t;
  lock = t + (ok ? 560 : 440);
  if (ok) {
    combo++;
    best = Math.max(combo, best);
    beep(250 + combo * 38);
    setTimeout(() => beep(115, 0.18), 90);
  } else {
    combo = 0;
    beep(125);
  }
  points += ok
    ? (phase === 4 ? 500 : phase === 2 ? 200 : 100) *
      Math.min(3, 1 + Math.floor(combo / 5))
    : 0;
  if (phase === 4) {
    success = true;
    return;
  }
  pending = true;
}
function answer(n: number) {
  if (!playing || pending || now() < lock || phase === 4) return;
  if (side === 1) secondPose = n;
  else pose = n;
  if (n !== correct(targets[side]))
    return result(false, n === targets[side] ? "平手" : "再试一次");
  if (phase === 2 && side === 0) {
    side = 1;
    beep(480);
    return;
  }
  result(true, phase === 2 ? "SYNC!" : combo >= 4 ? "PERFECT!" : "+100");
}
function stop() {
  pending = false;
  session++;
  playing = false;
  usingCamera = false;
  (video.srcObject as MediaStream | null)?.getTracks().forEach((t) => t.stop());
  video.srcObject = null;
  document.body.classList.remove("play");
  for (const id of ["reset", "keys", "pull"]) el(id).hidden = true;
  el("start").hidden = false;
  text("feedback", "");
}
function home() {
  stop();
  round = 0;
  power = 0;
  win = false;
  hitTime = -1000;
  text("clock", "00:45");
  text("score", "0 PTS");
  text("mode", "ROCK • PAPER • SCISSORS");
  el("title").innerHTML = "SQUISH <em>SHOWDOWN</em>";
  text("hint", "看捏捏出招，用克制它的手势赢下对决");
  el("bar").firstElementChild!.setAttribute("style", "width:100%");
}
async function begin(cam: boolean) {
  home();
  audio ??= new AudioContext();
  void audio.resume();
  const id = session;
  el("start").hidden = true;
  el("reset").hidden = false;
  if (cam) {
    text("hint", "正在准备手势识别，请允许摄像头访问…");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: 640, height: 480 },
        audio: false,
      });
      if (session !== id) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      video.srcObject = stream;
      await video.play();
      const base = new URL("./mediapipe/", location.href).href;
      tracker ??= await HandLandmarker.createFromOptions(
        await FilesetResolver.forVisionTasks(base + "wasm"),
        {
          baseOptions: { modelAssetPath: base + "hand_landmarker.task" },
          runningMode: "VIDEO",
          numHands: 2,
        },
      );
      if (id !== session) return;
    } catch {
      if (id === session) {
        home();
        text("hint", "摄像头或模型不可用，请检查权限，或选择触屏试玩");
      }
      return;
    }
  }
  usingCamera = cam;
  playing = true;
  start = now();
  lastFrame = -1;
  phase = points = combo = best = held = pose = span = tilt = 0;
  lock = 0;
  success = false;
  previous = "";
  pending = false;
  challenge(start);
  document.body.classList.add("play");
  el("keys").hidden = false;
  beep(520);
}
const live = document.createElement("canvas");
live.width = 320;
live.height = 164;
live.id = "live";
document.body.append(live);
const ctx = live.getContext("2d")!;
function trace(hands: Point[][]) {
  ctx.clearRect(0, 0, 320, 164);
  for (const [i, p] of hands.entries()) {
    const scale =
      56 /
      Math.max(0.01, ...p.map((k) => Math.hypot(k.x - p[9].x, k.y - p[9].y)));
    const coords = p.map(
      (k) =>
        [
          160 +
            (hands.length > 1 ? (i ? 76 : -76) : 0) +
            (p[9].x - k.x) * scale,
          79 + (k.y - p[9].y) * scale,
        ] as const,
    );
    ctx.strokeStyle = "#253854";
    ctx.lineWidth = 4;
    ctx.lineJoin = "round";
    for (const path of [
      [0, 1, 2, 3, 4],
      [0, 5, 6, 7, 8],
      [5, 9, 10, 11, 12],
      [9, 13, 14, 15, 16],
      [13, 17, 18, 19, 20],
      [17, 0],
    ]) {
      ctx.beginPath();
      for (const j of path) ctx.lineTo(...coords[j]);
      ctx.stroke();
    }
    for (const xy of coords) {
      ctx.fillStyle = "#00bba9";
      ctx.beginPath();
      ctx.arc(...xy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (!hands.length) {
    ctx.fillStyle = "#253854";
    ctx.font = "bold 27px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("请抬手", 160, 94);
  }
}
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
function track(t: number) {
  if (!tracker || video.currentTime === lastFrame || video.readyState < 2)
    return;
  lastFrame = video.currentTime;
  const hands = tracker
    .detectForVideo(video, t)
    .landmarks.sort((a, b) => b[0].x - a[0].x);
  trace(hands);
  if (hands.length) tilt = (0.5 - hands[0][9].x) * 2;
  if (phase === 4) {
    if (
      hands.length === 2 &&
      hands.every((p) => dist(p[4], p[8]) < dist(p[5], p[17]) * 0.52)
    ) {
      const width = Math.abs(hands[0][8].x - hands[1][8].x);
      if (!span) span = width;
      power = Math.min(1, Math.max(0, (width - span) / 0.24));
      if (power >= 1 && !success) result(true, "POP!");
    } else {
      span = 0;
      if (!held) power = 0;
    }
    return;
  }
  const moves = hands.map(classify);
  const count = phase === 2 ? 2 : 1;
  const key = moves.slice(0, count).join();
  if (moves.length < count || moves.slice(0, count).includes(-1)) {
    stable = "";
    previous = "";
    return;
  }
  if (t < lock) return;
  pose = moves[0];
  secondPose = moves[1] ?? 0;
  if (stable !== key) {
    stable = key;
    since = t;
    return;
  }
  if (t < lock || key === previous || t - since < 170) return;
  previous = key;
  if (phase === 2) {
    const ok = targets.every((n, i) => correct(n) === moves[i]);
    result(ok, ok ? "SYNC!" : "再试一次");
  } else answer(moves[0]);
}
const buttons = Array.from(
  document.querySelectorAll<HTMLButtonElement>("[data-n]"),
);
buttons.forEach((b, i) => (b.onclick = () => answer(i)));
el("cam").onclick = () => begin(true);
el("touch").onclick = () => begin(false);
el("reset").onclick = home;
el("full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen?.();
el("sound").onclick = () => {
  sound = !sound;
  text("sound", sound ? "音效开" : "已静音");
};
el("pull").onpointerdown = (e) => {
  held = now();
  el("pull").setPointerCapture(e.pointerId);
};
function release() {
  if (playing && phase === 4 && !success && held && power > 0.65)
    result(true, "POP!");
  held = 0;
}
el("pull").onpointerup = release;
el("pull").onpointercancel = () => (held = 0);
onkeydown = (e) => {
  if (e.repeat) return;
  if (e.key === "Escape") home();
  if (!playing) return;
  if (["1", "2", "3"].includes(e.key)) answer(+e.key - 1);
  if (e.code === "Space" && phase === 4) {
    e.preventDefault();
    held = now();
  }
};
onkeyup = (e) => {
  if (e.code === "Space") release();
};
function tick() {
  const t = now();
  live.hidden = !playing || !usingCamera;
  const age = t - hitTime,
    elapsed = (t - start) / 1000;
  if (playing && (elapsed >= 45 || (success && age > 850))) {
    stop();
    power = 0;
    text("clock", "00:00");
    text("title", points + " PTS");
    text("mode", "ROUND COMPLETE");
    text(
      "hint",
      "最高连击 " +
        best +
        " 次 · " +
        (success ? "终极爆破成功！" : "再来一局？"),
    );
  }
  if (playing) {
    const step =
      elapsed < 10
        ? 0
        : elapsed < 20
          ? 1
          : elapsed < 32
            ? 2
            : elapsed < 38
              ? 3
              : 4;
    if (pending && t >= lock) {
      pending = false;
      challenge(t);
    }
    if (step !== phase && t >= lock) {
      phase = step;
      challenge(t);
      previous = "";
      beep(720);
    }
    if (usingCamera && !success)
      try {
        track(t);
      } catch {
        home();
        text("hint", "手势识别中断，请重试或用触屏试玩");
        requestAnimationFrame(tick);
        return;
      }
    if (!pending && t > deadline && phase !== 4) result(false, "超时");
    if (held && !success) power = Math.min(1, (t - held) / 950);
    else if (!usingCamera && !success) power = 0;
    const dual = phase === 2,
      boss = phase === 4;
    el("pull").hidden = !boss;
    el("keys").hidden = boss;
    text("clock", "00:" + String(Math.ceil(45 - elapsed)).padStart(2, "0"));
    text("score", points + " PTS");
    text(
      "mode",
      ["WARM UP", "HAND RUSH", "DUAL SYNC", "FINAL RUSH", "POWER PULL"][phase] +
        "  /  " +
        combo +
        "× COMBO",
    );
    text(
      "title",
      dual
        ? "左 " + names[targets[0]] + "   ·   右 " + names[targets[1]]
        : boss
          ? "双手拉开！"
          : names[targets[0]],
    );
    text(
      "hint",
      boss
        ? power > 0.65
          ? "松开爆破！"
          : "双手捏合后向外拉，或按住下方按钮"
        : dual
          ? usingCamera
            ? "双手同时克制左右目标"
            : "依次出招 · 现在克制" + (side ? "右" : "左") + "边"
          : phase === 0
            ? "出「" + names[correct(targets[0])] + "」赢它！"
            : usingCamera
              ? "在镜头前出招"
              : "选择克制捏捏的手势",
    );
    text("feedback", t < lock ? message : dual || boss ? "" : "VS");
    buttons.forEach((b, i) =>
      b.classList.toggle("lit", phase === 0 && i === correct(targets[0])),
    );
    (el("bar").firstElementChild as HTMLElement).style.width =
      100 *
        (boss
          ? power
          : Math.min(1, (deadline - t) / [3600, 2000, 4400, 2400][phase])) +
      "%";
  }
  draw(t, {
    playing,
    index: round % 3,
    dual: playing && phase === 2,
    other: targets[1],
    side,
    secondPose,
    boss: playing && phase === 4,
    target: targets[0],
    pose,
    age: t - hitTime,
    win,
    miss: !win && t - hitTime < 420,
    power,
    tilt,
  });
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
