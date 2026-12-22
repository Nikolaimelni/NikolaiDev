// The game: butterflies along the trail. Click one and the cat catches it once it is low.
// Caught ones are not hurt, they keep circling the cat and settle at the lighthouse.
import * as THREE from 'three';
import { groundY, lerp, trailZ } from './terrain.js';

const SPOTS = [
  [8.5, 2.2],
  [22, -1.6],
  [56, 1.8],
  [62, -2],
  [88, 1.4],
  [121, -2.2],
  [156, 1.6],
  [163, -1.8],
  [195, 2],
  [250, -1.6],
];
const COLORS = ['#f7cf35', '#ffffff', '#ff86a6', '#58a6f2'];

export function buildButterflies(scene) {
  const wing = new THREE.Shape();
  wing.moveTo(0, 0.05);
  wing.bezierCurveTo(0.12, 0.42, 0.55, 0.5, 0.52, 0.18);
  wing.bezierCurveTo(0.5, 0.02, 0.3, 0, 0.22, -0.02);
  wing.bezierCurveTo(0.42, -0.08, 0.36, -0.4, 0.18, -0.34);
  wing.bezierCurveTo(0.06, -0.3, 0.02, -0.12, 0, -0.05);
  const geo = new THREE.ShapeGeometry(wing, 6).rotateX(-Math.PI / 2),
    body = new THREE.BoxGeometry(0.05, 0.05, 0.5),
    dark = new THREE.MeshLambertMaterial({ color: '#33302e' }),
    ball = new THREE.SphereGeometry(1.05, 8, 6);
  const mats = COLORS.map(
    (c) =>
      new THREE.MeshLambertMaterial({
        color: c,
        emissive: c,
        emissiveIntensity: 0.25,
        side: THREE.DoubleSide,
      }),
  );
  const all = SPOTS.map(([x, off], i) => {
    const g = new THREE.Group(),
      wings = [1, -1].map((s) => {
        const w = new THREE.Mesh(geo, mats[i % 4]);
        w.scale.x = s;
        w.castShadow = true;
        g.add(w);
        return w;
      });
    g.add(new THREE.Mesh(body, dark));
    const grab = new THREE.Mesh(ball, dark);
    grab.visible = false;
    g.add(grab);
    scene.add(g);
    const b = { g, wings, i, x, z: trailZ(x) + off, caught: false, h: 1 };
    grab.userData.butterfly = g.userData.butterfly = b;
    g.position.set(x, groundY(x, b.z) + 1, b.z);
    return b;
  });
  const to = new THREE.Vector3();
  return {
    all,
    groups: () => all.filter((b) => !b.caught).map((b) => b.g),
    count: () => all.filter((b) => b.caught).length,
    nearest(p, max) {
      let best = null;
      for (const b of all) {
        const d = Math.hypot(b.g.position.x - p.x, b.g.position.z - p.z);
        if (!b.caught && d < max) {
          max = d;
          best = b;
        }
      }
      return best;
    },
    update(dt, t, cat, lamp, night) {
      mats.forEach((m) => {
        m.emissiveIntensity = 0.25 + night * 0.7;
      });
      for (const b of all) {
        const p = b.g.position,
          k = t * 0.7 + b.i * 2.1;
        if (b.caught) {
          const c = lamp ?? cat,
            r = lamp ? 2.6 + (b.i % 3) * 0.5 : 0.9 + (b.i % 3) * 0.25,
            a = t * (lamp ? 0.9 : 1.6) + b.i * 0.63;
          to.set(
            c.x + Math.cos(a) * r,
            c.y + (lamp ? 0 : 1.5) + Math.sin(t * 2 + b.i) * 0.3,
            c.z + Math.sin(a) * r,
          );
          p.lerp(to, 1 - Math.exp(-dt * (lamp ? 1.4 : 5)));
        } else {
          // about three seconds near the flowers, then as long out of reach
          const up = Math.min(1, Math.max(0, Math.sin(k * 1.1) * 1.6 + 0.35));
          b.h = lerp(b.h, lerp(0.75, 3, up), 1 - Math.exp(-dt * 3.2));
          const x = b.x + Math.sin(k * 0.9) * 1.1,
            z = b.z + Math.cos(k * 0.7) * 0.7;
          to.set(x, groundY(x, z) + b.h + Math.sin(t * 5 + b.i) * 0.08, z);
          p.lerp(to, 1 - Math.exp(-dt * 4));
        }
        b.g.rotation.y = -k * 0.9 + 1;
        const f = 0.25 + Math.abs(Math.sin(t * 11 + b.i)) * 1.05;
        b.wings[0].rotation.z = f;
        b.wings[1].rotation.z = -f;
      }
    },
  };
}
