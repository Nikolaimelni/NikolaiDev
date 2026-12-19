// Shape of the coast. Everything else asks these functions where the ground is.
import * as THREE from 'three';

export const TRAIL_START = -6;
export const TRAIL_END = 290;
export const C = (hex) => new THREE.Color(hex);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// The share of the way to go in dt seconds, the same at any frame rate. A bigger k gets there sooner.
export const ease = (dt, k) => 1 - Math.exp(-dt * k);
// lerp between two headings, the short way round
export const angle = (from, to, k) => {
  let q = (to - from) % (Math.PI * 2);
  if (q > Math.PI) q -= Math.PI * 2;
  if (q < -Math.PI) q += Math.PI * 2;
  return from + q * k;
};

const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export function noise(x, y) {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    xf = x - xi,
    yf = y - yi;
  const u = xf * xf * (3 - 2 * xf),
    v = yf * yf * (3 - 2 * yf);
  return lerp(
    lerp(hash(xi, yi), hash(xi + 1, yi), u),
    lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u),
    v,
  );
}
export function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// From the edge of the grass to 3 m under water.
const BEACH = 25;
// 1 on the beach, 0 on the cliffs
export const beach = (x) => smooth(196, 209, x) * (1 - smooth(238, 250, x));
const topY = (x) =>
  lerp(
    6.6 + 1.3 * Math.sin(x * 0.045) + 0.5 * Math.sin(x * 0.11 + 1) + 2.2 * smooth(255, 280, x),
    1.25,
    beach(x),
  );
// Right after the lighthouse the coast turns away from the trail, which leaves a cliff ahead.
export const trailZ = (x) =>
  3.6 * Math.sin(x * 0.042 + 0.6) +
  1.6 * Math.sin(x * 0.093 + 2) -
  smooth(292, 310, x) * 90 -
  smooth(305, 400, x) * 320;
export const edgeZ = (x) =>
  trailZ(x) + 6.2 + 1.1 * Math.sin(x * 0.23) + 1.6 * (noise(x * 0.35, 3) - 0.5);

// How far you can go: in line with the houses at the back, to the cliff edge or the water in front.
export const backZ = (x) => trailZ(x) - lerp(13, 7, smooth(18, 30, x));
export const frontZ = (x) => edgeZ(x) - 0.6 + smooth(0.93, 1, beach(x)) * 6.4;

export function groundY(x, z) {
  const back = trailZ(x) - z;
  const top =
    topY(x) +
    smooth(14, 66, back) * 8.5 * (0.35 + noise(x * 0.03, z * 0.04 + 9)) +
    (noise(x * 0.3, z * 0.3) - 0.5) * 0.35 * smooth(3, 9, back);
  const past = Math.max(0, z - edgeZ(x));
  return top - ((top + 3) * past * beach(x)) / BEACH;
}

function cliffPoint(x, f, out) {
  const top = groundY(x, edgeZ(x)),
    b = beach(x),
    y = lerp(top, -3, f);
  const ledge =
    (0.9 * Math.floor(f * 5)) / 5 +
    1.5 * (noise(x * 0.45, y * 0.8) - 0.4) * Math.min(1, f * 5) +
    1.0 * (noise(x * 0.13, 40) - 0.5) * f * 4;
  return out.set(x, y, edgeZ(x) + lerp(0.2 + f * 2 + ledge, f * BEACH, b));
}
const tmp = new THREE.Vector3();
export function shoreZ(x) {
  const top = groundY(x, edgeZ(x));
  return cliffPoint(x, top / (top + 3), tmp).z;
}

const strata = [
  '#8a959e',
  '#74808b',
  '#a8b1b5',
  '#5d6874',
  '#b9b8ae',
  '#4f5a66',
  '#828d96',
  '#434d59',
].map(C);

export function buildLand() {
  const x0 = -110,
    x1 = 400,
    step = 0.95,
    cols = Math.round((x1 - x0) / step);
  const inland = 22,
    cliff = 13;
  const rowsAt = (x) => {
    const pts = [],
      tz = trailZ(x),
      far = tz - 74;
    for (let i = 0; i < inland; i++) {
      const t = 1 - i / inland;
      pts.push(tz - 1.15 - t ** 1.7 * (tz - 1.15 - far));
    }
    pts.push(tz - 0.75, tz + 0.75, tz + 1.15, tz + 3.2, edgeZ(x) - 0.7, edgeZ(x));
    const out = pts.map((z) => new THREE.Vector3(x, groundY(x, z), z));
    for (let k = 1; k <= cliff; k++) out.push(cliffPoint(x, k / cliff, new THREE.Vector3()));
    return out;
  };
  const pos = [],
    col = [];
  const grassA = C('#74ab6c'),
    grassB = C('#a3c680'),
    grassC = C('#52946b'),
    sand = C('#eee9d3'),
    wet = C('#b9b8a8'),
    path = C('#e4e2d2'),
    pathB = C('#d2d1c0'),
    dark = C('#333c48');
  const c = new THREE.Color();
  const face = (a, b, d, r) => {
    const x = (a.x + b.x + d.x) / 3,
      y = (a.y + b.y + d.y) / 3,
      z = (a.z + b.z + d.z) / 3,
      n = noise(x * 0.8, z * 0.8 + r),
      bt = beach(x);
    const onTrail = x < TRAIL_END + 1;
    if (r === inland && onTrail) c.copy(path).lerp(pathB, n);
    else if (r < inland + 5) {
      const p = noise(x * 0.07, z * 0.09);
      c.copy(grassA).lerp(p > 0.5 ? grassB : grassC, Math.abs(p - 0.5) * 1.7 + n * 0.25);
      if (r === inland + 4) c.lerp(sand, 0.35);
      c.lerp(sand, bt * (1 - smooth(9, 22, trailZ(x) - z)) * 0.95);
      if (onTrail && (r === inland - 1 || r === inland + 1)) c.lerp(path, 0.45);
    } else {
      const band = y * 1.15 + x * 0.05 + noise(x * 0.12, 7) * 2.4 + 40;
      c.copy(strata[Math.floor(band) % strata.length]).multiplyScalar(0.86 + n * 0.28);
      c.lerp(dark, smooth(1.3, -0.4, y) * 0.75);
      const s = sand.clone().lerp(wet, smooth(0.5, -0.1, y));
      c.lerp(s, bt);
    }
    for (const v of [a, b, d]) {
      pos.push(v.x, v.y, v.z);
      col.push(c.r, c.g, c.b);
    }
  };
  let prev = rowsAt(x0);
  for (let i = 1; i <= cols; i++) {
    const cur = rowsAt(x0 + i * step);
    for (let r = 0; r < cur.length - 1; r++) {
      face(prev[r], prev[r + 1], cur[r], r);
      face(cur[r], prev[r + 1], cur[r + 1], r);
    }
    prev = cur;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
  m.receiveShadow = true;
  return m;
}
