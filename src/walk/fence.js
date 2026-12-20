import * as THREE from 'three';
import { edgeZ, groundY, lerp, TRAIL_END, TRAIL_START, trailZ } from './terrain.js';

const rim = (x) => edgeZ(x) - 0.25;
const row = (spans, at) => Array.from({ length: spans + 1 }, (_, i) => at(i / spans));

// A knee-high rope across the start of the trail and round the cliff by the lighthouse.
// Elsewhere shrubs and the cliff itself show where the walk ends.
function lines() {
  const west = TRAIL_START - 0.35,
    east = TRAIL_END + 0.35;
  return [
    row(8, (t) => [west, lerp(trailZ(west) - 12, rim(west), t)]),
    [
      ...row(5, (t) => [east, lerp(trailZ(east) - 5.6, rim(east), t)]),
      ...row(8, (t) => [lerp(east, east - 20, t), rim(lerp(east, east - 20, t))]).slice(1),
    ],
  ];
}

export function buildFence(scene) {
  const posts = [],
    ropes = [];
  for (const line of lines()) {
    const tops = line.map(([x, z]) => new THREE.Vector3(x, groundY(x, z) + 0.6, z));
    posts.push(...tops);
    for (let i = 1; i < tops.length; i++) ropes.push([tops[i - 1], tops[i]]);
  }

  const o = new THREE.Object3D();
  const stamp = (geometry, color, list, place) => {
    const m = new THREE.InstancedMesh(
      geometry,
      new THREE.MeshLambertMaterial({ color, flatShading: true }),
      list.length,
    );
    for (const [i, item] of list.entries()) {
      place(item);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.castShadow = true;
    m.frustumCulled = false;
    scene.add(m);
  };
  stamp(new THREE.CylinderGeometry(0.06, 0.07, 1, 6), '#8f7a5c', posts, (p) => {
    o.position.copy(p);
    o.position.y -= 0.44;
  });
  const sag = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 0, -0.5),
    new THREE.Vector3(0, -0.36, 0),
    new THREE.Vector3(0, 0, 0.5),
  );
  stamp(new THREE.TubeGeometry(sag, 6, 0.025, 4), '#d9cfb8', ropes, ([from, to]) => {
    o.position.lerpVectors(from, to, 0.5);
    o.lookAt(to);
    o.scale.z = from.distanceTo(to);
  });
}
