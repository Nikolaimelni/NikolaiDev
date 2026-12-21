// The places along the trail. Each returns { act, update } and draws itself into its own group.
import * as THREE from 'three';
import { awning, ball, box, COL, cyl, fit, fuse, glow, house, mat, mesh, sign } from './props.js';
import { C, groundY, lerp, trailZ } from './terrain.js';

const V = (x, y) => new THREE.Vector2(x, y);

const glyphs = {
  N: [
    [0, 0],
    [0.3, 0],
    [0.3, 0.8],
    [0.72, 0],
    [1.02, 0],
    [1.02, 1.4],
    [0.72, 1.4],
    [0.72, 0.6],
    [0.3, 1.4],
    [0, 1.4],
  ],
  I: [
    [0, 0],
    [0.32, 0],
    [0.32, 1.4],
    [0, 1.4],
  ],
  K: [
    [0, 0],
    [0.3, 0],
    [0.3, 0.45],
    [0.42, 0.6],
    [0.72, 0],
    [1.08, 0],
    [0.63, 0.85],
    [1.04, 1.4],
    [0.68, 1.4],
    [0.3, 0.87],
    [0.3, 1.4],
    [0, 1.4],
  ],
  L: [
    [0, 0],
    [0.84, 0],
    [0.84, 0.29],
    [0.3, 0.29],
    [0.3, 1.4],
    [0, 1.4],
  ],
  A: [
    [0, 0],
    [0.31, 0],
    [0.4, 0.3],
    [0.76, 0.3],
    [0.85, 0],
    [1.16, 0],
    [0.75, 1.4],
    [0.41, 1.4],
  ],
};
function glyph(ch) {
  let s;
  if (ch === 'O') {
    s = new THREE.Shape();
    s.absellipse(0.6, 0.7, 0.6, 0.72, 0, Math.PI * 2, false);
    const h = new THREE.Path();
    h.absellipse(0.6, 0.7, 0.29, 0.41, 0, Math.PI * 2, true);
    s.holes.push(h);
    s.w = 1.2;
  } else {
    s = new THREE.Shape(glyphs[ch].map(([x, y]) => V(x, y)));
    s.w = Math.max(...glyphs[ch].map((p) => p[0]));
  }
  if (ch === 'A') s.holes.push(new THREE.Path([V(0.48, 0.56), V(0.58, 0.95), V(0.68, 0.56)]));
  return s;
}

const build = {
  // NIKOLAI in letters you can walk into and knock over
  hello(g, w) {
    const letters = [],
      here = new THREE.Vector3();
    let x = -8.2;
    g.rotation.y = -0.62;
    g.position.z -= 1.2;
    for (const ch of 'NIKOLAI') {
      const s = glyph(ch),
        k = 2.55,
        p = new THREE.Group(),
        geo = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false, curveSegments: 18 });
      geo.translate(-s.w / 2, 0, -0.15);
      const m = new THREE.Mesh(geo, [mat(COL.white), mat(COL.cobalt)]);
      m.scale.setScalar(k);
      m.castShadow = m.receiveShadow = true;
      p.add(m);
      const cx = x + (s.w * k) / 2;
      p.position.set(cx, w.y(cx * 0.81, cx * 0.58 - 1.2) - 0.05, 0);
      x += s.w * k + 0.62;
      p.userData = { a: 0, v: 0, down: 0, side: -1 };
      m.userData.hit = () => push(p, -1, 5);
      g.add(p);
      letters.push(p);
    }
    const push = (p, side, f) => {
      const u = p.userData;
      if (u.down) return;
      u.side = side;
      u.v = f;
      u.down = 0.01;
    };
    return {
      act() {
        for (const [i, p] of letters.entries())
          w.fx.later(0.09 * i + 0.01, () => push(p, i % 2 ? 1 : -1, 4.2));
      },
      update(dt) {
        g.worldToLocal(here.copy(w.walker.position));
        for (const p of letters) {
          const u = p.userData,
            lx = here.x - p.position.x,
            lz = here.z;
          if (Math.abs(lx) < 1.5 && Math.abs(lz) < 0.9) push(p, lz > 0 ? -1 : 1, 5);
          if (u.down) {
            u.down += dt;
            if (u.down < 4) {
              u.v += Math.sin(u.a + 0.12) * 16 * dt;
              u.a += u.v * dt;
              if (u.a > 1.5) {
                u.a = 1.5;
                u.v *= -0.32;
              }
              if (u.a < 0) u.a = 0;
            } else {
              u.a = lerp(u.a, 0, 1 - Math.exp(-dt * 3.5));
              if (u.a < 0.004) {
                u.a = u.v = u.down = 0;
              }
            }
            p.rotation.x = u.a * u.side;
          }
        }
      },
    };
  },

  // A rocket put together from plugin modules. Shipping it starts the next build.
  brainrocket(g, w) {
    house(g, 4.2, 2.6, 3.2, COL.cobalt, 6, 0, -1.6);
    cyl(g, 3.2, 3.4, 1, COL.grey, 0, 0, 0, 16);
    cyl(g, 1.8, 1.8, 0.08, COL.dark, 0, 0.52, 0, 16);
    for (const x of [-2.9, -2.1])
      for (const z of [-0.4, 0.4]) box(g, 0.1, 8.4, 0.1, COL.red, x, 4.6, z);
    for (let y = 1.6; y < 9; y += 1.4) box(g, 0.95, 0.08, 0.95, COL.red, -2.5, y, 0);
    for (const y of [3.2, 6]) box(g, 0.95, 0.14, 0.3, COL.white, -1.65, y, 0);
    for (const [c, x, y, z] of [
      [COL.yellow, -4.6, 0.35, 1.7],
      [COL.green, -4.0, 0.35, 2.5],
      [COL.pink, -4.35, 1.15, 2.05],
    ])
      box(g, 0.8, 0.8, 0.8, c, x, y, z);
    fuse(g);
    const beacon = ball(g, 0.2, new THREE.MeshBasicMaterial({ color: COL.pink }), -2.5, 9, 0);

    const PAD = 1.1;
    const rocket = new THREE.Group();
    rocket.position.y = PAD;
    g.add(rocket);
    const homes = [0, 1.3, 2.65, 4, 5.35];
    const parts = homes.map((y) => {
      const p = new THREE.Group();
      p.position.y = y;
      rocket.add(p);
      return p;
    });
    const [tail, ...rest] = parts;
    const nose = rest.pop();
    cyl(tail, 0.5, 0.8, 0.5, COL.dark, 0, -0.2, 0, 12);
    cyl(tail, 1.1, 0.95, 1.3, COL.white, 0, 0.65, 0, 16);
    const fin = new THREE.ExtrudeGeometry(
      new THREE.Shape([V(0.9, 0.1), V(1.9, -0.55), V(1.9, 0.35), V(1, 1.3)]),
      { depth: 0.12, bevelEnabled: false },
    );
    for (let i = 0; i < 4; i++)
      mesh(fin, COL.cobalt, 0, 0, 0, tail).rotation.y = (i * Math.PI) / 2 + 0.5;
    fuse(tail);
    const skins = rest.map((p) => {
      const skin = new THREE.MeshLambertMaterial({ flatShading: true });
      cyl(p, 1.1, 1.1, 1.35, skin, 0, 0.675, 0, 16);
      cyl(p, 1.15, 1.15, 0.12, COL.white, 0, 0.06, 0, 16);
      box(p, 0.6, 0.6, 0.1, COL.white, 0, 0.75, 1.09);
      box(p, 0.42, 0.42, 0.1, glow, 0, 0.75, 1.13);
      return skin;
    });
    mesh(new THREE.ConeGeometry(1.1, 2.1, 16), COL.red, 0, 1.05, 0, nose);

    const flame = mesh(
      new THREE.ConeGeometry(0.6, 2.6, 10).rotateX(Math.PI).translate(0, -1.7, 0),
      new THREE.MeshBasicMaterial({ color: '#ffc14d' }),
      0,
      0,
      0,
      rocket,
    );
    const smoke = new THREE.MeshLambertMaterial({ color: '#fff', transparent: true });
    const puffs = Array.from({ length: 10 }, () => ball(g, 0.7, smoke, 0, 0, 0));
    for (const m of [flame, ...puffs]) m.castShadow = m.visible = false;

    const tones = [COL.pink, COL.green, COL.sky, COL.yellow, COL.cobalt];
    let release = 0,
      wait = 0,
      busy = false;
    const paint = () => {
      for (const [i, s] of skins.entries()) s.color.set(tones[(release + i * 2) % tones.length]);
    };
    paint();
    const assemble = () => {
      release++;
      paint();
      rocket.position.y = PAD;
      for (const m of [flame, ...puffs]) m.visible = false;
      for (const [i, p] of parts.entries()) {
        p.visible = false;
        w.fx.later(0.4 * i + 0.3, () => {
          p.visible = true;
          w.fx.tween(
            0.6,
            (k) => {
              p.position.y = homes[i] + 6 * (1 - k) ** 2;
            },
            () => {
              if (p === nose) busy = false;
            },
          );
        });
      }
    };
    const launch = () => {
      if (busy) return;
      busy = true;
      wait = 0;
      for (const m of [flame, ...puffs]) m.visible = true;
      w.fx.tween(
        3.2,
        (k) => {
          rocket.position.y = PAD + 80 * k ** 3;
          flame.scale.y = 0.8 + Math.random() * 0.5;
          smoke.opacity = 0.9 * (1 - k);
          for (const [i, p] of puffs.entries()) {
            const a = i * 0.63,
              r = 0.8 + (3 + (i % 3)) * Math.sqrt(k);
            p.position.set(Math.cos(a) * r, 0.7 + k * (1 + (i % 4) * 0.6), Math.sin(a) * r);
            p.scale.setScalar(0.5 + k * 2);
          }
        },
        assemble,
      );
    };
    return {
      act: launch,
      update(dt, t) {
        if (!busy && !w.calm) wait += dt;
        if (wait > 14) launch();
        beacon.scale.setScalar(1 + 0.35 * Math.max(0, Math.sin(t * 4)));
      },
    };
  },

  // Market stall and an SMS mast
  renumber(g, w) {
    house(g, 5, 2.9, 3.4, COL.yellow, 1.6, 0, -2.4);
    const st = new THREE.Group();
    st.position.set(-2.6, 0, 0.8);
    g.add(st);
    box(st, 3.6, 1.0, 1.2, COL.wood, 0, 0.45, 0);
    for (const x of [-1.7, 1.7]) box(st, 0.1, 2.8, 0.1, COL.wood, x, 1.4, 0.55);
    awning(st, 4, 2, COL.pink, COL.white, 0, 2.9, 0.1);
    [
      ['#f08a24', -1.2],
      ['#d8342c', -0.3],
      ['#f6c945', 0.6],
      ['#6aa84f', 1.3],
    ].forEach(([c, x]) => {
      for (let i = 0; i < 6; i++)
        ball(
          st,
          0.15,
          c,
          x + (i % 3) * 0.24 - 0.2,
          1.06 + (i > 2 ? 0.12 : 0),
          0.1 + (i > 2 ? 0.1 : 0.32),
          0,
        );
    });
    const m = new THREE.Group();
    m.position.set(5.8, 0, -0.6);
    g.add(m);
    for (const [x, z] of [
      [-0.5, -0.5],
      [0.5, -0.5],
      [0, 0.5],
    ]) {
      const l = cyl(m, 0.05, 0.07, 7, COL.grey, x / 2, 3.4, z / 2, 5);
      l.rotation.z = x * 0.14;
      l.rotation.x = -z * 0.14;
    }
    for (let i = 0; i < 5; i++)
      box(m, 0.9 - i * 0.14, 0.06, 0.9 - i * 0.14, COL.grey, 0, 1 + i * 1.3, 0);
    const lamp = ball(m, 0.22, new THREE.MeshBasicMaterial({ color: COL.pink }), 0, 7.1, 0);
    for (const a of [0, 2.1, 4.2]) {
      const p = box(m, 0.25, 1.1, 0.12, COL.white, Math.sin(a) * 0.35, 6.2, Math.cos(a) * 0.35);
      p.rotation.y = a;
    }
    fuse(st);
    fuse(m);
    const letter = sign(1.1, 0.75, (q, W, H) => {
      q.fillStyle = '#fff';
      q.fillRect(0, 0, W, H);
      q.strokeStyle = COL.cobalt;
      q.lineWidth = 7;
      q.strokeRect(4, 4, W - 8, H - 8);
      q.beginPath();
      q.moveTo(4, 4);
      q.lineTo(W / 2, H * 0.6);
      q.lineTo(W - 4, 4);
      q.stroke();
    });
    letter.material.side = THREE.DoubleSide;
    return {
      act() {
        for (let i = 0; i < 3; i++)
          w.fx.later(0.35 * i + 0.01, () => {
            const e = letter.clone();
            g.add(e);
            const to = [-10 + i * 3, 1.5, 8 + i];
            w.fx.tween(
              2,
              (k) => {
                e.position.set(
                  lerp(5.8, to[0], k),
                  lerp(7, to[1], k) + Math.sin(k * Math.PI) * 4,
                  lerp(-0.6, to[2], k),
                );
                e.rotation.z = Math.sin(k * 9) * 0.3;
                e.scale.setScalar(Math.min(1, (1 - k) * 5));
              },
              () => g.remove(e),
            );
          });
      },
      update(_dt, t) {
        lamp.scale.setScalar(1 + 0.35 * Math.max(0, Math.sin(t * 4)));
      },
    };
  },

  // A stock exchange with a live chart, and 27 flags, one per language shipped
  numfin(g, w) {
    const green = '#2f7d62';
    box(g, 7, 1, 4.4, COL.grey, 0, 0, -2.6);
    box(g, 3, 0.5, 0.7, COL.grey, 0, 0, -0.1);
    box(g, 6, 3, 3, COL.white, 0, 2, -3);
    box(g, 1.2, 2.1, 0.1, green, 0, 1.55, -1.48);
    for (const x of [-1.75, 1.75]) box(g, 0.8, 1.2, 0.1, glow, x, 2, -1.48);
    for (const x of [-2.7, -0.95, 0.95, 2.7]) {
      cyl(g, 0.23, 0.28, 2.7, COL.white, x, 1.95, -0.9, 10);
      box(g, 0.72, 0.18, 0.72, COL.white, x, 0.59, -0.9);
      box(g, 0.66, 0.18, 0.66, COL.white, x, 3.33, -0.9);
    }
    box(g, 6.7, 0.45, 4, green, 0, 3.64, -2.55);
    const roof = new THREE.Shape([V(-3.55, 0), V(3.55, 0), V(0, 1.35)]);
    mesh(
      new THREE.ExtrudeGeometry(roof, { depth: 4.1, bevelEnabled: false }),
      [mat(COL.white), mat(COL.tile)],
      0,
      3.86,
      -4.6,
      g,
    );
    cyl(g, 0.36, 0.36, 0.12, COL.yellow, 0, 4.36, -0.46, 14).rotation.x = Math.PI / 2;
    for (const [i, coins] of [2, 4, 6, 9].entries()) {
      const x = 3 + i * 0.95,
        y = w.y(x, 1.3);
      for (let j = 0; j < coins; j++)
        cyl(g, 0.4, 0.4, 0.15, j % 2 ? COL.yellow : '#dcae2c', x, y + 0.05 + j * 0.16, 1.3, 14);
    }

    const words = [
      'Stocks',
      'Ações',
      'Acciones',
      'Actions',
      'Aktien',
      'Azioni',
      'Akcje',
      'Aktier',
      'Akcie',
      'Hisseler',
      'Акції',
      'Μετοχές',
      '株式',
      '주식',
      '股票',
      'Cổ phiếu',
    ];
    let wi = 0,
      wait = 0;
    const candles = [];
    const trade = () => {
      const open = candles.at(-1)?.close ?? 100,
        close = open + (Math.random() - 0.4) * 5;
      candles.push({
        open,
        close,
        high: Math.max(open, close) + Math.random() * 1.6,
        low: Math.min(open, close) - Math.random() * 1.6,
      });
      if (candles.length > 20) candles.shift();
    };
    for (let i = 0; i < 20; i++) trade();
    const board = sign(3.8, 2.5, (q, W, H) => {
      const up = '#58dd9c',
        down = '#ff7285',
        { close } = candles.at(-1),
        change = (close / candles[0].open - 1) * 100;
      q.fillStyle = '#12352a';
      q.fillRect(0, 0, W, H);
      q.textBaseline = 'middle';
      q.fillStyle = '#fff';
      q.textAlign = 'left';
      fit(q, words[wi], 24, 46, W * 0.48, 54);
      q.fillStyle = change < 0 ? down : up;
      q.textAlign = 'right';
      fit(q, `${change < 0 ? '' : '+'}${change.toFixed(1)}%`, W - 24, 46, W * 0.4, 48);

      const top = 96,
        bottom = H - 24,
        max = Math.max(...candles.map((c) => c.high)),
        min = Math.min(...candles.map((c) => c.low)),
        y = (v) => bottom - ((v - min) / (max - min)) * (bottom - top),
        step = (W - 48) / candles.length;
      q.fillStyle = '#2b5546';
      for (let i = 0; i < 4; i++) q.fillRect(24, top + (i * (bottom - top)) / 3, W - 48, 2);
      for (const [i, c] of candles.entries()) {
        const x = 24 + i * step;
        q.fillStyle = c.close < c.open ? down : up;
        q.fillRect(x + step / 2 - 1.5, y(c.high), 3, y(c.low) - y(c.high));
        q.fillRect(
          x + 4,
          y(Math.max(c.open, c.close)),
          step - 8,
          Math.max(3, Math.abs(y(c.open) - y(c.close))),
        );
      }
    });
    board.position.set(-3.9, 2.5, 1.6);
    board.rotation.y = -0.12;
    g.add(board);
    box(g, 4.05, 2.75, 0.1, COL.wood, -3.9, 2.5, 1.53).rotation.y = -0.12;
    box(g, 0.15, 2.4, 0.15, COL.wood, -5.3, 0.4, 1.23);
    box(g, 0.15, 2.4, 0.15, COL.wood, -2.5, 0.4, 1.57);
    fuse(g);
    const poles = [
      [-7, 1.9],
      [0, 2.4],
      [7, 1.9],
    ];
    for (const [x, z] of poles) cyl(g, 0.08, 0.1, 6, COL.wood, x, 2.8, z, 6);
    const flags = Array.from({ length: 27 }, (_, i) => {
      const s = i < 14 ? 0 : 1,
        k = s ? (i - 13.5) / 13 : (i + 0.5) / 14,
        a = poles[s],
        b = poles[s + 1];
      return {
        x: lerp(a[0], b[0], k),
        y: 5.7 - Math.sin(k * Math.PI) * 1.1,
        z: lerp(a[1], b[1], k),
        spin: 0,
      };
    });
    // A flag is two strips of cloth. All the left ones are one mesh, all the right ones another.
    const strips = [-0.1, 0.1].map((x) => {
      const m = new THREE.InstancedMesh(
        new THREE.PlaneGeometry(0.2, 0.52).translate(x, -0.26, 0),
        new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }),
        flags.length,
      );
      m.receiveShadow = true;
      g.add(m);
      return m;
    });
    const tones = [COL.pink, COL.yellow, COL.cobalt, '#fff', COL.green, COL.red, COL.sky].map(C);
    const dye = (i) => {
      for (const [j, m] of strips.entries()) {
        m.setColorAt(i, tones[(i + j * 3 + wi * 2) % 7]);
        m.instanceColor.needsUpdate = true;
      }
    };
    const o = new THREE.Object3D();
    const wave = (t) => {
      for (const [i, f] of flags.entries()) {
        o.position.set(f.x, f.y, f.z);
        o.rotation.set(Math.sin(t * 3 + i * 0.7) * 0.28 + 0.1, f.spin, 0);
        o.updateMatrix();
        for (const m of strips) m.setMatrixAt(i, o.matrix);
      }
      for (const m of strips) m.instanceMatrix.needsUpdate = true;
    };
    for (const i of flags.keys()) dye(i);
    wave(0);
    return {
      act() {
        wi = (wi + 1) % words.length;
        board.redraw();
        for (const [i, f] of flags.entries())
          w.fx.tween(
            0.03 * i + 0.3,
            (k) => {
              f.spin = k * Math.PI * 2;
            },
            () => {
              f.spin = 0;
              dye(i);
            },
          );
      },
      update(dt, t) {
        wait += dt;
        if (wait > 1.2) {
          wait = 0;
          trade();
          board.redraw();
        }
        wave(t);
      },
    };
  },
};

// What you cannot walk through, relative to each place: [x, z, radius] or [x, z, half width, half depth]
const SOLID = {
  brainrocket: [
    [0, 0, 3.4],
    [-4.3, 2.1, 0.9],
    [6, -1.6, 2.15, 1.65],
  ],
  renumber: [
    [1.6, -2.4, 2.55, 1.75],
    [-2.6, 0.45, 1.85, 1.1],
    [5.8, -0.6, 0.6],
  ],
  numfin: [
    [0, -2.4, 3.6, 2.6],
    [-3.9, 0.75, 2.05, 1.05],
    [4.45, 1.3, 1.9, 0.45],
    [-7, 1.9, 0.15],
    [0, 2.4, 0.15],
    [7, 1.9, 0.15],
  ],
};

// x is the place on the trail, hook is where its sign hangs: [x, y] from the middle of the place.
// camera is how far left, up and in front of it the camera stands, aim is how high it looks.
export const STOPS = [
  { id: 'hello', x: 6 },
  { id: 'brainrocket', x: 40, hook: [0, 10], aim: 3.7 },
  { id: 'renumber', x: 72, hook: [0, 5.6] },
  { id: 'numfin', x: 104, hook: [0, 6.6] },
].map((s) => ({
  camera: [12, 5.4, 18.5],
  aim: 2.5,
  ...s,
  z: trailZ(s.x) - 6.4,
  stand: s.x - 2.5,
  solid: (SOLID[s.id] ?? []).map(([a, b, ...r]) => [s.x + a, trailZ(s.x) - 6.4 + b, ...r]),
}));

export function buildStops(scene, world) {
  for (const s of STOPS) {
    const g = new THREE.Group(),
      y0 = groundY(s.x, s.z);
    s.group = g;
    g.position.set(s.x, y0, s.z);
    scene.add(g);
    Object.assign(s, build[s.id](g, { ...world, y: (x, z) => groundY(s.x + x, s.z + z) - y0 }));
    g.traverse((m) => {
      m.userData.stop = s;
    });
  }
}
