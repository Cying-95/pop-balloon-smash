import * as T from "three";
const canvas = document.querySelector("canvas")!;
const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-6, 6, 4, -4, 0.1, 60);
camera.position.z = 20;
const light = new T.DirectionalLight(0xfff4e6, 2.05);
light.position.set(-4, 7, 4);
const rim = new T.DirectionalLight(0xfff1e1, 3);
rim.position.set(3, 5, -3);
scene.add(new T.HemisphereLight(0xfffaff, 0xffc6bb, 1.64), light, rim);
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
const colors = ["#ffb748", "#ff7972", "#52cec9"];
function toy(c: string, i: number) {
  const root = group(scene),
    body = group(root);
  const skin = ball(body, c, 0, 0, 0, 1, 1.04, 0.96);
  const def = skin.geometry.clone();
  skin.geometry = def;
  for (const s of [-1, 1]) {
    ball(body, c, s * 0.38, -0.95, 0, 0.23, 0.19, 0.28, s * 0.22);
    if (i !== 1) {
      ball(
        body,
        c,
        s * 0.57,
        0.81,
        -0.06,
        0.24,
        i === 2 ? 0.34 : 0.25,
        0.2,
        -s * 0.36,
      );
      ball(body, ivory, s * 0.57, 0.81, 0.075, 0.154, 0.17, 0.09);
    }
  }
  if (i === 1) {
    const hat = group(body, -0.25, 0.95, 0);
    hat.rotation.z = 0.28;
    ball(hat, ivory, 0, 0, 0, 0.67, 0.202, 0.55);
    ball(hat, ivory, 0, 0.2, 0, 0.055, 0.098, 0.055);
  }
  const eyes = [-1, 1].map((s) =>
    ball(body, ink, s * 0.245, 0.085, 0.935, 0.052, 0.058, 0.046),
  );
  const mouth = ball(body, ink, 0, 0.007, 0.957, 0.097, 0.022, 0.021);
  ball(body, c, -0.76, -0.23, 0.56, 0.17, 0.32, 0.166, 0.75);
  ball(body, c, 0.92, -0.05, 0.11, 0.44, 0.19, 0.235, 0.55);
  const arm = group(body, 1.36, 0.32, 0.54);
  const hands = [0, 1, 2].map((n) => hand(arm, c, n));
  arm.scale.setScalar(0.81);
  return { root, body, eyes, mouth, hands, arm, def };
}
const toys = colors.map(toy),
  bot = group(scene),
  gloves = [0, 1, 2].map((n) => hand(bot, ivory, n, true));
const second = group(scene),
  secondGloves = [0, 1, 2].map((n) => hand(second, ivory, n, true));
const particles = Array.from({ length: 48 }, (_, i) =>
  ball(scene, [...colors, ivory][i % 4], 0, 0, 0, 0.045, 0.09, 0.044),
);
const shadows = toys.map(() => {
  const e = document.createElement("div");
  e.style.cssText =
    "position:absolute;top:78%;height:5%;background:radial-gradient(ellipse,#83413855,transparent 69%);transform:translate(-50%,-50%)";
  canvas.before(e);
  return e;
});
export type Frame = {
  playing: boolean;
  index: number;
  target: number;
  pose: number;
  age: number;
  win: boolean;
  miss: boolean;
  power: number;
  tilt: number;
  dual: boolean;
  other: number;
  secondPose: number;
  boss: boolean;
  side: number;
};
export function draw(t: number, v: Frame) {
  const w = innerWidth,
    h = innerHeight,
    ratio = w / h;
  if (
    canvas.width !== Math.floor(w * renderer.getPixelRatio()) ||
    canvas.height !== Math.floor(h * renderer.getPixelRatio())
  ) {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    renderer.setSize(w, h, false);
  }
  const width = 12,
    height = width / ratio;
  Object.assign(camera, {
    left: -6,
    right: 6,
    top: height / 2,
    bottom: -height / 2,
  });
  camera.updateProjectionMatrix();
  const hit = v.win ? Math.max(0, 1 - v.age / 500) : 0,
    press = Math.sin(hit * Math.PI);
  const scale = Math.min(1.53, height * 0.19),
    home = Math.min(1.03, height * 0.154);
  toys.forEach(({ root, body, hands, arm, eyes, mouth, def }, i) => {
    const right = i === (v.index + 1) % 3;
    root.visible = !v.playing || i === v.index || (v.dual && right);
    const shadow = shadows[i];
    shadow.hidden = !root.visible;
    if (!root.visible) return;
    const size = v.dual
      ? scale * 0.84
      : v.boss
        ? scale * 1.16
        : v.playing
          ? scale
          : home;
    const portrait = ratio < 0.8,
      solo = portrait && v.playing && !v.boss && !v.dual;
    const x = solo
      ? -1.36
      : v.boss
        ? -0.42
        : v.dual
          ? right
            ? 2.48
            : -3.49
          : v.playing
            ? -2.94
            : (i - 1) * 3.84 - 0.39;
    const y = solo ? 0.075 : v.playing ? -0.022 : -0.065;
    root.position.set(
      x,
      height * y + Math.sin(t * 0.003 + i * 2) * size * 0.075,
      0,
    );
    shadow.style.left = 50 + (x / 12) * 100 + "%";
    shadow.style.width = size * 19 + "%";
    shadow.style.top =
      50 - y * 100 + (size * (solo ? 160 : 111)) / height + "%";
    root.scale.setScalar(size * (solo ? 1.48 : 1));
    arm.visible = !v.boss;
    const s = press * 0.32 - v.power * 0.63;
    if (v.boss && hit > 0)
      root.scale.multiplyScalar(Math.max(0, (hit - 0.45) * 1.82));
    body.scale.set(1 - s, 1 + s * 0.55, 1 + s * 0.28);
    body.rotation.z =
      Math.sin(t * 0.002 + i) * 0.046 +
      press * 0.22 +
      (v.miss ? 0.13 * Math.sin(v.age * 0.054) : 0);
    const pos = def.attributes.position,
      orig = geometry.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const d = Math.exp(
        -5 * ((orig.getY(k) + 0.08) ** 2 + (orig.getZ(k) - 0.42) ** 2),
      );
      pos.setX(k, orig.getX(k) - Math.max(0, orig.getX(k)) * d * s);
    }
    pos.needsUpdate = true;
    eyes.forEach(
      (e) =>
        (e.scale.y =
          press > 0.65 || (t + i * 900) % 3800 < 100 ? 0.009 : 0.058),
    );
    mouth.scale.y = v.miss ? 0.077 : 0.022;
    hands.forEach(
      (o, j) =>
        (o.visible =
          j ===
          (v.dual && right ? v.other : v.playing ? v.target : [0, 2, 1][i])),
    );
    arm.rotation.z = Math.sin(t * 0.005 + i) * 0.12;
  });
  bot.visible = v.playing;
  second.visible = v.playing && (v.dual || v.boss);
  secondGloves.forEach(
    (o, i) => (o.visible = i === (v.boss ? 0 : v.secondPose)),
  );
  gloves.forEach((o, i) => (o.visible = i === (v.boss ? 0 : v.pose)));
  bot.rotation.z = 0.64 + v.tilt * 0.25;
  bot.rotation.y = -0.2;
  bot.scale.setScalar(scale * 1.07);
  bot.position.set(
    2.9 - press * 4.35,
    Math.sin(t * 0.004) * 0.1 - 0.055 * height + press * 0.35,
    2.7,
  );
  if (ratio < 0.8 && !v.dual && !v.boss) {
    bot.position.set(1.7 - press * 1.8, -height * 0.155 + press * 4, 3);
    bot.scale.setScalar(1.92);
    bot.rotation.z = 0.99;
  }
  if (v.dual || v.boss) {
    const spread = v.boss ? 1.72 + v.power * 1.25 : 2.98;
    const k = v.boss ? 0.83 : 0.55;
    bot.scale.setScalar(k);
    second.scale.set(-k, k, k);
    second.rotation.z = -0.76;
    bot.position.set(
      v.boss ? spread : -spread + 1.4,
      v.boss ? -0.55 : -scale * 0.81,
      3,
    );
    second.position.set(v.boss ? -spread : spread + 1.4, bot.position.y, 3);
    if (v.dual) {
      bot.rotation.z = 0.74;
      second.rotation.z = 0.74;
      second.scale.x = k;
    }
  }
  particles.forEach((p, i) => {
    p.visible = hit > 0 && hit < 0.87;
    if (p.visible) {
      const r = (1 - hit) * (1 + (i % 8) * 0.57),
        a = i * 2.4;
      p.position.set(
        (v.boss ? 0 : v.dual && i % 2 ? 3 : -1.6) + Math.cos(a) * r,
        Math.sin(a) * r - (1 - hit) ** 2,
        4,
      );
      p.rotation.z = a + t * 0.01;
    }
  });
  renderer.render(scene, camera);
}
