import { buildup, desaturate } from "./transitions";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { matrix, responses, recoil } from "./matrix";
import { afterimage, phase, bounce, cueAge } from "./club";
import { burstMs, reduced } from "./impact";
import * as T from "three";
const canvas = document.querySelector("canvas")!;
const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.localClippingEnabled = true;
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
const geometry = new T.SphereGeometry(1, 24, 16);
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
import { pastels as colors } from "./flow";
const digit = new T.CapsuleGeometry(1, 1, 6, 18);
function balloon(color: string, pose: number) {
  const g = group(scene);
  const skin = new T.MeshStandardMaterial({
    color,
    roughness: 0.57,
    emissive: color,
    emissiveIntensity: 0.16,
  });
  // Deform all palm and finger meshes in the same orthographic view space.
  const dent = new T.Vector4();
  skin.onBeforeCompile = (shader) => {
    shader.uniforms.dent = { value: dent };
    shader.vertexShader =
      "uniform vec4 dent;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `
      #include <project_vertex>
      if(dent.w>0.0){
        vec2 axis=vec2(cos(dent.z),sin(dent.z));
        vec2 offset=(mvPosition.xy-dent.xy)/dent.w;
        float weight=exp(-dot(offset,offset)*2.6);
        mvPosition.xy-=axis*dent.w*.38*weight;
        gl_Position=projectionMatrix*mvPosition;
      }`,
      );
  };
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
  puff(0, -0.24, 0, 0.91, 0.86, 0.68);
  function finger(
    x: number,
    y: number,
    z: number,
    r: number,
    length: number,
    angle: number,
  ) {
    const m = new T.Mesh(digit, skin);
    m.position.set(x, y, z);
    m.scale.set(r, length / 3, r);
    m.rotation.z = angle;
    g.add(m);
  }
  if (pose === 0) {
    for (let j = 0; j < 4; j++)
      finger(
        (j - 1.5) * 0.395,
        [0.32, 0.4, 0.37, 0.27][j],
        0.18,
        0.244,
        0.77,
        0.06,
      );
    puff(-0.49, 0.1, 0.46, 0.48, 0.235, 0.235, 0.33);
  } else if (pose === 1) {
    for (let j = 0; j < 4; j++)
      finger(
        (j - 1.5) * 0.438,
        [0.64, 0.73, 0.67, 0.52][j],
        0,
        0.216,
        [1.14, 1.33, 1.19, 0.95][j],
        (1.5 - j) * 0.175,
      );
    finger(-0.83, 0, 0.04, 0.23, 1.02, 0.87);
  } else {
    finger(-0.49, 0.77, 0, 0.273, 1.52, 0.43);
    finger(0.27, 0.8, 0, 0.273, 1.59, -0.38);
    puff(0.63, 0.18, 0.26, 0.235, 0.32, 0.245, -0.33);
    puff(0.32, 0.22, 0.36, 0.225, 0.335, 0.235, -0.18);
    puff(-0.26, 0.14, 0.49, 0.46, 0.205, 0.21, 0.24);
  }
  const eyes = [-0.294, 0.294].map((x) => {
    const eye = group(g, x, -0.345, 0.637);
    ball(eye, ink, 0, 0, 0, 0.078, 0.098, 0.052);
    ball(eye, "#fffafa", -0.019, 0.031, 0.049, 0.019);
    ball(g, "#ff9899", x * 1.39, -0.46, 0.572, 0.087, 0.041, 0.026);
    return eye;
  });
  if (pose === 1) ball(g, ink, 0, -0.438, 0.66, 0.055, 0.067, 0.026);
  else {
    const smile = new T.QuadraticBezierCurve3(
      new T.Vector3(-0.103, -0.414, 0.665),
      new T.Vector3(0, pose === 0 ? -0.48 : -0.59, 0.667),
      new T.Vector3(0.103, pose === 0 ? -0.38 : -0.414, 0.665),
    );
    g.add(
      new T.Mesh(new T.TubeGeometry(smile, 12, 0.025, 8, false), mats.get(ink)),
    );
  }
  const mouth = g.children[g.children.length - 1];
  const gasp = ball(g, ink, 0, -0.52, 0.68, 0.094, 0.136, 0.035);
  const brows = [-1, 1].map((side) =>
    ball(g, ink, 0.294 * side, -0.084, 0.714, 0.137, 0.026, 0.024),
  );
  const sweat = ball(
    g,
    "#52d5ff",
    0.58,
    -0.15,
    0.62,
    0.072,
    0.126,
    0.044,
    -0.25,
  );
  const tongue = ball(g, "#ff506e", 0, -0.596, 0.72, 0.093, 0.096, 0.038);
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
  const headphones = group(g, 0, -0.11, 0.32);
  const band = new T.Mesh(
    new T.TorusGeometry(0.97, 0.058, 10, 44, Math.PI),
    new T.MeshStandardMaterial({
      color: 0xad69dc,
      metalness: 0.48,
      roughness: 0.3,
    }),
  );
  headphones.add(band);
  for (const side of [-1, 1]) {
    ball(headphones, "#57247b", side * 0.89, 0, 0, 0.19, 0.46, 0.36);
    ball(headphones, "#b251ef", side * 1.04, 0, 0, 0.16, 0.42, 0.32);
    ball(headphones, "#ffd679", side * 1.13, 0, 0, 0.086, 0.35, 0.29);
  }
  const shades = group(g, 0, -0.3, 0.72);
  ball(shades, "#101524", 0, 0.06, 0, 0.65, 0.033, 0.034);
  for (const side of [-1, 1]) {
    ball(shades, "#061220", side * 0.29, 0, 0, 0.276, 0.172, 0.064);
    ball(
      shades,
      "#5afaca",
      side * 0.29 - 0.06,
      0.034,
      0.065,
      0.022,
      0.085,
      0.012,
      -0.56,
    );
  }
  return {
    g,
    eyes,
    skin,
    headphones,
    shades,
    dent,
    mouth,
    gasp,
    brows,
    sweat,
    tongue,
  };
}
import { cocoa, targetFor, field, hands } from "./flow";
for (const color of [...colors, cocoa])
  if (!mats.has(color)) mats.set(color, new T.MeshStandardMaterial({ color }));
const slots = field.length;
const toys = Array.from({ length: slots }, () =>
  [0, 1, 2].map((n) => balloon(["#ffda94", "#a4ecdc", "#ffb6cf"][n], n)),
);
// Outboard mount keeps all three finger silhouettes visible.
function wristGun(bot: T.Group) {
  const mount = group(bot, 0.94, -0.84, 0.38);
  mount.rotation.z = 0.12;
  const slide = group(mount);
  const dark = new T.MeshStandardMaterial({
    color: 0x23303e,
    roughness: 0.32,
    metalness: 0.48,
  });
  const shell = new T.MeshStandardMaterial({
    color: 0xe1e8ee,
    roughness: 0.31,
    metalness: 0.24,
  });
  const light = new T.MeshBasicMaterial({ color: 0x62ffd2 });
  const brass = new T.MeshStandardMaterial({ color: 0xff9133, roughness: 0.3 });
  function panel(
    parent: T.Group,
    material: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const part = new T.Mesh(
      new RoundedBoxGeometry(w, h, d, 2, 0.045),
      material,
    );
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  }
  panel(mount, dark, -0.38, -0.27, 0, 1.1, 0.45, 0.35).rotation.z = -0.24;
  panel(mount, shell, -0.4, -0.27, 0.18, 0.73, 0.23, 0.14).rotation.z = -0.24;
  panel(mount, dark, 0, 0.28, 0, 0.47, 1.9, 0.48);
  panel(mount, brass, 0, 0.68, 0.25, 0.3, 0.88, 0.08);
  panel(mount, light, 0, 0.7, 0.3, 0.09, 0.78, 0.035);
  for (const [y, r, len, mat] of [
    [1.31, 0.19, 0.64, dark],
    [1.59, 0.238, 0.23, shell],
    [1.72, 0.21, 0.105, dark],
    [1.76, 0.218, 0.04, light],
  ] as const) {
    const tube = new T.Mesh(new T.CylinderGeometry(r, r, len, 20), mat);
    tube.position.y = y;
    mount.add(tube);
  }
  panel(slide, shell, 0, 0.36, 0.17, 0.61, 1.63, 0.38);
  panel(slide, dark, 0, 0.47, 0.365, 0.46, 1.26, 0.085);
  panel(slide, light, 0, 0.76, 0.412, 0.094, 0.49, 0.026);
  for (let j = 0; j < 3; j++)
    panel(
      slide,
      shell,
      0,
      0.03 + j * 0.135,
      0.42,
      0.33,
      0.051,
      0.03,
    ).rotation.z = 0.26;
  panel(slide, brass, 0, -0.33, 0.37, 0.43, 0.085, 0.06);
  const flash = group(mount, 0, 1.78, 0);
  const core = new T.MeshBasicMaterial({ color: 0xfffbd5 });
  for (const angle of [0, 0.52, -0.52]) {
    const ray = new T.Mesh(
      new T.ConeGeometry(angle ? 0.12 : 0.24, angle ? 0.66 : 1.3, 8),
      angle ? light : core,
    );
    ray.rotation.z = angle;
    ray.position.set(-Math.sin(angle) * 0.32, angle ? 0.27 : 0.62, 0);
    flash.add(ray);
  }
  return (kick: number, rack: number) => {
    mount.visible = matrix;
    slide.position.y = -0.67 * rack - 0.21 * kick;
    flash.visible = kick > 0.24;
    flash.scale.setScalar(kick);
  };
}

const bots = hands.map(() => {
  const bot = group(scene);
  const sleeve = group(bot);
  for (const [y, length, color] of [
    [0, 0.36, graphite],
    [0.17, 0.043, "#78ffcd"],
    [-0.17, 0.045, orange],
  ] as const) {
    const band = new T.Mesh(
      new T.CylinderGeometry(0.446, 0.446, length, 28),
      new T.MeshStandardMaterial({ color, metalness: 0.38, roughness: 0.28 }),
    );
    band.position.y = y;
    sleeve.add(band);
  }
  return {
    bot,
    sleeve,
    gun: wristGun(bot),
    poses: [0, 1, 2].map((n) => hand(bot, ivory, n, true)),
  };
});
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
  // Clip copies of the open hand along the actual swipe, then spin them apart.
  const halves = [-1, 1].map((sign) => {
    const plane = new T.Plane();
    const half = toys[i][1].g.clone();
    const skin = toys[i][1].skin.clone();
    skin.clippingPlanes = [plane];
    skin.side = T.DoubleSide;
    half.traverse((o) => {
      if (o instanceof T.Mesh) {
        if (o.material === toys[i][1].skin) o.material = skin;
        else o.visible = false;
      }
    });
    scene.add(half);
    return { half, plane, skin, sign };
  });
  return { wave, bits, halves };
});
export function draw(
  t: number,
  active: boolean,
  age: number,
  chain: number,
  angle: number,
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
  const hit = age >= 0 && age < 205 && !reduced && active;
  camera.top = height / 2;
  camera.bottom = -height / 2;
  camera.updateProjectionMatrix();
  camera.position.x =
    hit && age >= burstMs
      ? Math.min(72 / w, chain % 5 === 0 ? 0.105 : 0.053) *
        Math.cos((age - burstMs) * 0.132) *
        Math.exp(-(age - burstMs) / 66)
      : 0;
  camera.position.y = -camera.position.x * Math.sin(angle);
  camera.position.x *= Math.cos(angle);
  const unit = 12 / w;
  toys.forEach((variants, i) => {
    const b = field[i],
      visible = active ? b.live : i < 3;
    const p = active ? b.pose : [0, 2, 1][i];
    const elapsed = active ? t - b.pop : -Infinity,
      burst = elapsed >= burstMs;
    const scale = active ? b.r * unit : Math.min(1.55, height * 0.138);
    const x = active ? b.x * unit - 6 : (i - 1) * 3.56;
    const y = active
      ? height / 2 - b.y * unit
      : -height * 0.047 + Math.sin(t * 0.0026 + i * 4) * scale * 0.115;
    const main = i % 2 === 0;
    const round = b.born;
    variants.forEach(
      (
        {
          g,
          eyes,
          skin,
          headphones,
          shades,
          dent,
          mouth,
          gasp,
          brows,
          sweat,
          tongue,
        },
        j,
      ) => {
        g.visible = visible && j === p && !burst;
        if (!g.visible) return;
        headphones.visible = active && b.dj && !b.shades;
        shades.visible = active && b.dj && b.shades;
        const tint = active ? b.color : colors[[0, 4, 2][j]];
        skin.color.set(tint);
        if (desaturate && !b.dj) skin.color.offsetHSL(0, -desaturate, 0);
        skin.emissive.copy(skin.color);
        g.position.set(x, y, main ? 0 : -1);
        const near = hands
          .filter((h) => active && t - h.seen < 175)
          .sort(
            (a, c) =>
              Math.hypot(a.x - b.x, a.y - b.y) -
              Math.hypot(c.x - b.x, c.y - b.y),
          )[0];
        const dx = near ? near.x - b.x : 0,
          dy = near ? near.y - b.y : 0,
          d = Math.hypot(dx, dy) || 1;
        const danger = near && targetFor[near.pose] === p && d < b.r * 3;
        const squeeze =
          active && elapsed >= 0 ? Math.cos((elapsed / burstMs) * 1.9) : 0;
        const enter = active && phase < 0 ? Math.min(1, (t - round) / 260) : 1;
        g.scale.setScalar(
          scale * (0.55 + 0.45 * enter + 0.14 * Math.sin(enter * Math.PI)),
        );
        const wobble = active && !reduced ? b.wobble : 0;
        const squash = wobble * Math.sin(t * 0.029 + i) - (1 - enter) * 0.2;
        skin.emissiveIntensity = 0.16 + Math.max(0, squeeze) * 0.53;
        g.scale.y *= 1 - (p === 0 ? 0.52 : 0.33) * squeeze - squash;
        g.scale.x *= 1 + (p === 0 ? 0.41 : 0.19) * squeeze + squash;
        if (active && b.color === cocoa && elapsed >= 0)
          g.scale.multiplyScalar(1.27);
        g.rotation.z =
          0.13 * Math.sin(t * 0.002 + i) + wobble * Math.cos(t * 0.022);
        if (phase >= 0 && !reduced) {
          g.rotation.z += 0.14 * Math.sin(phase * Math.PI);
          const age = cueAge(b.born);
          const spring =
            age < 1 ? Math.exp(-3.9 * age) * Math.cos(12 * age) : 0;
          const squashBeat = 0.11 * bounce + 0.27 * spring;
          g.scale.y *= 1 - squashBeat;
          g.scale.x *= 1 + 0.8 * squashBeat;
        }
        if (active && buildup > 0)
          g.scale.multiplyScalar(
            1 +
              buildup *
                buildup *
                (matrix
                  ? 0.08
                  : phase >= 0
                    ? 0.13 + 0.09 * Math.sin(phase * 6.28)
                    : 0.32),
          );
        const response = matrix ? responses.get(b) : undefined;
        const fear = response?.amount ?? 0;
        const regular =
          active &&
          !matrix &&
          phase < 0 &&
          !b.dj &&
          !document.body.classList.contains("fever");
        const face =
          response?.face ??
          (regular
            ? t < b.panicUntil
              ? "panic"
              : b.y < innerHeight * 0.24
                ? "tongue"
                : b.tease
                  ? "smug"
                  : undefined
            : undefined);
        if (regular && b.tease && !reduced)
          g.rotation.z += 0.19 * Math.sin(t * 0.012);
        if (regular && b.fan && !reduced)
          g.scale.multiplyScalar(0.25 + 0.75 * Math.min(1, (t - b.born) / 210));
        const intensity = response?.expression ?? (face ? 1 : 0);
        const flinch = face === "flinch";
        const panic = face === "panic" || flinch || face === "stunned";
        brows.forEach((brow, j) => {
          brow.visible = !!face && face !== "stunned";
          brow.rotation.z =
            (j ? 1 : -1) * (panic ? -0.52 : 0.47) * (0.62 + 0.5 * intensity);
          brow.position.y = -0.09 + (face === "wink" && j === 0 ? 0.105 : 0);
        });
        sweat.visible = face === "panic";
        sweat.position.y = -0.095 - intensity * 0.31;
        tongue.visible = face === "tongue";
        tongue.scale.y = 0.085 + 0.062 * intensity;
        mouth.visible = !panic && !tongue.visible;
        gasp.visible = !mouth.visible;
        gasp.scale.y = flinch
          ? 0.042
          : tongue.visible
            ? 0.098
            : 0.106 + 0.085 * intensity;
        gasp.scale.x = flinch
          ? 0.155 + 0.055 * intensity
          : face === "stunned"
            ? 0.068
            : 0.123;
        dent.w = 0;
        if (response && fear > 0.01 && !reduced) {
          dent.set(
            x - camera.position.x + 0.86 * scale * response.x,
            y - camera.position.y - 0.86 * scale * response.y,
            Math.atan2(-response.y, response.x),
            scale * Math.sqrt(fear),
          );
          g.rotation.z += response.x * fear * 0.24;
        }
        eyes.forEach((e, k) => {
          e.position.x = (k ? 1 : -1) * 0.294 + (dx / d) * 0.067;
          e.position.y = -0.345 - (dy / d) * 0.059;
          e.scale.x = 1.17;
          e.scale.y =
            elapsed >= 0 ||
            (t + 800 * i) % 3500 < 120 ||
            (active && t - b.miss < 200)
              ? 0.14
              : danger || wobble > 0.17
                ? 1.56
                : 1.12;
          if (face) {
            e.position.y += intensity * 0.052;
            e.scale.x = 1.27 + 0.22 * intensity;
            switch (face) {
              case "wink":
                e.scale.y = k ? 0.22 : 1.45 + 0.44 * intensity;
                break;
              case "tongue":
                e.scale.y = 1.32 + 0.38 * intensity;
                break;
              case "smug":
                e.scale.y = 0.56 - 0.31 * intensity;
                e.scale.x = 1.72;
                break;
              case "panic":
                e.scale.x = 1.58 + 0.5 * intensity;
                e.scale.y = 1.76 + 0.54 * intensity;
                break;
              case "flinch":
                e.scale.y = 0.26;
                e.scale.x = 1.86 + 0.35 * intensity;
                break;
              case "stunned":
                e.scale.x = 0.91;
                e.scale.y = 1.7 + 0.63 * intensity;
                break;
            }
          }
          e.rotation.z =
            (k ? 1 : -1) *
            (flinch ? 0.52 : tint === cocoa ? 0.34 : elapsed >= 0 ? 0.57 : 0);
        });
      },
    );
    const { wave, bits, halves } = bursts[i];
    const u = (elapsed - burstMs) / 485;
    wave.visible = phase < 0 && visible && burst && u < 1;
    for (const { half, plane, skin, sign } of halves) {
      half.visible =
        wave.visible && p === 1 && u < 0.78 && !reduced && b.color !== cocoa;
      if (!half.visible) continue;
      const travel = scale * sign * (1 - (1 - u) ** 4) * 1.32;
      half.position.set(
        x + Math.sin(b.angle) * travel,
        y + Math.cos(b.angle) * travel - u * u * scale * 3,
        1,
      );
      half.scale.setScalar(scale * (1 - u / 0.78));
      half.rotation.z = sign * u * 2;
      skin.color.set(b.color);
      skin.emissive.copy(skin.color);
      plane.normal.set(
        sign * Math.sin(b.angle - half.rotation.z),
        sign * Math.cos(b.angle - half.rotation.z),
        0,
      );
      plane.constant = -plane.normal.dot(half.position);
    }
    if (wave.visible) {
      wave.position.set(x, y, 2);
      wave.scale.setScalar(
        scale * (0.49 + (1 - (1 - u) ** 4) * 2.08 * b.power),
      );
      wave.material.opacity = (1 - u) ** 2;
    }
    const bubble = b;
    bits.forEach((b, k) => {
      b.visible = wave.visible && (!reduced || k < 5);
      if (!b.visible) return;
      const a = k * 2.4 + i,
        r = (1 - (1 - u) ** 3) * scale * (1.05 + (k % 9) * 0.254);
      b.position.set(
        x + Math.cos(a) * r,
        y + Math.sin(a) * r - u * u * scale * 2.4,
        3,
      );
      b.rotation.set(k + u * 9, a, u * 12 + k);
      const dirty = bubble.color === cocoa;
      b.material = mats.get(
        dirty ? cocoa : k % 3 ? bubble.color : colors[(k + i) % 5],
      )!;
      const size =
        (1 - u * u) * scale * bubble.power * (k % 4 === 0 ? 1.48 : 0.76);
      if (p === 0 || dirty) b.scale.set(0.116, 0.155, 0.116);
      else if (p === 2) b.scale.set(0.14, 0.197, 0.046);
      else b.scale.set(0.046, 0.156, 0.035);
      b.scale.multiplyScalar(size);
      b.position.x += Math.cos(bubble.angle) * scale * u * 0.82;
      b.position.y -= Math.sin(bubble.angle) * scale * u * 0.82;
    });
  });
  bots.forEach(({ bot, sleeve, gun, poses }, i) => {
    const cursor = hands[i];
    bot.visible = active && cursor.pose >= 0 && t - cursor.seen < 170;
    poses.forEach((o, j) => (o.visible = j === cursor.pose));
    const k = Math.min(height * 0.063, 0.55);
    const side = cursor.x > w / 2 ? 1 : -1;
    const elapsed = t - cursor.changed;
    const spring = reduced
      ? 0
      : Math.exp(-elapsed / 95) * Math.sin(elapsed * 0.037);
    const events = recoil.get(cursor) ?? [];
    while (events.length && t - events[0] > 450) events.shift();
    let kick = 0,
      rack = 0;
    if (matrix && !reduced)
      for (const start of events) {
        const age = t - start;
        if (age < 0) continue;
        kick = Math.max(kick, Math.exp(-age / 65));
        rack = Math.max(
          rack,
          Math.max(0, Math.min(1, (age - 132) / 65, (318 - age) / 42)),
        );
      }
    gun(kick, rack);
    sleeve.visible = matrix;
    sleeve.position.y = -1.03 - 0.86 * rack;
    bot.rotation.z = side * (0.65 + spring * 0.33 + 0.38 * kick - 0.22 * rack);
    for (const f of poses[Math.max(0, cursor.pose)].children)
      if (f instanceof T.Group) f.scale.y = 1 + 0.25 * spring;
    bot.position.set(
      cursor.x * unit - 6 + side * k * 0.87,
      height / 2 - cursor.y * unit - k * 1.17,
      4,
    );
    bot.scale.set(side * k, k, k);
    bot.translateY(-k * (kick * 0.8 + rack * 0.19));
  });
  renderer.render(scene, camera);
  afterimage(canvas);
}
