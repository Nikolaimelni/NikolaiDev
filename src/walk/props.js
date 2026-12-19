import * as THREE from 'three';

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
