// The eight places along the trail. Each returns { act, update } and draws itself into its own group.
import * as THREE from 'three';
import { awning, ball, box, COL, cyl, fit, fuse, glow, house, mat, mesh, sign } from './props.js';
import { C, clamp, groundY, lerp, trailZ } from './terrain.js';

const V = (x, y) => new THREE.Vector2(x, y);
const PINS = [COL.red, COL.yellow, COL.cobalt, COL.green];
const MAX_DOTS = 60;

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

  // City map with quests to drop
  sendquest(g, w) {
    const slab = new THREE.Group();
    slab.position.set(0, 1.5, -0.4);
    slab.rotation.x = 0.42;
    g.add(slab);
    box(slab, 9.4, 0.35, 6.4, COL.wood, 0, -0.2, 0);
    for (const [x, z, h] of [
      [-4, 2.6, 1.2],
      [4, 2.6, 1.2],
      [-4, -2.6, 3.4],
      [4, -2.6, 3.4],
    ])
      box(g, 0.25, h, 0.25, COL.wood, x, h / 2 - 0.3, z);
    const map = sign(
      9,
      6,
      (q, W, H) => {
        q.fillStyle = '#eef2ec';
        q.fillRect(0, 0, W, H);
        q.save();
        q.translate(W / 2, H / 2);
        q.rotate(-0.12);
        q.translate(-W / 2, -H / 2);
        for (let i = -1; i < 13; i++)
          for (let j = -1; j < 9; j++) {
            const n = Math.abs(Math.sin(i * 12.9 + j * 78.2));
            q.fillStyle = n > 0.85 ? '#b5dba8' : n > 0.5 ? '#d9e0e2' : '#cbd5d9';
            q.fillRect(i * 74 + 6, j * 74 + 6, n > 0.7 ? 62 : 136, 62);
          }
        q.strokeStyle = '#fff';
        q.lineWidth = 20;
        q.beginPath();
        q.moveTo(-60, 120);
        q.lineTo(W + 60, 420);
        q.moveTo(330, -60);
        q.lineTo(520, H + 80);
        q.stroke();
        q.restore();
        q.fillStyle = '#7cc6ea';
        q.beginPath();
        q.moveTo(0, H);
        q.lineTo(0, H * 0.78);
        q.bezierCurveTo(W * 0.3, H * 0.62, W * 0.55, H * 0.98, W, H * 0.8);
        q.lineTo(W, H);
        q.fill();
      },
      100,
    );
    map.rotation.x = -Math.PI / 2;
    map.receiveShadow = true;
    slab.add(map);
    const head = new THREE.SphereGeometry(0.42, 14, 10),
      cone = new THREE.ConeGeometry(0.33, 0.9, 14),
      hole = new THREE.SphereGeometry(0.17, 8, 6);
    cone.rotateX(Math.PI);
    const pins = [],
      dots = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.16, 0.06, 0.16),
        new THREE.MeshLambertMaterial({ color: COL.dark, flatShading: true }),
        MAX_DOTS,
      ),
      spot = new THREE.Matrix4();
    dots.castShadow = dots.receiveShadow = true;
    slab.add(dots);
    let count = 0;
    const drop = (x, z, inst) => {
      if (pins.length > 6) slab.remove(pins.shift());
      const p = new THREE.Group(),
        c = PINS[++count % PINS.length];
      mesh(cone, c, 0, 0.5, 0, p);
      mesh(head, c, 0, 1.12, 0, p);
      mesh(hole, '#fff', 0, 1.14, 0.34, p);
      p.position.set(x, inst ? 0 : 9, z);
      slab.add(p);
      pins.push(p);
      if (!inst)
        w.fx.tween(0.9, (k) => {
          const b = k < 0.6 ? 1 - (k / 0.6) ** 2 : 0.09 * Math.sin(((k - 0.6) / 0.4) * Math.PI);
          p.position.y = b * 9;
        });
      let n = 0;
      for (let i = 1; i < pins.length; i++) {
        const a = pins[i - 1].position,
          b = pins[i].position,
          m = Math.min(12, Math.round(Math.hypot(a.x - b.x, a.z - b.z) / 0.45));
        for (let k = 1; k < m && n < MAX_DOTS; k++) {
          spot.makeTranslation(lerp(a.x, b.x, k / m), 0.05, lerp(a.z, b.z, k / m));
          dots.setMatrixAt(n++, spot);
        }
      }
      dots.count = n;
      dots.instanceMatrix.needsUpdate = true;
      dots.computeBoundingSphere();
    };
    drop(-3, 1.1, 1);
    drop(-0.8, -1.4, 1);
    drop(2.4, -0.3, 1);
    map.userData.hit = (e) => {
      const p = slab.worldToLocal(e.point.clone());
      drop(clamp(p.x, -4.1, 4.1), clamp(p.z, -2.7, 2.7));
    };
    return {
      act() {
        drop((Math.random() - 0.5) * 7.6, (Math.random() - 0.5) * 4.4);
      },
    };
  },

  // The world, with the long trails on it
  longwalks(g) {
    cyl(g, 1.0, 1.5, 0.9, COL.wood, 0, 0.3, 0, 12);
    const arc = mesh(new THREE.TorusGeometry(3.05, 0.09, 6, 40, Math.PI), COL.yellow, 0, 3.9, 0, g);
    arc.rotation.z = Math.PI / 2 - 0.4;
    cyl(g, 0.12, 0.12, 0.8, COL.yellow, 0, 0.9, 0, 6);
    fuse(g);
    const tilt = new THREE.Group();
    tilt.position.y = 3.9;
    tilt.rotation.z = -0.4;
    g.add(tilt);
    const s = new THREE.Group();
    tilt.add(s);
    mesh(new THREE.IcosahedronGeometry(2.7, 4), '#2a62c9', 0, 0, 0, s);
    const pt = (lat, lon, r) => {
      const a = (lat * Math.PI) / 180,
        o = (lon * Math.PI) / 180;
      return new THREE.Vector3(
        Math.cos(a) * Math.cos(o) * r,
        Math.sin(a) * r,
        -Math.cos(a) * Math.sin(o) * r,
      );
    };
    const cells = [];
    LAND.split(' ').forEach((row, j) => {
      const lat = 88 - j * 4;
      row
        .split('.')
        .map((p) => parseInt(p, 36).toString(2).padStart(30, '0'))
        .join('')
        .split('')
        .forEach((b, i) => {
          if (b === '1') cells.push([lat, -178 + i * 4]);
        });
    });
    const im = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.2, 0.2, 0.1),
        new THREE.MeshLambertMaterial({ flatShading: true }),
        cells.length,
      ),
      o = new THREE.Object3D();
    cells.forEach(([la, lo], i) => {
      o.position.copy(pt(la, lo, 2.72));
      o.lookAt(0, 0, 0);
      o.scale.set(Math.max(0.12, Math.cos((la * Math.PI) / 180)), 1, 1);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
      im.setColorAt(
        i,
        C(Math.abs(la) > 62 ? '#f4f4ee' : Math.abs(la) < 30 && i % 3 ? '#d9c67a' : '#8dbb62'),
      );
    });
    s.add(im);
    const trails = [
      [
        [43.2, -1.2],
        [42.6, -5],
        [42.9, -8.5],
      ],
      [
        [-34.4, 172.7],
        [-39, 175.6],
        [-41.3, 174],
        [-46.6, 168.3],
      ],
      [
        [34.6, -84.2],
        [39.3, -77.7],
        [45.9, -68.9],
      ],
      [
        [32.6, -116.5],
        [38, -119.5],
        [44, -121.7],
        [49, -120.8],
      ],
    ];
    for (const t of trails) {
      const c = new THREE.CatmullRomCurve3(t.map(([a, b]) => pt(a, b, 2.86)));
      mesh(
        new THREE.TubeGeometry(c, 16, 0.055, 5),
        new THREE.MeshBasicMaterial({ color: COL.pink }),
        0,
        0,
        0,
        s,
      );
      for (const e of [t[0], t.at(-1)]) {
        const q = pt(...e, 2.88);
        mesh(
          new THREE.SphereGeometry(0.1, 8, 6),
          new THREE.MeshBasicMaterial({ color: COL.pink }),
          q.x,
          q.y,
          q.z,
          s,
        );
      }
    }
    let v = 0.12;
    s.rotation.y = -2.9;
    return {
      act() {
        v += 7;
      },
      update(dt) {
        v = lerp(v, 0.12, 1 - Math.exp(-dt * 0.8));
        s.rotation.y += v * dt;
      },
    };
  },

  // A web page in a browser window that keeps changing its width
  reflow(g, w) {
    const f = new THREE.Group();
    f.position.set(0, 0.7, 0);
    g.add(f);
    const L = box(f, 0.25, 6.4, 0.7, COL.dark, 0, 2.6, 0),
      R = box(f, 0.25, 6.4, 0.7, COL.dark, 0, 2.6, 0),
      B = box(f, 1, 0.25, 0.7, COL.dark, 0, -0.45, 0),
      T = box(f, 1, 0.8, 0.7, COL.dark, 0, 6.05, 0),
      back = box(f, 1, 6.2, 0.06, '#eef2f5', 0, 2.65, -0.3),
      address = box(f, 1, 0.4, 0.06, '#eef2f5', 0.6, 6.05, 0.36);
    const buttons = [COL.red, COL.yellow, COL.green].map((c) => ball(f, 0.14, c, 0, 6.05, 0.36));

    const line = (q, x, y, w) => q.fillRect(x, y, w, 12);
    // Width, colour and what is printed on it. Every block is H high.
    const H = 1.1;
    const parts = [
      [
        2.2,
        COL.cobalt,
        (q, w, h) => {
          q.textAlign = 'center';
          q.textBaseline = 'middle';
          fit(q, 'Hello!', w / 2, h / 2 + 3, w * 0.8, 60);
        },
      ],
      [
        1.4,
        COL.sky,
        (q, w, h) => {
          q.beginPath();
          q.arc(w * 0.74, h * 0.3, 11, 0, 7);
          q.moveTo(8, h - 12);
          q.lineTo(w * 0.36, h * 0.32);
          q.lineTo(w * 0.56, h * 0.66);
          q.lineTo(w * 0.7, h * 0.5);
          q.lineTo(w - 8, h - 12);
          q.fill();
        },
      ],
      [
        1.9,
        COL.green,
        (q, w) => {
          line(q, 18, 24, w - 36);
          line(q, 18, 48, w - 36);
          line(q, 18, 72, w * 0.5);
        },
      ],
      [
        1.2,
        COL.red,
        (q, w, h) => {
          q.beginPath();
          q.moveTo(w * 0.34, h * 0.24);
          q.lineTo(w * 0.76, h * 0.5);
          q.lineTo(w * 0.34, h * 0.76);
          q.fill();
        },
      ],
      [
        2.7,
        '#8a7fd0',
        (q, w, h) => {
          q.fillRect(16, 18, h - 36, h - 36);
          line(q, h, 28, w - h - 20);
          line(q, h, 54, w - h - 60);
        },
      ],
      [
        1.5,
        COL.pink,
        (q, w, h) => {
          q.textAlign = 'center';
          q.textBaseline = 'middle';
          fit(q, 'Buy', w / 2, h / 2 + 3, w * 0.8, 52);
        },
      ],
      [
        1.2,
        COL.yellow,
        (q, w, h) => {
          q.fillStyle = COL.dark;
          q.textAlign = 'center';
          q.textBaseline = 'middle';
          fit(q, '€9', w / 2, h / 2 + 3, w * 0.8, 52);
        },
      ],
    ];
    const blocks = parts.map(([w, c, print]) => {
      const m = box(f, w, H, 0.55, c, 0, 0, 0.05);
      const face = sign(
        w,
        H,
        (q, W, h) => {
          q.fillStyle = c;
          q.fillRect(0, 0, W, h);
          q.fillStyle = '#fff';
          print(q, W, h);
        },
        96,
      );
      face.position.z = 0.28;
      m.add(face);
      return m;
    });
    // The rest of the page is plain text, as much of it as there is room for.
    const text = Array.from({ length: 9 }, () => box(f, 1, 0.13, 0.06, '#b9c3cb', 0, 0, -0.24));

    let W = 9.2,
      cur = 9.2,
      wait = 0;
    // Two, three and four rows. A narrower frame would need more than its height holds.
    const widths = [9.2, 6.4, 4.3, 6.4];
    let n = 0;
    const flip = () => {
      wait = 0;
      n = (n + 1) % 4;
      W = widths[n];
    };
    const gap = 0.2;
    const layout = (width) => {
      let x = gap,
        y = gap;
      return parts.map(([w]) => {
        if (x + w + gap > width + 0.001 && x > gap) {
          x = gap;
          y += H + gap;
        }
        const p = [x + w / 2 - width / 2, 5.6 - y - H / 2];
        x += w + gap;
        return p;
      });
    };
    return {
      act() {
        flip();
      },
      update(dt) {
        if (!w.calm) wait += dt;
        if (wait > 4) flip();
        cur = lerp(cur, W, 1 - Math.exp(-dt * 6));
        L.position.x = -cur / 2 - 0.12;
        R.position.x = cur / 2 + 0.12;
        B.scale.x = T.scale.x = cur + 0.5;
        back.scale.x = cur;
        address.scale.x = cur - 1.6;
        for (const [i, b] of buttons.entries()) b.position.x = -cur / 2 + 0.2 + i * 0.4;
        const p = layout(cur),
          e = 1 - Math.exp(-dt * 9);
        for (const [i, b] of blocks.entries()) {
          const d = Math.abs(b.position.y - p[i][1]) + Math.abs(b.position.x - p[i][0]);
          const room = (cur - parts[i][0]) / 2;
          b.position.x = clamp(lerp(b.position.x, p[i][0], e), -room, room);
          b.position.y = lerp(b.position.y, p[i][1], e);
          b.position.z = 0.05 + Math.min(0.9, d * 0.3);
        }
        const under = p.at(-1)[1] - H / 2 - 0.4;
        for (const [i, t] of text.entries()) {
          const w = (cur - gap * 2) * (i % 4 === 3 ? 0.55 : 1);
          t.scale.x = w;
          t.position.x = w / 2 - cur / 2 + gap;
          t.position.y = under - i * 0.36;
          t.visible = t.position.y > -0.1;
        }
      },
    };
  },

  // Lighthouse: the end of the trail
  contact(g, w) {
    house(g, 5.6, 2.8, 3.4, COL.red, 4.4, 0, -1.4);
    const T = new THREE.Group();
    T.position.set(-1.4, 0, -2);
    g.add(T);
    cyl(T, 1.35, 1.9, 9.4, COL.white, 0, 4.2, 0, 16);
    cyl(T, 1.88, 1.98, 1.3, COL.red, 0, 0.3, 0, 16);
    cyl(T, 1.52, 1.6, 1.2, COL.red, 0, 5.4, 0, 16);
    cyl(T, 1.95, 1.7, 0.35, COL.dark, 0, 9, 0, 16);
    const lampM = new THREE.MeshBasicMaterial({ color: '#fff8d6' });
    g.userData.lamp = [-1.4, 9.9, -2];
    cyl(T, 0.95, 0.95, 1.5, lampM, 0, 9.9, 0, 12);
    mesh(new THREE.ConeGeometry(1.35, 1.2, 16), COL.red, 0, 11.2, 0, T);
    ball(T, 0.2, COL.yellow, 0, 11.9, 0);
    for (let i = 0; i < 12; i++)
      cyl(
        T,
        0.04,
        0.04,
        0.8,
        COL.white,
        Math.sin((i / 12) * 6.283) * 1.8,
        9.5,
        Math.cos((i / 12) * 6.283) * 1.8,
        4,
      );
    box(T, 0.9, 1.9, 0.2, COL.dark, 0, 0.9, 1.88);
    box(T, 0.5, 0.7, 0.2, glow, 0, 4.0, 1.62);
    box(T, 0.5, 0.7, 0.2, glow, 0, 7.2, 1.44);
    for (let i = 0; i < 6; i++)
      box(
        T,
        0.06,
        1.5,
        0.06,
        COL.dark,
        Math.sin(i * 1.047) * 0.97,
        9.9,
        Math.cos(i * 1.047) * 0.97,
      );
    for (let i = 0; i < 3; i++)
      box(T, 1.5 - i * 0.2, 0.16, 0.5, COL.grey, 0, 0.32 - i * 0.16, 2.1 + i * 0.35);
    fuse(T);
    const beams = new THREE.Group();
    beams.position.y = 9.9;
    T.add(beams);
    const bm = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: { k: { value: 0 } },
      vertexShader:
        'varying float y;void main(){y=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'uniform float k;varying float y;void main(){gl_FragColor=vec4(1.,.95,.75,pow(y,2.2)*k);}',
    });
    for (const s of [0, Math.PI]) {
      const c = new THREE.ConeGeometry(4.6, 46, 20, 1, true);
      c.translate(0, -23, 0);
      c.rotateZ(Math.PI / 2);
      const m = new THREE.Mesh(c, bm);
      m.rotation.y = s;
      m.frustumCulled = false;
      m.raycast = () => {};
      beams.add(m);
    }
    // "HI" in Morse
    const morse = [1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0];
    let m = -1;
    return {
      act() {
        m = 0;
      },
      update(dt) {
        let k = 0.06 + w.night() * 0.36;
        if (m >= 0) {
          m += dt * 5;
          const i = Math.floor(m);
          if (i >= morse.length) m = -1;
          else k = morse[i] ? 0.9 : 0.0;
        } else beams.rotation.y += dt * 0.55;
        bm.uniforms.k.value = lerp(bm.uniforms.k.value, k, 1 - Math.exp(-dt * 22));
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
  sendquest: [[0, -0.3, 4.75, 3.0]],
  longwalks: [[0, 0, 2.2]],
  reflow: [[0, 0, 5.0, 0.5]],
  contact: [
    [-1.4, -2, 2.05],
    [4.4, -1.4, 2.85, 1.75],
  ],
};

// x is the place on the trail, hook is where its sign hangs: [x, y] from the middle of the place.
// camera is how far left, up and in front of it the camera stands, aim is how high it looks.
export const STOPS = [
  { id: 'hello', x: 6 },
  { id: 'brainrocket', x: 40, hook: [0, 10], aim: 3.7 },
  { id: 'renumber', x: 72, hook: [0, 5.6] },
  { id: 'numfin', x: 104, hook: [0, 6.6] },
  { id: 'sendquest', x: 140, hook: [0, 5.2] },
  { id: 'longwalks', x: 174, hook: [0, 7.6] },
  { id: 'reflow', x: 222, hook: [0, 7.8] },
  { id: 'contact', x: 284, hook: [-1.4, 12.6], camera: [17, 6.4, 24.5], aim: 5.1 },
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
// Land on a 4 degree grid, from 88°N down. A row is 90 cells from 180°W, one bit each,
// written as three base-36 numbers of 30 bits.
const LAND =
  '0.0.0 0.0.0 e3.hqysjk.1vf9c wsg.hqnjeo.ddvmrk 1dkg.8ue22q.3buyv4 9zl3hi.4atqzv.gnbmyn jz6qu.3ws6wv.hra0hr 26nsi4.c1r.hra0gg 5m6n.5j3.hr9yy8 2t4v.8vo267.hra04g 1eke.dbhwxr.hra03k 1eke.niz.hr9zb4 1ek0.24fv.hr9u68 p9s.m67.hr9c00 cm8.2rzz.hr9b7k c9s.5m9n.hr9b7k 5xc.b8im.4fs3k0 1a8.b8im.25c1kw cg.b8j0.1p0w74 1w.b8j4.k4t1c v.5m9o.6bk f.dbgooo.z474 v.dbgoog.fg8w v.h7awv4.dts v.hhai8w.1fy8 f.hhai8w.1z4 f.h7awvc.bgg 7.h7awug.p34 7.fjdayw.2t1c 7.fjdaww.1egw 7.dbgiyo.1bb4 7.8vn08w.oy 6.0.0 6.0.4 e.0.0 c.0.0 0.0.0 0.0.0 0.0.0 0.0.0 0.0.0 0.0.0 0.0.0 0.0.0 0.0.0';
