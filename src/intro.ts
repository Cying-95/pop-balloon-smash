import { reveal, release, resetTransitions } from "./transitions";
const guides = {
  disco: ["DJ MODE", "跟着鼓点，单手左右交替出招"],
  matrix: ["BULLET TIME", "靠近减速 · 出克制手势击破"],
};
type Mode = keyof typeof guides;
const overlay = document.createElement("div");
overlay.id = "ready";
overlay.hidden = true;
overlay.innerHTML =
  '<div class="cueName"></div><div class="cueDigit"></div><div class="cueGuide"></div>';
document.body.append(overlay);
const [name, digit, guide] = overlay.children;
const dial = document.createElement("canvas");
dial.width = dial.height = 800;
overlay.append(dial);
let call: AudioBuffer | undefined, analyser: AnalyserNode | undefined;
const bins = new Uint8Array(256);
export async function loadDJ(a: AudioContext) {
  if (call) return;
  try {
    const response = await fetch(import.meta.env.BASE_URL + "dj-call.wav");
    call = await a.decodeAudioData(await response.arrayBuffer());
  } catch {
    /* Keep the countdown usable without the voice. */
  }
}
const calm = matchMedia("(prefers-reduced-motion: reduce)");
function drawDial(ms: number) {
  const c = dial.getContext("2d")!;
  analyser?.getByteFrequencyData(bins);
  c.clearRect(0, 0, 800, 800);
  c.save();
  c.translate(400, 400);
  const t = calm.matches ? 0 : ms / 1000;
  c.rotate(t * 1.85);
  for (let i = 0; i < 144; i++) {
    c.rotate(Math.PI / 72);
    const level = calm.matches
      ? 0
      : bins[2 + Math.floor(65 * Math.abs(Math.sin((i * Math.PI) / 36)))] / 255;
    c.fillStyle =
      Math.sin(t * 1.85 + ((i + 1) * Math.PI) / 72) < 0 ? "#87eaff" : "#ff72ce";
    c.shadowColor = c.fillStyle;
    c.shadowBlur = 7;
    const len = 9 + 12 * (1 + Math.sin(i * 0.46 + t * 8)) + level * 65;
    c.fillRect(303, -5, len, 10);
  }
  c.restore();
}
let current: { mode: Mode; since: number } | undefined;
let bus: GainNode | undefined;
export function introVolume(on: boolean) {
  if (bus) bus.gain.value = on ? 1 : 0;
}
export function cancelIntro() {
  overlay.getAnimations().forEach((a) => a.cancel());
  current = undefined;
  resetTransitions();
  overlay.style.cssText = "";
  overlay.hidden = true;
  analyser = undefined;
  bins.fill(0);
  bus?.disconnect();
  bus = undefined;
}
export function showIntro(
  mode: Mode,
  t: number,
  a: AudioContext | undefined,
  sound: boolean,
  strike?: AudioBuffer,
  lead = 0,
) {
  if (current) return;
  current = { mode, since: t + lead };
  overlay.className = mode + "Cue";
  name.textContent = guides[mode][0];
  guide.textContent = guides[mode][1];
  digit.textContent = "3";
  overlay.hidden = false;
  reveal(overlay, -lead);
  if (mode === "matrix") drawBullet(0);
  if (!a) return;
  bus = a.createGain();
  bus.connect(a.destination);
  introVolume(sound);
  const base = a.currentTime + lead / 1000;
  if (mode === "disco" && call) {
    const voice = a.createBufferSource();
    voice.buffer = call;
    analyser = a.createAnalyser();
    analyser.fftSize = 512;
    voice.connect(analyser).connect(bus);
    voice.start(base);
  }
  for (let i = 0; i < 3; i++) {
    const at = base + i;
    if (mode === "matrix" && strike) {
      const shot = a.createBufferSource();
      shot.buffer = strike;
      shot.connect(bus);
      shot.start(at + 0.26, 0, 0.73);
      continue;
    }
    const osc = a.createOscillator(),
      gain = a.createGain();
    osc.frequency.value = [620, 780, 980][i];
    if (mode === "matrix") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(560 + i * 160, at);
      osc.frequency.exponentialRampToValueAtTime(65, at + 0.29);
    }
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(
      mode === "disco" && call ? 0.055 : 0.29,
      at + 0.008,
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.35);
    osc.connect(gain).connect(bus);
    osc.start(at);
    osc.stop(at + 0.36);
  }
}
export function advanceIntro(t: number) {
  if (!current) return;
  const elapsed = t - current.since;
  if (elapsed < 3000) {
    reveal(overlay, elapsed);
    if (elapsed < 0) return "waiting";
    const exit = Math.max(0, (elapsed - 2800) / 200);
    overlay.style.opacity = "1";
    if (!calm.matches) {
      overlay.style.transform = "scale(" + (1 + exit ** 3 * 0.55) + ")";
      if (current.mode === "disco") dial.style.rotate = exit * 62 + "deg";
    }
    if (current.mode === "disco") drawDial(elapsed);
    else drawBullet(elapsed);
    const value = String(3 - Math.floor(elapsed / 1000));
    if (digit.textContent !== value) digit.textContent = value;
    return "waiting";
  }
  const mode = current.mode;
  const scale = overlay.style.transform || "scale(1)";
  cancelIntro();
  release(mode, t);
  overlay.hidden = false;
  const fade = overlay.animate(
    [
      { opacity: 1, transform: scale },
      { opacity: 0, transform: calm.matches ? scale : "scale(1.85)" },
    ],
    { duration: 175, easing: "ease-out" },
  );
  fade.onfinish = () => {
    if (!current) overlay.hidden = true;
  };
  return { mode, elapsed };
}

const rain = document.createElement("canvas");
rain.width = 1600;
rain.height = 900;
rain.className = "bulletRain";
overlay.append(rain);

function drawBullet(ms: number) {
  const c = rain.getContext("2d")!;
  const step = Math.floor(ms / 1000),
    u = calm.matches ? 0.52 : ms / 1000 - step;
  const t = u - 0.26,
    time = calm.matches ? 0 : ms / 1000;
  c.clearRect(0, 0, 1600, 900);
  c.save();
  c.font = "bold 18px monospace";
  for (let i = 0; i < 72; i++) {
    const y = (i * 347 + time * (90 + (i % 7) * 36)) % 1420;
    for (let j = 0; j < 26; j++) {
      c.fillStyle = j ? "#13ff89" : "#d3ffed";
      c.globalAlpha = (0.27 + 0.36 * Math.sin(i * 53) ** 2) * (1 - j / 26);
      c.fillText(
        "01F9A37C"[(i * 3 + j + Math.floor(time * 6)) % 8],
        i * 22 + 8,
        y - j * 20,
      );
    }
  }
  c.globalAlpha = 1;
  c.translate(800, 450);
  function disc(radius: number, fill: string | CanvasGradient) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(0, 0, radius, 0, Math.PI * 2);
    c.fill();
  }
  function box(
    w: number,
    y: number,
    h: number,
    r: number,
    fill: string | CanvasGradient,
  ) {
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(-w / 2, y, w, h, r);
    c.fill();
  }
  const metal = c.createLinearGradient(-210, 0, 210, 0);
  [
    "#2fffa1",
    "#14212a",
    "#829fa3",
    "#151e28",
    "#384652",
    "#132331",
    "#abced2",
    "#1b2c33",
    "#40ffad",
  ].forEach((s, i) => metal.addColorStop(i / 8, s));
  const rim = c.createConicGradient(0.2, 0, 0);
  [
    "#617587",
    "#08121c",
    "#93ffe7",
    "#32414c",
    "#fff",
    "#192736",
    "#617587",
  ].forEach((s, i) => rim.addColorStop(i / 6, s));
  const recoil =
    t < 0 || calm.matches
      ? 0
      : Math.sin(Math.min(1, t / 0.29) * Math.PI) * Math.exp(-6 * t);
  c.save();
  c.scale(1 - 0.21 * recoil, 1 - 0.21 * recoil);
  box(206, 110, 500, 40, metal);
  box(146, 112, 500, 32, "#081016");
  box(64, -286, 80, 10, metal);
  box(26, -276, 42, 4, "#6affb2");
  // The barrel projects past the narrow frame, even during recoil.
  box(248, 90, 230, 64, metal);
  box(206, 106, 198, 48, "#09151a");
  c.save();
  c.translate(0, 249);
  disc(44, rim);
  disc(35, "#05110f");
  disc(23, metal);
  c.restore();
  disc(247, "#021310");
  disc(242, rim);
  disc(233, "#101a21");
  disc(219, rim);
  disc(197, "#0e1719");
  for (let i = 0; i < 24; i++) {
    c.rotate(Math.PI / 12);
    box(9, -231, 10, 3, i % 6 === 0 ? "#50ffb8" : "#435159");
  }
  disc(188, rim);
  const bore = c.createRadialGradient(0, -12, 63, 0, 0, 177);
  bore.addColorStop(0, "#000");
  bore.addColorStop(0.68, "#060e13");
  bore.addColorStop(1, "#39484d");
  disc(177, bore);
  for (let i = 0; i < 8; i++) {
    c.rotate(Math.PI / 4);
    c.beginPath();
    c.moveTo(0, -176);
    c.quadraticCurveTo(73, -127, 66, -47);
    c.quadraticCurveTo(76, -123, 41, -171);
    c.fillStyle = "#0009";
    c.fill();
    c.strokeStyle = "#a6e6e625";
    c.stroke();
  }
  c.restore();
  if (t >= 0) {
    const travel = Math.min(1, t / 0.24),
      exit = Math.max(0, (t - 0.59) / 0.15);
    const radius = calm.matches
      ? 195
      : 48 + 108 * (1 - (1 - travel) ** 3) + t * 44 + 485 * exit ** 3;
    if (!calm.matches) {
      for (let i = 0; i < 45; i++) {
        c.rotate((2 * Math.PI) / 45);
        c.globalAlpha = Math.exp(-6 * t);
        c.fillStyle = i % 2 ? "#ffcc67" : "#75ffcb";
        c.fillRect(82 + t * 650, -2, 55 + 170 * Math.sin(i * 78) ** 2, 4);
      }
      const flash = c.createRadialGradient(0, 0, 70, 0, 0, 410);
      flash.addColorStop(0, "white");
      flash.addColorStop(0.45, "#ffb934");
      flash.addColorStop(1, "transparent");
      c.globalAlpha = Math.exp(-11 * t);
      disc(410, flash);
    }
    c.globalAlpha = 1 - exit ** 2;
    c.scale(radius / 200, radius / 200);
    const brass = c.createRadialGradient(-71, -95, 4, 0, 0, 202);
    [
      "#fffacf",
      "#ffcc6c",
      "#b36121",
      "#7c300d",
      "#461e0a",
      "#db8533",
      "#fff4bb",
    ].forEach((s, i) => brass.addColorStop(i / 6, s));
    disc(200, brass);
    disc(176, "#552808");
    disc(172, brass);
    c.font = "1000 268px system-ui";
    c.textAlign = "center";
    c.textBaseline = "middle";
    const n = String(3 - step);
    c.fillStyle = "#ffdf90";
    c.fillText(n, 0, -4);
    c.fillStyle = "#26110b";
    c.fillText(n, 0, -10);
  }
  c.restore();
}
