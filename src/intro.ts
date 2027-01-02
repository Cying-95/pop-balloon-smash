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
  current = undefined;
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
) {
  if (current) return;
  current = { mode, since: t };
  overlay.className = mode + "Cue";
  name.textContent = guides[mode][0];
  guide.textContent = guides[mode][1];
  digit.textContent = "3";
  overlay.hidden = false;
  if (mode === "matrix") drawBullet(0);
  if (!a) return;
  bus = a.createGain();
  bus.connect(a.destination);
  introVolume(sound);
  const base = a.currentTime;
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
    if (current.mode === "disco") drawDial(elapsed);
    else drawBullet(elapsed);
    const value = String(3 - Math.floor(elapsed / 1000));
    if (digit.textContent !== value) digit.textContent = value;
    return "waiting";
  }
  const mode = current.mode;
  cancelIntro();
  return { mode, elapsed };
}

const rain = document.createElement("canvas");
rain.width = 1600;
rain.height = 900;
rain.className = "bulletRain";
overlay.append(rain);

function drawBullet(ms: number) {
  const c = rain.getContext("2d")!;
  const step = Math.floor(ms / 1000);
  const u = calm.matches ? 0.48 : ms / 1000 - step;
  // Slow the projectile and code together in the centre of each pass.
  const progress = 0.5 + 0.32 * (u - 0.5) + 0.34 * (2 * u - 1) ** 5;
  const time = calm.matches ? 0 : step + progress;
  c.clearRect(0, 0, 1600, 900);
  c.save();
  c.font = "bold 16px monospace";
  for (let i = 0; i < 34; i++) {
    const x = 526 + i * 16;
    const y = (i * 353 + time * (360 + (i % 7) * 50)) % 850;
    for (let j = 0; j < 15; j++) {
      const py = y - j * 18;
      if (Math.hypot(x - 800, py - 405) > 292) continue;
      c.fillStyle = j ? "#25ff85" : "#baffcd";
      c.globalAlpha = 0.42 * (1 - j / 15);
      c.fillText("01F9A37C"[(i * 3 + j + Math.floor(time * 9)) % 8], x, py);
    }
  }
  c.translate(800, 612);
  if (step === 1) c.scale(-1, 1);
  c.translate((progress - 0.5) * 1850, 0);
  const trail = c.createLinearGradient(-580, 0, 0, 0);
  trail.addColorStop(0, "transparent");
  trail.addColorStop(1, "#abffcf");
  c.strokeStyle = trail;
  c.globalAlpha = 0.85;
  c.lineWidth = 3;
  c.shadowBlur = 12;
  c.shadowColor = "#00ff89";
  for (let k = 1; k <= 10; k++) {
    c.beginPath();
    c.ellipse(-k * 48, 0, 5 + k, 15 + k * 3, 0, 0, Math.PI * 2);
    c.stroke();
  }
  c.fillStyle = trail;
  c.fillRect(-580, -2, 580, 4);
  const gold = c.createLinearGradient(0, -15, 0, 15);
  ["#62310a", "#ffdf89", "#fffbd4", "#c88432", "#48210a", "#ffcf77"].forEach(
    (color, i) => gold.addColorStop(i / 5, color),
  );
  c.globalAlpha = 1;
  c.fillStyle = gold;
  c.beginPath();
  c.moveTo(-8, -15);
  c.lineTo(32, -15);
  c.quadraticCurveTo(88, 0, 32, 15);
  c.lineTo(-8, 15);
  c.closePath();
  c.fill();
  c.fillStyle = "#421c09";
  c.fillRect(0, -15, 3, 30);
  c.restore();
}
