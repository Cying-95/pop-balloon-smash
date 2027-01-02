const guides = {
  disco: ["DISCO", "跟着鼓点，单手左右交替出招"],
  matrix: ["MATRIX", "靠近气球触发慢动作，出克制手势击破"],
  fever: ["FEVER", "双手同时击破有奖励，每 5 连击得 4 倍分"],
};
type Mode = keyof typeof guides;
const overlay = document.createElement("div");
overlay.id = "ready";
overlay.hidden = true;
overlay.innerHTML =
  '<div class="cueName"></div><div class="cueDigit"></div><div class="cueGuide"></div>';
document.body.append(overlay);
const [name, digit, guide] = overlay.children;
let current: { mode: Mode; since: number } | undefined;
let bus: GainNode | undefined;
export function introVolume(on: boolean) {
  if (bus) bus.gain.value = on ? 1 : 0;
}
export function cancelIntro() {
  current = undefined;
  overlay.hidden = true;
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
  if (!a) return;
  bus = a.createGain();
  bus.connect(a.destination);
  introVolume(sound);
  const base = a.currentTime;
  for (let i = 0; i < 3; i++) {
    const at = base + i;
    const osc = a.createOscillator(),
      gain = a.createGain();
    osc.frequency.value = [620, 780, 980][i];
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.29, at + 0.008);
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
    const value = String(3 - Math.floor(elapsed / 1000));
    if (digit.textContent !== value) digit.textContent = value;
    return "waiting";
  }
  const mode = current.mode;
  cancelIntro();
  return { mode, elapsed };
}
