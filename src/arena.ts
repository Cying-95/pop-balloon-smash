import * as T from "three";
const canvas = document.querySelector("canvas")!;
const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-6, 6, 4, -4, 0.1, 60);
camera.position.z = 20;
const light = new T.DirectionalLight(0xfff7f0, 1.55);
light.position.set(-4, 7, 4);
const rim = new T.DirectionalLight(0xfff1e1, 3);
rim.position.set(3, 5, -3);
scene.add(new T.HemisphereLight(0xfffaff, 0xfff1f4, 2.35), light, rim);
function group(p: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  p.add(g);
  return g;
}
const geometry = new T.SphereGeometry(1, 36, 24);
const mats = new Map<string, T.MeshStandardMaterial>();
const graphite = "#26324a",
  ivory = "#fff6e6",
  ink = "#301d2c",
  orange = "#ff711f";
function ball(
  p: T.Object3D,
  c: string,
  x: number,
  y: number,
  z: number,
  a: number,
  b = a,
  d = a,
  angle = 0,
) {
  if (!mats.has(c)) {
    const m = new T.MeshStandardMaterial({
      color: c,
      roughness: c === graphite ? 0.36 : 0.78,
    });
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        "#include <dithering_fragment>",
        "gl_FragColor.rgb += (rand(gl_FragCoord.xy)-0.5)*0.041;",
      );
    };
    mats.set(c, m);
  }
  const o = new T.Mesh(geometry, mats.get(c));
  p.add(o);
  o.position.set(x, y, z);
  o.scale.set(a, b, d);
  o.rotation.z = angle;
  return o;
}
function hand(parent: T.Group, c: string, pose: number, robot = false) {
  const h = group(parent);
  ball(h, robot ? graphite : c, 0, 0, 0, 0.54, 0.52, 0.34);
  if (robot) {
    ball(h, ivory, 0, -0.04, 0.14, 0.49, 0.45, 0.24);
    ball(h, graphite, 0, -0.52, 0, 0.36, 0.27, 0.28);
    ball(h, "#28dacf", 0, -0.62, 0, 0.4, 0.13, 0.31);
    for (const [top, bottom, length, y, color] of [
      [0.36, 0.44, 2.7, -2.03, ivory],
      [0.39, 0.39, 0.11, -0.72, graphite],
      [0.4, 0.4, 0.035, -0.8, orange],
      [0.42, 0.42, 0.08, -1.58, graphite],
    ] as const) {
      const part = new T.Mesh(
        new T.CylinderGeometry(top, bottom, length, 36),
        mats.get(color) ?? new T.MeshStandardMaterial({ color }),
      );
      part.position.y = y;
      h.add(part);
    }
    ball(h, orange, 0, -1.18, 0.35, 0.044, 0.28, 0.035);
  }
  for (let j = 0; j < 4; j++) {
    const open = pose === 1 || (pose === 2 && j < 2),
      x = (j - 1.5) * 0.26;
    const f = group(h, x, 0.24, 0.1);
    f.rotation.z = open
      ? pose === 2
        ? (0.5 - j) * 0.64
        : (1.5 - j) * 0.22
      : 0;
    const length = [0.84, 0.95, 0.83, 0.65][j];
    if (open) {
      ball(
        f,
        robot ? graphite : c,
        0,
        length * 0.37,
        0,
        0.153,
        length * 0.64,
        0.146,
      );
      if (robot)
        for (let k = 0; k < 3; k++)
          ball(
            f,
            ivory,
            0,
            ((k + 0.32) * length) / 3,
            0.054,
            0.13,
            length * 0.18,
            0.126,
          );
    } else {
      ball(f, robot ? graphite : c, 0, 0.05, 0.19, 0.155, 0.245, 0.181);
      if (robot) {
        ball(f, ivory, 0, 0.12, 0.25, 0.133, 0.174, 0.146);
        ball(f, ivory, 0, -0.11, 0.29, 0.126, 0.121, 0.115);
      }
    }
  }
  if (pose === 1) ball(h, c, -0.55, 0.04, 0.05, 0.17, 0.41, 0.19, 0.93);
  else ball(h, c, -0.16, -0.07, 0.43, 0.155, 0.365, 0.166, 1.33);
  return h;
}
const colors = ["#ffde98", "#9fe4eb", "#ffb5c8", "#c6b9f7", "#acf0cd"];
function balloon(color: string, pose: number) {
  const g = group(scene);
  const skin = new T.MeshStandardMaterial({
    color,
    roughness: 0.43,
    emissive: color,
    emissiveIntensity: 0.12,
  });
  function puff(
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    d: number,
    r = 0,
  ) {
    const m = ball(g, color, x, y, z, a, b, d, r);
    m.material = skin;
    return m;
  }
  puff(0, -0.23, 0, 0.84, 0.82, 0.66);
  if (pose === 0) {
    for (let j = 0; j < 4; j++)
      puff(
        (j - 1.5) * 0.37,
        0.31 - Math.abs(1.5 - j) * 0.06,
        0.28,
        0.232,
        0.37,
        0.29,
      );
    puff(-0.39, 0.04, 0.51, 0.44, 0.195, 0.2, 0.28);
  } else {
    for (let j = 0; j < 4; j++) {
      const raised = pose === 1 || j < 2;
      const x = pose === 1 ? (j - 1.5) * 0.38 : (j - 1) * 0.39;
      if (raised)
        puff(
          x,
          pose === 1 ? [0.65, 0.75, 0.68, 0.53][j] : 0.78,
          0.01,
          0.21,
          pose === 1 ? 0.62 : 0.78,
          0.23,
          pose === 1 ? (1.5 - j) * 0.21 : (0.5 - j) * 0.68,
        );
      else puff(x - 0.07, 0.24, 0.345, 0.215, 0.29, 0.27, -0.23);
    }
    if (pose === 1) puff(-0.78, 0.03, 0, 0.24, 0.5, 0.26, 0.86);
    else puff(-0.18, 0.11, 0.52, 0.45, 0.18, 0.21, 0.28);
  }
  const eyes = [-0.221, 0.221].map((x) =>
    ball(g, ink, x, -0.418, 0.62, 0.052, 0.054, 0.04),
  );
  ball(g, ink, 0, -0.46, 0.64, 0.09, 0.021, 0.02);
  const tie = new T.Mesh(new T.ConeGeometry(0.125, 0.19, 16), skin);
  tie.position.y = -1.09;
  g.add(tie);
  const ribbon = new T.CatmullRomCurve3([
    new T.Vector3(0, -1.14, 0),
    new T.Vector3(0.085, -1.32, 0),
    new T.Vector3(-0.055, -1.55, 0),
    new T.Vector3(0.02, -1.72, 0),
  ]);
  g.add(new T.Mesh(new T.TubeGeometry(ribbon, 20, 0.018, 6, false), skin));
  return { g, eyes };
}
export const slots = 12;
const toys = Array.from({ length: slots }, (_, i) =>
  [0, 1, 2].map((n) => balloon(colors[i % colors.length], n)),
);
const bot = group(scene),
  poses = [0, 1, 2].map((n) => hand(bot, ivory, n, true));
const bursts = toys.map((_, i) => {
  const wave = new T.Mesh(
    new T.RingGeometry(0.96, 1, 64),
    new T.MeshBasicMaterial({ color: 0xfffdf2, transparent: true }),
  );
  scene.add(wave);
  const bits = Array.from({ length: 24 }, (_, j) =>
    ball(
      scene,
      [...colors, ivory, orange][(i + j) % 7],
      0,
      0,
      0,
      0.045,
      0.115,
      0.034,
    ),
  );
  return { wave, bits };
});
export function draw(
  t: number,
  active: boolean,
  layout: number[],
  age: number,
  pose: number,
  popped: number[],
  round: number,
) {
  const w = innerWidth,
    h = innerHeight,
    height = (12 * h) / w;
  if (
    canvas.clientWidth !== w ||
    canvas.clientHeight !== h ||
    canvas.width !== Math.floor(w * renderer.getPixelRatio()) ||
    canvas.height !== Math.floor(h * renderer.getPixelRatio())
  ) {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    renderer.setSize(w, h, false);
  }
  const phone = w < h,
    hit = age >= 0 && age < 800;
  camera.top = height / 2;
  camera.bottom = -height / 2;
  camera.updateProjectionMatrix();
  camera.position.x =
    hit && age > 130
      ? 0.06 * Math.sin(age * 0.16) * Math.exp(-(age - 130) / 115)
      : 0;
  const columns = phone ? 3 : 6,
    rows = slots / columns;
  const cell = (height * 0.59) / rows;
  toys.forEach((variants, i) => {
    const visible = active || i < 3,
      p = active ? layout[i] : [0, 2, 1][i];
    const elapsed = active ? t - popped[i] : -Infinity;
    const burst = elapsed >= 155;
    const main = i === 0;
    const scale = active
      ? Math.min(5.2 / columns, cell * 0.34) * (1 + 0.05 * Math.sin(i * 7))
      : Math.min(1.55, height * 0.138);
    const x = active
      ? (((i % columns) + 0.5) / columns - 0.5) * 11.55 +
        0.13 * Math.sin(t * 0.0015 + i * 5)
      : (i - 1) * 3.56;
    const y =
      (active
        ? height * 0.26 -
          cell * (Math.floor(i / columns) + 0.5) +
          (p === 0 ? 0.3 : 0) * scale
        : -height * 0.047) +
      Math.sin(t * 0.0026 + i * 4) * scale * 0.115;
    variants.forEach(({ g, eyes }, j) => {
      g.visible = visible && j === p && !burst;
      if (!g.visible) return;
      g.position.set(x, y, main ? 0 : -1);
      const squeeze =
        active && elapsed > 0
          ? Math.sin(Math.min(1, elapsed / 175) * Math.PI)
          : 0;
      const enter = active ? Math.min(1, (t - round) / 260) : 1;
      g.scale.setScalar(
        scale * (0.55 + 0.45 * enter + 0.14 * Math.sin(enter * Math.PI)),
      );
      g.scale.y *= 1 - 0.29 * squeeze;
      g.scale.x *= 1 + 0.23 * squeeze;
      g.rotation.z = 0.095 * Math.sin(t * 0.002 + i);
      eyes.forEach(
        (e) =>
          (e.scale.y =
            squeeze > 0.5 || (t + 800 * i) % 3500 < 120 ? 0.009 : 0.054),
      );
    });
    const { wave, bits } = bursts[i];
    const u = (elapsed - 155) / 530;
    wave.visible = visible && burst && u < 1;
    if (wave.visible) {
      wave.position.set(x, y, 2);
      wave.scale.setScalar(scale * (0.35 + u * 1.95));
      wave.material.opacity = (1 - u) ** 2;
    }
    bits.forEach((b, k) => {
      b.visible = wave.visible;
      if (!b.visible) return;
      const a = k * 2.4 + i,
        r = (1 - (1 - u) ** 3) * scale * (0.72 + (k % 9) * 0.23);
      b.position.set(x + Math.cos(a) * r, y + Math.sin(a) * r - u * u * 1.6, 3);
      b.rotation.set(k + u * 9, a, u * 12 + k);
      b.scale.set(0.062, 0.135, 0.04).multiplyScalar((1 - u * u) * scale);
    });
  });
  bot.visible = active && pose >= 0;
  poses.forEach((o, i) => (o.visible = i === pose));
  bot.rotation.z = 0.8;
  const reach = hit ? Math.max(0, 1 - Math.abs(age - 135) / 180) : 0;
  bot.position.set(
    4.85 - reach * 1.35,
    -height * 0.395 + reach * height * 0.1,
    4,
  );
  bot.scale.setScalar(Math.min(0.87, height * 0.086));
  renderer.render(scene, camera);
}
