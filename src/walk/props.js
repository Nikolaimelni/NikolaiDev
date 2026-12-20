import * as THREE from 'three';
import { lerp } from './terrain.js';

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
