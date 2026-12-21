import * as THREE from 'three';
import {
  backZ,
  beach,
  C,
  edgeZ,
  groundY,
  lerp,
  noise,
  rng,
  shoreZ,
  TRAIL_END,
  TRAIL_START,
  trailZ,
} from './terrain.js';

export const COL = {
  white: '#ffffff',
  cobalt: '#1f62c4',
  tile: '#5f6f86',
  wood: '#7f786f',
  dark: '#232a36',
  pink: '#e0456a',
  yellow: '#f4cc3a',
  green: '#3fa078',
  red: '#d93a4c',
  grey: '#9aa3ad',
  sky: '#9fd0ea',
};
const mats = {};
export const mat = (c) =>
  (mats[c] ??= new THREE.MeshLambertMaterial({ color: c, flatShading: true }));
export const glow = new THREE.MeshLambertMaterial({
  color: '#46608f',
  emissive: '#ffe08a',
  emissiveIntensity: 0,
});

export function mesh(geo, material, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geo, typeof material === 'string' ? mat(material) : material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent?.add(m);
  return m;
}
export const box = (p, w, h, d, c, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), c, x, y, z, p);
export const cyl = (p, r1, r2, h, c, x, y, z, seg = 10) =>
  mesh(new THREE.CylinderGeometry(r1, r2, h, seg), c, x, y, z, p);
export const ball = (p, r, c, x, y, z, d = 1) =>
  mesh(new THREE.IcosahedronGeometry(r, d), c, x, y, z, p);

export function sign(w, h, draw, scale = 128) {
  const cv = document.createElement('canvas');
  cv.width = w * scale;
  cv.height = h * scale;
  const g = cv.getContext('2d'),
    tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshLambertMaterial({ map: tex }),
  );
  m.redraw = () => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cv.width, cv.height);
    draw(g, cv.width, cv.height);
    tex.needsUpdate = true;
  };
  m.redraw();
  return m;
}
// The site's own font, whatever Astro named it in this build
const FONT = getComputedStyle(document.body).fontFamily;
export function fit(g, text, x, y, max, size) {
  do {
    g.font = `700 ${size}px ${FONT}`;
    size -= 2;
  } while (g.measureText(text).width > max && size > 8);
  g.fillText(text, x, y);
}

export function awning(p, w, d, a, b, x, y, z) {
  const g = new THREE.Group(),
    n = 8;
  for (let i = 0; i < n; i++) {
    const s = box(g, w / n, 0.08, d, i % 2 ? a : b, -w / 2 + ((i + 0.5) * w) / n, 0, 0);
    box(g, w / n, 0.3, 0.06, i % 2 ? a : b, s.position.x, -0.15, d / 2);
  }
  g.position.set(x, y, z);
  g.rotation.x = 0.28;
  p.add(g);
}

// Whitewashed Alentejo house with its painted band
export function house(p, w, h, d, band, x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  p.add(g);
  box(g, w, h + 1, d, COL.white, 0, h / 2 - 0.5, 0);
  box(g, w + 0.06, 1.55, d + 0.06, band, 0, -0.2, 0);
  const s = new THREE.Shape([
    new THREE.Vector2(-d / 2 - 0.35, 0),
    new THREE.Vector2(d / 2 + 0.35, 0),
    new THREE.Vector2(0, d * 0.36),
  ]);
  const roof = mesh(
    new THREE.ExtrudeGeometry(s, { depth: w + 0.5, bevelEnabled: false }),
    COL.tile,
    -w / 2 - 0.25,
    h,
    0,
    g,
  );
  roof.rotation.y = Math.PI / 2;
  box(g, 0.6, 1.2, 0.6, COL.white, w * 0.3, h + d * 0.3, -d * 0.15);
  box(g, 0.72, 0.15, 0.72, band, w * 0.3, h + d * 0.3 + 0.62, -d * 0.15);
  box(g, 0.95, 1.9, 0.1, band, -w * 0.12, 0.95, d / 2 + 0.04);
  for (const wx of [-w * 0.36, w * 0.2, w * 0.38]) {
    box(g, 0.86, 1.0, 0.06, band, wx, 1.75, d / 2 + 0.02);
    box(g, 0.62, 0.76, 0.1, glow, wx, 1.75, d / 2 + 0.04);
    box(g, 0.05, 0.76, 0.06, COL.white, wx, 1.75, d / 2 + 0.08);
    box(g, 0.62, 0.05, 0.06, COL.white, wx, 1.75, d / 2 + 0.08);
    box(g, 1.0, 0.09, 0.2, COL.white, wx, 1.2, d / 2 + 0.08);
  }
  const slope = Math.atan2(d * 0.36, d / 2 + 0.35),
    run = Math.hypot(d * 0.36, d / 2 + 0.35);
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const q = box(
        g,
        0.07,
        0.07,
        run,
        '#4e5d73',
        -w / 2 - 0.1 + (i * (w + 0.2)) / 8,
        h + d * 0.18 + 0.02,
        s * (d / 4 + 0.175),
      );
      q.rotation.x = s * slope;
    }
  box(g, w + 0.56, 0.12, 0.24, '#4e5d73', 0, h + d * 0.36 + 0.02, 0);
  box(g, 1.3, 0.14, 0.6, COL.grey, -w * 0.12, 0.02, d / 2 + 0.32);
  ball(g, 0.05, COL.yellow, -w * 0.12 + 0.34, 0.95, d / 2 + 0.12, 0);
  for (const k of [-0.75, 0.75]) {
    cyl(g, 0.17, 0.12, 0.3, '#b5603c', -w * 0.12 + k, 0.2, d / 2 + 0.35, 7);
    ball(g, 0.2, '#3f8d68', -w * 0.12 + k, 0.48, d / 2 + 0.35, 0);
  }
  cyl(g, 0.05, 0.05, h, COL.grey, w / 2 - 0.12, h / 2, d / 2 + 0.07, 5);
  fuse(g);
  return g;
}

// Bake every mesh of a group into one, colours included, so a detailed animal stays cheap to draw
const fused = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
export function fuse(g) {
  const plain = new Set(Object.values(mats)),
    parts = g.children.filter((m) => m.isMesh && plain.has(m.material) && !m.children.length),
    pos = [],
    col = [];
  for (const m of parts) {
    m.updateMatrix();
    const q = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(
        m.matrix,
      ),
      p = q.attributes.position,
      c = m.material.color;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      col.push(c.r, c.g, c.b);
    }
    g.remove(m);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return mesh(geo, fused, 0, 0, 0, g);
}

export const catEyes = new THREE.MeshLambertMaterial({
  color: '#9ccf8f',
  emissive: '#a8ff9a',
  emissiveIntensity: 0.12,
});
export function tabby() {
  const F = {
    base: '#8f8470',
    light: '#b3a78f',
    dark: '#2f2b29',
    tan: '#b58f63',
    peach: '#e2c69e',
    white: '#ffffff',
    nose: '#c4655c',
    pink: '#e8b8a6',
    ear: '#5d4737',
  };
  const g = new THREE.Group(),
    roll = new THREE.Group(),
    T = new THREE.Group();
  g.add(roll);
  roll.add(T);
  g.scale.setScalar(1.3);
  const joint = (p, x, y, z) => {
    const j = new THREE.Group();
    j.position.set(x, y, z);
    p.add(j);
    return j;
  };

  box(T, 0.96, 0.36, 0.34, F.base, 0.3, 0.03, 0);
  box(T, 0.92, 0.16, 0.352, F.light, 0.3, -0.075, 0);
  box(T, 0.78, 0.05, 0.27, F.peach, 0.3, -0.165, 0);
  box(T, 0.94, 0.05, 0.13, F.dark, 0.3, 0.2, 0);
  [-0.1, 0.03, 0.16, 0.29, 0.42, 0.55].forEach((x, i) => {
    const s = box(T, 0.05, i % 2 ? 0.22 : 0.32, 0.364, F.dark, x, i % 2 ? 0.11 : 0.07, 0);
    s.rotation.z = -0.12;
  });
  box(T, 0.24, 0.32, 0.3, F.base, 0.74, 0.08, 0);
  box(T, 0.08, 0.24, 0.24, F.peach, 0.85, 0.0, 0);
  fuse(T);

  const head = joint(T, 0.8, 0.22, 0);
  box(head, 0.34, 0.32, 0.38, F.base, 0.1, 0.1, 0);
  box(head, 0.25, 0.18, 0.44, F.light, 0.1, 0.02, 0);
  box(head, 0.12, 0.12, 0.23, F.white, 0.31, -0.01, 0);
  box(head, 0.1, 0.07, 0.15, F.white, 0.3, -0.09, 0);
  box(head, 0.1, 0.16, 0.1, F.tan, 0.28, 0.11, 0);
  box(head, 0.035, 0.075, 0.11, F.dark, 0.362, 0.045, 0);
  box(head, 0.04, 0.05, 0.08, F.nose, 0.372, 0.055, 0);
  box(head, 0.012, 0.05, 0.016, F.dark, 0.368, -0.012, 0);
  for (const z of [0, -0.065, 0.065, -0.13, 0.13]) {
    box(head, 0.02, z ? 0.08 : 0.06, 0.03, F.dark, 0.268, 0.228, z);
    box(head, 0.32, 0.02, 0.03, F.dark, 0.1, 0.262, z);
  }
  for (const s of [-1, 1]) {
    box(head, 0.02, 0.16, 0.14, F.peach, 0.275, 0.135, s * 0.118);
    box(head, 0.02, 0.105, 0.12, F.dark, 0.28, 0.14, s * 0.118);
    box(head, 0.02, 0.07, 0.03, F.dark, 0.279, 0.062, s * 0.078);
    box(head, 0.18, 0.026, 0.02, F.dark, 0.12, 0.08, s * 0.215);
    box(head, 0.14, 0.026, 0.02, F.dark, 0.1, 0.0, s * 0.215);
    const e = mesh(
        new THREE.ConeGeometry(0.135, 0.3, 4).rotateY(Math.PI / 4),
        F.ear,
        0.05,
        0.37,
        s * 0.125,
        head,
      ),
      n = mesh(
        new THREE.ConeGeometry(0.1, 0.24, 4).rotateY(Math.PI / 4),
        F.pink,
        0.082,
        0.355,
        s * 0.128,
        head,
      );
    for (const q of [e, n]) {
      q.scale.x = 0.55;
      q.rotation.x = s * 0.22;
    }
    for (const [y, a] of [
      [0.015, 0.1],
      [-0.025, -0.08],
    ]) {
      const w = box(head, 0.012, 0.01, 0.32, F.white, 0.33, y, s * 0.25);
      w.rotation.x = -s * a;
      w.rotation.y = s * 0.25;
    }
  }
  fuse(head);
  const eyes = joint(head, 0, 0.14, 0);
  for (const s of [-1, 1]) {
    box(eyes, 0.02, 0.078, 0.094, catEyes, 0.286, 0, s * 0.118).castShadow = false;
    box(eyes, 0.02, 0.074, 0.028, F.dark, 0.29, 0, s * 0.118).castShadow = false;
  }

  const front = [1, -1].map((s) => {
    const l = joint(T, 0.68, -0.06, s * 0.1);
    box(l, 0.12, 0.4, 0.12, F.base, 0, -0.18, 0);
    box(l, 0.126, 0.04, 0.126, F.dark, 0, -0.1, 0);
    box(l, 0.126, 0.04, 0.126, F.dark, 0, -0.2, 0);
    box(l, 0.17, 0.08, 0.14, F.light, 0.02, -0.36, 0);
    fuse(l);
    return l;
  });
  const back = [1, -1].map((s) => {
    const l = joint(T, -0.03, -0.02, s * 0.12);
    box(l, 0.24, 0.28, 0.13, F.base, 0, -0.05, 0);
    box(l, 0.05, 0.2, 0.14, F.dark, 0.03, -0.05, 0);
    box(l, 0.11, 0.3, 0.11, F.base, -0.03, -0.26, 0);
    box(l, 0.116, 0.04, 0.116, F.dark, -0.03, -0.27, 0);
    box(l, 0.18, 0.08, 0.14, F.light, 0.0, -0.4, 0);
    fuse(l);
    return l;
  });
  const tail = [];
  let at = T;
  for (let i = 0; i < 7; i++) {
    at = i ? joint(at, 0, 0.12, 0) : joint(T, -0.17, 0.13, 0);
    mesh(
      new THREE.BoxGeometry(0.095 - i * 0.004, 0.13, 0.095 - i * 0.004),
      i % 2 || i === 6 ? F.dark : F.base,
      0,
      0.06,
      0,
      at,
    );
    tail.push(at);
  }

  const pose = ({ stride, gait, sit, flop, t, look }) => {
    const k = sit * (1 - flop),
      a = 0.6 * k,
      wig = flop * Math.sin(t * 7) * 0.16;
    // on his back the spine rests on the grass
    roll.position.y = lerp(0.46, 0.27, flop);
    roll.rotation.x = flop * 2.75 + wig;
    T.position.set(-0.3, -0.25 * k + Math.abs(Math.sin(stride)) * 0.04 * gait, 0);
    T.rotation.z = a + Math.sin(stride * 2) * 0.03 * gait;
    front.forEach((l, i) => {
      l.scale.y = 1 + 0.42 * k;
      l.rotation.z =
        -a +
        Math.sin(stride + i * Math.PI) * 0.75 * gait +
        flop * (0.7 + Math.sin(t * 6 + i * 2) * 0.35);
    });
    back.forEach((l, i) => {
      l.rotation.z =
        k * 0.85 -
        Math.sin(stride + i * Math.PI + 0.4) * 0.75 * gait -
        flop * (0.5 + Math.sin(t * 5 + i * 2) * 0.25);
    });
    head.rotation.set(-wig * 1.5, look * (1 - flop), -a * 0.95 + Math.sin(t * 0.9) * 0.04 * k);
    const up = 0.35 + Math.sin(t * 2) * 0.08;
    tail.forEach((s, i) => {
      s.rotation.z = i
        ? lerp(-0.13 + Math.sin(t * 2.2 - i * 0.6) * 0.07, 0.02, k)
        : lerp(up, 1.62 - a, k);
      s.rotation.x = lerp(
        Math.sin(t * 2.6 - i * 0.5) * 0.09,
        i ? 0.26 + Math.sin(t * 1.4 - i * 0.7) * 0.12 : 0,
        k,
      );
    });
    const b = t % 5.2;
    eyes.scale.y = b < 0.55 ? Math.max(0.06, Math.abs(b - 0.27) / 0.28) : 1;
  };
  pose({ stride: 0, gait: 0, sit: 0, flop: 0, t: 1, look: 0 });
  return Object.assign(g, { pose });
}

export function walker() {
  const g = new THREE.Group(),
    b = new THREE.Group();
  g.add(b);
  const jacket = '#262a33',
    pants = '#5a6f94',
    skin = '#f0bd95',
    pack = '#d9653b',
    leather = '#7c3626';
  box(b, 0.36, 0.72, 0.56, jacket, 0, 1.26, 0);
  box(b, 0.3, 0.7, 0.5, pack, -0.33, 1.32, 0);
  box(b, 0.34, 0.16, 0.54, leather, -0.33, 1.7, 0);
  box(b, 0.12, 0.3, 0.36, leather, -0.5, 1.2, 0);
  for (const z of [-0.17, 0.17]) box(b, 0.4, 0.5, 0.06, leather, 0.0, 1.4, z);
  box(b, 0.12, 0.16, 0.5, jacket, -0.12, 1.66, 0);
  box(b, 0.38, 0.1, 0.58, '#1b1e25', 0, 0.93, 0);
  const head = new THREE.Group();
  head.position.set(0.02, 1.86, 0);
  b.add(head);
  box(head, 0.36, 0.4, 0.38, skin, 0, 0, 0);
  box(head, 0.42, 0.2, 0.42, '#4b3226', -0.02, 0.24, 0);
  box(head, 0.14, 0.32, 0.42, '#4b3226', -0.16, 0.06, 0);
  for (const s of [-1, 1]) box(head, 0.03, 0.07, 0.05, COL.dark, 0.185, 0.03, s * 0.1);
  const limb = (y, z, w, h, c, tip) => {
    const l = new THREE.Group();
    l.position.set(0, y, z);
    box(l, w, h, w, c, 0, -h / 2, 0);
    box(
      l,
      w + (tip === COL.dark ? 0.12 : 0.02),
      0.15,
      w + 0.02,
      tip,
      tip === COL.dark ? 0.05 : 0,
      -h,
      0,
    );
    b.add(l);
    return l;
  };
  const legs = [
    limb(0.92, 0.15, 0.22, 0.8, pants, COL.dark),
    limb(0.92, -0.15, 0.22, 0.8, pants, COL.dark),
  ];
  const arms = [
    limb(1.56, 0.37, 0.17, 0.56, jacket, skin),
    limb(1.56, -0.37, 0.17, 0.56, jacket, skin),
  ];
  for (const q of [b, head, ...legs, ...arms]) fuse(q);
  return Object.assign(g, { body: b, legs, arms, head });
}

function instanced(scene, geo, material, list, shadow = true) {
  const m = new THREE.InstancedMesh(geo, material, list.length),
    o = new THREE.Object3D();
  list.forEach((i, n) => {
    o.position.set(i.x, i.y, i.z);
    o.rotation.set(i.rx || 0, i.r || 0, 0);
    o.scale.set(i.s, i.s * (i.h || 1), i.s);
    o.updateMatrix();
    m.setMatrixAt(n, o.matrix);
    if (i.c) m.setColorAt(n, i.c);
  });
  m.castShadow = shadow;
  m.receiveShadow = true;
  m.frustumCulled = false;
  scene.add(m);
  return m;
}
const tint = () => new THREE.MeshLambertMaterial({ color: '#fff', flatShading: true });

function blades() {
  const p = [];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05,
      r = 0.22,
      l = 0.3 + (i % 3) * 0.16,
      c = Math.cos(a),
      s = Math.sin(a);
    p.push(
      c * r - s * 0.09,
      -0.5,
      s * r + c * 0.09,
      c * r + s * 0.09,
      -0.5,
      s * r - c * 0.09,
      c * (r + l),
      0.25 + (i % 2) * 0.25,
      s * (r + l),
    );
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
}

export function scatter(scene, stops, lite) {
  const r = rng(7),
    near = (x, z) => stops.some((s) => Math.abs(x - s.x) < 9.5 && z > s.z - 7 && z < s.z + 9);
  const trunks = [],
    crowns = [],
    tufts = [],
    flowers = [],
    rocks = [],
    posts = [],
    stripes = [];
  const greens = ['#2f7d66', '#3f8d68', '#276c5e'].map(C),
    grass = ['#8cbf74', '#b7d28a', '#5fa070'].map(C),
    petals = ['#a99be0', '#ffffff', '#f4d44a', '#ee9bb8'].map(C),
    stone = ['#a3abae', '#8a949a', '#bcc1bd'].map(C);
  const pick = (a) => a[Math.floor(r() * a.length)];
  for (let i = 0; i < 120; i++) {
    const x = -90 + r() * 470,
      z = trailZ(x) - (x < 75 ? 34 : 14) - r() ** 1.2 * 46;
    if (x < 46 || near(x, z) || (beach(x) > 0.3 && z > trailZ(x) - 20)) continue;
    const y = groundY(x, z),
      s = 0.8 + r() * 0.9,
      h = 3 + r() * 1.8;
    trunks.push({ x, y: y + (h * s) / 2 - 0.2, z, s, h, c: C(COL.wood) });
    crowns.push(
      { x, y: y + (h + 0.35) * s, z, s: s * 2, h: 0.42, r: r() * 6, c: pick(greens) },
      {
        x: x + (r() - 0.5) * 2 * s,
        y: y + (h - 0.35) * s,
        z: z + (r() - 0.5) * 2 * s,
        s: s * 1.3,
        h: 0.45,
        r: r() * 6,
        c: pick(greens),
      },
    );
  }
  for (let i = 0; i < (lite ? 1100 : 2200); i++) {
    const x = -70 + r() * 400,
      tz = trailZ(x),
      z = r() < 0.4 ? tz + 1.4 + r() * (edgeZ(x) - tz - 1.7) : tz - 1.4 - r() ** 1.5 * 26;
    if (beach(x) > 0.25) continue;
    const y = groundY(x, z),
      f = noise(x * 0.16, z * 0.2);
    if (f > 0.62 && r() < 0.4)
      flowers.push({
        x,
        y: y + 0.3,
        z,
        s: 0.13 + r() * 0.08,
        h: 1,
        r: r() * 6,
        c: f > 0.68 ? petals[0] : pick(petals),
      });
    else tufts.push({ x, y: y + 0.14, z, s: 0.22 + r() * 0.3, h: 1.5, r: r() * 6, c: pick(grass) });
  }
  for (let i = 0; i < 180; i++) {
    const x = -90 + r() * 460,
      sea = r() < 0.6,
      z = sea
        ? shoreZ(x) + r() * r() * 7 - 0.6
        : trailZ(x) + (r() < 0.5 ? 2 + r() * 2.5 : -2.5 - r() * 22);
    if ((sea && beach(x) > 0.1) || (!sea && near(x, z))) continue;
    rocks.push({
      x,
      y: sea ? -0.1 : groundY(x, z),
      z,
      s: sea ? 0.5 + r() * 1.5 : 0.2 + r() * 0.5,
      sea,
      r: r() * 6,
      rx: r() * 3,
      c: sea ? C('#4a5562') : pick(stone),
    });
  }
  // Low shrubs share the tree-crown mesh
  for (let i = 0; i < 90; i++) {
    const x = -80 + r() * 400,
      z = trailZ(x) - 8 - r() * 26;
    if (near(x, z) || beach(x) > 0.2) continue;
    const s = 0.5 + r() * 0.7;
    crowns.push({ x, y: groundY(x, z) + s * 0.25, z, s, h: 0.7, r: r() * 6, c: pick(greens) });
  }
  // Thickets along the back, where the walk ends on that side
  const built = stops.flatMap((s) => s.solid);
  for (let x = TRAIL_START; x < TRAIL_END; x += (lite ? 1.3 : 0.6) + r()) {
    if (noise(x * 0.17, 17) < 0.3) continue;
    const s = 0.35 + r() ** 2 * 0.9,
      z = backZ(x) - 0.4 - s - r() * 2.4;
    if (built.some(([bx, bz, a, b = a]) => Math.abs(x - bx) < a + s && Math.abs(z - bz) < b + s))
      continue;
    crowns.push({ x, y: groundY(x, z) + s * 0.2, z, s, h: 0.75, r: r() * 6, c: pick(greens) });
  }
  // Waymarks: wooden posts with the green and blue stripes of the coastal trail
  for (let x = -40; x < TRAIL_END; x += 13) {
    const z = trailZ(x) + 1.7,
      y = groundY(x, z);
    posts.push({ x, y: y + 0.5, z, s: 1, c: C('#6f6a64') });
    stripes.push(
      { x, y: y + 0.86, z, s: 1, c: C('#3fa078') },
      { x, y: y + 0.72, z, s: 1, c: C('#1f62c4') },
    );
  }
  instanced(scene, new THREE.CylinderGeometry(0.13, 0.22, 1, 6), tint(), trunks);
  instanced(scene, new THREE.IcosahedronGeometry(1, 1), tint(), crowns);
  const two = () => {
    const m = tint();
    m.side = THREE.DoubleSide;
    return m;
  };
  instanced(scene, blades(), two(), tufts, false);
  instanced(
    scene,
    new THREE.CircleGeometry(1, 5).rotateX(-Math.PI / 2 + 0.35),
    two(),
    flowers,
    false,
  );
  instanced(
    scene,
    new THREE.CircleGeometry(0.36, 5).rotateX(-Math.PI / 2 + 0.35),
    new THREE.MeshLambertMaterial({ color: '#e8b52a' }),
    flowers.map((f) => ({ ...f, y: f.y + 0.02, c: null })),
    false,
  );
  instanced(
    scene,
    new THREE.ConeGeometry(0.03, 1, 3),
    new THREE.MeshLambertMaterial({ color: '#5fa070' }),
    flowers.map((f) => ({ x: f.x, y: f.y - 0.16, z: f.z, s: 0.36, c: null })),
    false,
  );
  instanced(scene, new THREE.IcosahedronGeometry(1, 0), tint(), rocks);
  instanced(scene, new THREE.BoxGeometry(0.2, 1.1, 0.2), tint(), posts);
  instanced(scene, new THREE.BoxGeometry(0.23, 0.12, 0.23), tint(), stripes, false);
  return [
    ...rocks.filter((k) => !k.sea && k.s > 0.28).map((k) => [k.x, k.z, k.s * 0.85]),
    ...posts.map((k) => [k.x, k.z, 0.14]),
  ];
}

function stork() {
  const g = new THREE.Group();
  const body = ball(g, 0.5, COL.white, 0, 1.5, 0);
  body.scale.set(1.3, 0.8, 0.8);
  box(g, 0.7, 0.3, 0.7, COL.dark, -0.5, 1.45, 0);
  const neck = new THREE.Group();
  neck.position.set(0.5, 1.7, 0);
  g.add(neck);
  cyl(neck, 0.09, 0.16, 0.9, COL.white, 0.12, 0.35, 0, 6).rotation.z = -0.3;
  ball(neck, 0.2, COL.white, 0.28, 0.85, 0);
  const beak = mesh(new THREE.ConeGeometry(0.08, 0.8, 5), '#e0456a', 0.72, 0.78, 0, neck);
  beak.rotation.z = -1.75;
  for (const s of [-1, 1]) cyl(g, 0.04, 0.04, 1.2, '#e0456a', 0, 0.6, s * 0.16, 5);
  fuse(neck);
  fuse(g);
  g.neck = neck;
  return g;
}

export function seaLife(scene) {
  const storks = [];
  for (const [x, off, h, r] of [
    [40, 15, 7.6, 2.4],
    [108, 14, 8.4, 2.6],
    [185, 15, 7.2, 2.4],
    [262, 17, 9, 2.7],
    [312, 40, 6, 3],
  ]) {
    const z = shoreZ(x) + off - 4,
      g = new THREE.Group();
    g.position.set(x, 0, z);
    scene.add(g);
    let y = -1.5;
    const rr = rng(Math.floor(x * 13)),
      cs = ['#46515e', '#65717d', '#8a959e', '#74808b', '#a8b1b5', '#939da2'];
    for (let i = 0; i < 6; i++) {
      const hh = (h + 1.5) / 6,
        k = 1 - i * 0.08;
      const m = cyl(
        g,
        r * k * 0.95,
        r * (k + 0.05),
        hh,
        cs[i],
        (rr() - 0.5) * 0.4,
        y + hh / 2,
        (rr() - 0.5) * 0.4,
        8,
      );
      m.rotation.y = rr() * 3;
      y += hh;
    }
    cyl(g, 1.0, 0.65, 0.5, '#8b8474', 0, h + 0.2, 0, 9);
    fuse(g);
    const s = stork();
    s.position.set(0, h + 0.4, 0);
    s.rotation.y = 2.2 + rr() * 2;
    g.add(s);
    storks.push(s);
    if (h > 7) {
      const s2 = stork();
      s2.position.set(0.4, h + 0.35, 0.6);
      s2.scale.setScalar(0.7);
      s2.rotation.y = 0.4;
      g.add(s2);
      storks.push(s2);
    }
  }
  const boats = [
    [70, 60, COL.red],
    [168, 48, COL.cobalt],
    [240, 62, COL.yellow],
  ].map(([x, z, c]) => {
    const b = new THREE.Group();
    b.position.set(x, 0, z);
    scene.add(b);
    const hull = mesh(new THREE.CylinderGeometry(1.5, 0.9, 1.4, 4, 1), c, 0, 0.3, 0, b);
    hull.scale.set(2.2, 1, 1);
    hull.geometry.rotateY(Math.PI / 4);
    box(b, 4.4, 0.2, 2.2, COL.white, 0, 1.05, 0);
    box(b, 1.5, 1.5, 1.3, COL.white, -0.7, 1.8, 0);
    box(b, 1.2, 0.5, 1.4, glow, -0.6, 2.1, 0);
    cyl(b, 0.06, 0.06, 3, COL.wood, 0.7, 2.6, 0, 5);
    for (const x of [-1.6, 0, 1.6])
      cyl(b, 0.16, 0.16, 0.12, COL.white, x, 0.7, 1.12, 8).rotation.x = Math.PI / 2;
    fuse(b);
    return b;
  });
  const wing = new THREE.BufferGeometry();
  wing.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0, 0, -0.25, 0, 0, 0.25, 0, 0.1, 1.5], 3),
  );
  wing.setIndex([0, 1, 2]);
  wing.computeVertexNormals();
  const wm = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }),
    gulls = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group(),
      a = new THREE.Mesh(wing, wm),
      b = new THREE.Mesh(wing, wm);
    b.scale.z = -1;
    g.add(a, b);
    const bd = ball(g, 0.16, wm, 0, 0, 0, 0);
    bd.scale.x = 2.4;
    bd.castShadow = false;
    g.scale.setScalar(0.8);
    g.userData = {
      a,
      b,
      p: i * 1.7,
      r: 9 + (i % 4) * 5,
      h: 11 + (i % 5) * 1.8,
      v: 0.16 + (i % 3) * 0.05,
    };
    scene.add(g);
    gulls.push(g);
  }
  const clouds = [],
    r = rng(31),
    cm = new THREE.MeshLambertMaterial({
      color: '#fff',
      flatShading: true,
      fog: false,
      transparent: true,
      opacity: 0.9,
    });
  for (let i = 0; i < 15; i++) {
    const g = new THREE.Group();
    for (let k = 0; k < 5; k++) {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(4 + r() * 4, 1), cm);
      b.position.set((k - 2) * 5.5, r() * 2, r() * 4);
      b.scale.y = 0.42;
      g.add(b);
    }
    g.position.set(-60 + i * 34, 46 + r() * 26, -120 + r() * 330);
    g.scale.setScalar(0.7 + r() * 0.7);
    if (Math.abs(g.position.z) < 40) g.position.z += 90;
    scene.add(g);
    clouds.push(g);
  }
  return (t, dt, px, night) => {
    storks.forEach((s, i) => {
      s.neck.rotation.z = Math.sin(t * 0.7 + i * 2) > 0.8 ? -0.5 * Math.sin(t * 9) ** 2 : 0;
    });
    boats.forEach((b, i) => {
      b.position.y = Math.sin(t * 0.9 + i) * 0.18;
      b.rotation.x = Math.sin(t * 0.7 + i) * 0.06;
      b.rotation.z = Math.sin(t * 0.8 + i * 2) * 0.05;
    });
    wm.color.setScalar(lerp(1, 0.45, night));
    cm.opacity = lerp(0.9, 0.35, night);
    for (const g of gulls) {
      const u = g.userData,
        a = t * u.v + u.p;
      g.position.set(px + 34 + Math.cos(a) * u.r * 1.5, u.h, 24 + Math.sin(a) * u.r * 0.8);
      g.rotation.y = -a - Math.PI / 2;
      const f = Math.sin(t * 5 + u.p * 3) * 0.45 * (Math.sin(t * 0.6 + u.p) > -0.2 ? 1 : 0.15);
      u.a.rotation.x = -f;
      u.b.rotation.x = f;
    }
    for (const c of clouds) {
      c.position.x += dt * 0.35;
      if (c.position.x > 480) c.position.x = -120;
    }
  };
}

export function effects(scene, camera) {
  const tweens = new Set(),
    h = new THREE.Shape();
  h.moveTo(0, -0.5);
  h.bezierCurveTo(-0.9, 0.1, -0.45, 0.75, 0, 0.3);
  h.bezierCurveTo(0.45, 0.75, 0.9, 0.1, 0, -0.5);
  const geo = new THREE.ShapeGeometry(h),
    red = new THREE.MeshBasicMaterial({ color: COL.red, side: THREE.DoubleSide });
  const tween = (dur, fn, done) => {
    tweens.add({ t: 0, dur, fn, done });
  };
  return {
    tween,
    later: (delay, fn) => tween(delay, () => {}, fn),
    heart(p) {
      const m = new THREE.Mesh(geo, red);
      scene.add(m);
      tween(
        1.6,
        (k) => {
          m.position.set(p.x, p.y + 1.6 + k * 1.4, p.z);
          m.scale.setScalar(0.5 * Math.min(1, k * 5) * (1 - k ** 4));
          m.lookAt(camera.position);
        },
        () => scene.remove(m),
      );
    },
    update(dt) {
      for (const w of tweens) {
        w.t += dt;
        const k = Math.min(1, w.t / w.dur);
        w.fn(k);
        if (k === 1) {
          tweens.delete(w);
          w.done?.();
        }
      }
    },
  };
}
