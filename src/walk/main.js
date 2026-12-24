import * as THREE from 'three';
import { buildButterflies } from './butterflies.js';
import { buildCat } from './cat.js';
import { buildFence } from './fence.js';
import { catEyes, effects, glow, scatter, seaLife, walker } from './props.js';
import { buildSigns } from './signs.js';
import { buildSky } from './sky.js';
import { buildStops, STOPS } from './stops.js';
import {
  angle,
  backZ,
  buildLand,
  clamp,
  ease,
  edgeZ,
  frontZ,
  groundY,
  lerp,
  smooth,
  TRAIL_END,
  TRAIL_START,
  trailZ,
} from './terrain.js';

const $ = (s) => document.querySelector(s);
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches;

function start() {
  const canvas = $('#scene'),
    lite = touch || innerWidth < 700;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch {
    $('#no3d').hidden = false;
    $('.bar nav').style.visibility = 'hidden';
    canvas.remove();
    return;
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = lite ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  let ratio = Math.min(devicePixelRatio, lite ? 1.5 : 2);
  renderer.setPixelRatio(ratio);

  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(40, 1, 0.5, 900);
  const sky = buildSky(scene, lite ? 1024 : 2048),
    land = buildLand(),
    fx = effects(scene, camera),
    me = walker();
  const lantern = new THREE.PointLight('#ffe6b0', 0, 26, 1.4);
  scene.add(land, me, lantern);
  buildStops(scene, { fx, walker: me, night: () => sky.night, calm });
  buildFence(scene);
  const solids = [...STOPS.flatMap((s) => s.solid), ...scatter(scene, STOPS, lite)],
    flies = buildButterflies(scene);
  function collide(p, r) {
    let touched = false;
    for (const [x, z, a, b] of solids) {
      const dx = p.x - x,
        dz = p.z - z;
      if (Math.abs(dx) > 9 || Math.abs(dz) > 9) continue;
      if (b === undefined) {
        const d = Math.hypot(dx, dz),
          m = a + r;
        if (d < m) {
          touched = true;
          const k = d > 0.001 ? m / d : 0;
          p.x = x + (k ? dx * k : 0);
          p.z = z + (k ? dz * k : m);
        }
      } else {
        const px = a + r - Math.abs(dx),
          pz = b + r - Math.abs(dz);
        if (px > 0 && pz > 0) {
          touched = true;
          if (px < pz) p.x += Math.sign(dx || 1) * px;
          else p.z += Math.sign(dz || 1) * pz;
        }
      }
    }
    return touched;
  }
  const landY = (x, z) => (z < edgeZ(x) + 2 ? groundY(x, z) : 0);
  function hold(p) {
    p.x = clamp(p.x, TRAIL_START, TRAIL_END);
    p.z = clamp(p.z, backZ(p.x), frontZ(p.x));
  }
  const life = seaLife(scene);

  const pos = { x: 0.4, z: trailZ(0.4) },
    goal = { x: pos.x, z: null },
    keys = {};
  let speed = 0,
    heading = 0,
    walk = 0,
    yaw = 0,
    pitch = 0,
    yawT = 0,
    pitchT = 0,
    active = null,
    shift = 0,
    idle = 0,
    snapPending = false,
    cutCamera = true,
    time = 0,
    stuck = 0,
    turn = false;
  const lampPos = new THREE.Vector3(),
    camPos = new THREE.Vector3(),
    look = new THREE.Vector3(),
    a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    a2 = new THREE.Vector3(),
    b2 = new THREE.Vector3();
  const nearest = (x) =>
    STOPS.reduce((m, s) => (Math.abs(s.stand - x) < Math.abs(m.stand - x) ? s : m));
  const goTo = (s) => {
    goal.x = s.stand;
    goal.z = null;
    yawT = pitchT = 0;
  };

  const caption = $('#caption'),
    links = [...document.querySelectorAll('.bar a[href^="#"]')];
  // Zoomed in, the caption can be taller than the screen. Then a swipe or the wheel scrolls it.
  const measure = () =>
    caption.classList.toggle('scrolls', caption.scrollHeight > caption.clientHeight + 1);
  function show(s) {
    if (active === s) return;
    active = s;
    caption.classList.toggle('open', !!s);
    if (!s) return;
    caption.replaceChildren(
      ...[...document.getElementById(s.id).children].map((n) => n.cloneNode(true)),
    );
    measure();
    // A menu link covers its own place and the ones after it, up to the next link.
    const i = STOPS.indexOf(s);
    const current = links.findLast((l) => STOPS.findIndex((q) => `#${q.id}` === l.hash) <= i);
    for (const l of links) l.removeAttribute('aria-current');
    current.setAttribute('aria-current', 'true');
  }

  const signs = buildSigns(canvas, camera);
  const play = (s) => {
    s.act();
    signs.finish(s);
  };

  document.addEventListener('click', (e) => {
    if (e.target.closest('#caption button') && active) return play(active);
    const l = e.target.closest('a[href^="#"]');
    const s = l && STOPS.find((q) => `#${q.id}` === l.hash);
    if (!s) return;
    e.preventDefault();
    if (s === active && l.matches('.sign')) play(s);
    else goTo(s);
  });

  addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.target.closest('#caption.scrolls')) return;
      const dy = (e.deltaMode ? e.deltaY * 30 : e.deltaY) + e.deltaX;
      goal.x = clamp(
        (Math.abs(goal.x - pos.x) > 30 ? pos.x : goal.x) + dy * 0.03,
        TRAIL_START,
        TRAIL_END,
      );
      goal.z = null;
      idle = 0;
      snapPending = true;
    },
    { passive: true },
  );
  const map = {
    KeyW: 'u',
    ArrowUp: 'u',
    KeyS: 'd',
    ArrowDown: 'd',
    KeyA: 'l',
    ArrowLeft: 'l',
    KeyD: 'r',
    ArrowRight: 'r',
  };
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (map[e.code]) {
      keys[map[e.code]] = true;
      e.preventDefault();
    }
    if (e.code === 'Space' && !e.target.closest('a, button')) {
      const f = flies.nearest(pos, 9);
      if (f) cat.chase(f);
      else if (active) play(active);
      e.preventDefault();
    }
  });
  addEventListener('keyup', (e) => {
    if (map[e.code]) keys[map[e.code]] = false;
  });
  addEventListener('blur', () => {
    for (const k in keys) keys[k] = false;
  });

  const ray = new THREE.Raycaster(),
    m2 = new THREE.Vector2();
  let drag = null,
    moves = 0;
  const targets = () => [
    ...flies.groups(),
    cat.group,
    ...STOPS.filter((s) => s.group.visible && Math.abs(s.x - pos.x) < 45).map((s) => s.group),
  ];
  const cast = (e, list) => {
    const r = canvas.getBoundingClientRect();
    m2.set(((e.clientX - r.left) / r.width) * 2 - 1, (-(e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(m2, camera);
    return ray.intersectObjects(list, true)[0];
  };
  // Only the first finger and the left button steer.
  const grab = (e) => {
    if (!e.isPrimary || e.button) return;
    drag = {
      x: e.clientX,
      y: e.clientY,
      yaw: yawT,
      pitch: pitchT,
      gx: goal.x,
      far: 0,
      touch: e.pointerType === 'touch',
    };
  };
  const pull = (e) => {
    if (!drag) {
      if (e.pointerType === 'mouse' && !(++moves % 3))
        canvas.style.cursor = cast(e, targets()) ? 'pointer' : '';
      return;
    }
    if (!e.isPrimary) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    drag.far = Math.max(drag.far, Math.hypot(dx, dy));
    if (drag.far < 7) return;
    if (drag.touch && !drag.mode) drag.mode = Math.abs(dy) > Math.abs(dx) ? 'walk' : 'turn';
    if (drag.mode === 'walk') {
      goal.x = clamp(drag.gx - dy * 0.1, TRAIL_START, TRAIL_END);
      goal.z = null;
      idle = 0;
      snapPending = true;
    } else {
      yawT = clamp(drag.yaw - dx * 0.0045, -0.7, 0.7);
      if (!drag.touch) pitchT = clamp(drag.pitch + dy * 0.003, -0.22, 0.6);
    }
  };
  canvas.addEventListener('pointerdown', (e) => {
    grab(e);
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', pull);
  canvas.addEventListener('pointerup', (e) => {
    if (!e.isPrimary) return;
    const g = drag;
    drag = null;
    if (!g || g.far >= 7) return;
    const h = cast(e, [...targets(), land]);
    if (!h) return;
    const { hit, stop, butterfly } = h.object.userData;
    if (butterfly) {
      cat.chase(butterfly);
      if (Math.abs(butterfly.x - pos.x) > 14) {
        goal.x = butterfly.x - 2;
        goal.z = null;
        snapPending = false;
      }
      return;
    }
    if (h.object === land) {
      goal.x = h.point.x;
      goal.z = h.point.z;
      hold(goal);
      snapPending = false;
      return;
    }
    if (stop && Math.abs(stop.stand - pos.x) > 12) return goTo(stop);
    if (hit) hit(h);
    else stop?.act();
    if (stop) signs.finish(stop);
  });
  const drop = (e) => {
    if (e.isPrimary) drag = null;
  };
  canvas.addEventListener('pointercancel', drop);
  // On a phone the caption lies right under the thumb, so a swipe that starts there walks too.
  for (const el of [caption, $('#signs')]) {
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' && !el.matches('.scrolls')) grab(e);
    });
    el.addEventListener('pointermove', (e) => {
      if (!drag || !e.isPrimary) return;
      pull(e);
      if (drag.far >= 7) canvas.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointerup', drop);
    el.addEventListener('pointercancel', drop);
  }

  function resize() {
    const h = canvas.clientHeight || innerHeight;
    renderer.setSize(innerWidth, h, false);
    camera.aspect = innerWidth / h;
    camera.updateProjectionMatrix();
    measure();
  }
  addEventListener('resize', resize);

  const score = () => {
    const n = flies.count(),
      all = flies.all.length;
    $('#score').textContent =
      n < all
        ? `Butterflies: ${n} of ${all}`
        : `All ${all} butterflies. Take them to the lighthouse.`;
  };
  const cat = buildCat({ fx, collide, hold, onCatch: score });
  scene.add(cat.group);
  cat.place(pos.x - 1.6, pos.z + 0.6);

  function tick(dt) {
    time += dt;
    idle += dt;
    const kx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0),
      kz = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
    let vx = 0,
      vz = 0;
    if (kx || kz) {
      const n = Math.hypot(kx, kz);
      vx = (kx / n) * 9;
      vz = (kz / n) * 6.5;
      goal.x = pos.x;
      goal.z = pos.z;
      snapPending = false;
    } else {
      // let go near a place and you end up at it
      if (snapPending && idle > 0.5 && !drag) {
        const s = nearest(goal.x);
        if (Math.abs(s.stand - goal.x) < 9) goal.x = s.stand;
        snapPending = false;
      }
      const dx = goal.x - pos.x,
        tz =
          goal.z === null
            ? trailZ(pos.x)
            : lerp(trailZ(pos.x), goal.z, smooth(14, 1, Math.abs(dx))),
        dz = tz - pos.z;
      if (Math.abs(dx) > 0.06)
        vx = Math.sign(dx) * Math.min(Math.abs(dx) * 4, Math.max(8, Math.abs(dx) * 1.25), 62);
      if (Math.abs(dz) > 0.05) vz = clamp(dz * 5, -9 - Math.abs(vx), 9 + Math.abs(vx));
    }
    // Slow down at the limits, or he would keep running on the spot there.
    vx *= clamp(vx < 0 ? pos.x - TRAIL_START : TRAIL_END - pos.x, 0, 1);
    vz *= clamp(vz < 0 ? pos.z - backZ(pos.x) : frontZ(pos.x) - pos.z, 0, 1);
    if (calm && Math.abs(goal.x - pos.x) > 8 && !kx) {
      pos.x = goal.x;
      pos.z = goal.z ?? trailZ(pos.x);
      cutCamera = true;
      vx = vz = 0;
    }
    const ox = pos.x,
      oz = pos.z;
    pos.x += vx * dt;
    pos.z += vz * dt;
    hold(pos);
    if (collide(pos, 0.42)) {
      hold(pos);
      const want = Math.hypot(vx, vz) * dt,
        got = Math.hypot(pos.x - ox, pos.z - oz);
      if (got < want * 0.35) {
        stuck += dt;
        if (stuck > 0.35) {
          goal.x = pos.x;
          goal.z = pos.z;
          stuck = 0;
        }
        vx *= 0.1;
        vz *= 0.1;
      }
    } else stuck = 0;
    const sp = Math.hypot(vx, vz);
    speed = lerp(speed, sp, ease(dt, 12));

    const s = nearest(pos.x),
      away = Math.abs(pos.x - s.stand),
      down = pos.z - trailZ(pos.x),
      near = (1 - smooth(3.4, 12, away)) * (1 - smooth(5.5, 9, down)),
      first = s.id === 'hello';
    if (away < 5.2 && speed < 24) show(s);
    else if (away > 6.4) show(null);

    if (sp > 0.6) heading = angle(heading, Math.atan2(-vz, vx), ease(dt, 11));
    else if (near > 0.9 && !first) heading = angle(heading, 0.95, ease(dt, 4));
    const y = groundY(pos.x, pos.z),
      sw = Math.min(1, speed / 5) * 0.75;
    me.position.set(pos.x, y, pos.z);
    me.rotation.y = heading;
    walk += dt * Math.min(speed, 13) * 1.55;
    me.legs[0].rotation.z = Math.sin(walk) * sw;
    me.legs[1].rotation.z = -Math.sin(walk) * sw;
    me.arms[0].rotation.z = -Math.sin(walk) * sw * 0.8;
    me.arms[1].rotation.z = Math.sin(walk) * sw * 0.8;
    me.body.position.y = Math.abs(Math.cos(walk)) * 0.09 * sw;
    me.body.rotation.z = -Math.min(speed, 14) * 0.012;
    me.head.rotation.y = speed < 0.4 ? Math.sin(time * 0.6) * 0.35 : 0;

    cat.update(dt, time, { pos, heading, speed, goalX: goal.x });

    // camera: along the coast while walking, square to the scene at a place
    const wide = camera.aspect < 0.8,
      back = wide ? 1.42 : camera.aspect < 1.25 ? 1.2 : 1,
      sy = s.group.position.y;
    a.set(pos.x - 16.5 * back, y + 6.6 * back, pos.z + 6.6 * back);
    b.set(pos.x + 7, y + 2, pos.z + 0.6);
    if (first) {
      const k = wide ? 1.95 : back;
      a2.set(s.x - 21 * k, sy + 5.6 * (wide ? 1.7 : 1), s.z + 17.5 * k);
      b2.set(s.x + (wide ? -1.3 : 2), sy + (wide ? 3.6 : 3.2), s.z + (wide ? 1 : 4));
    } else {
      const [left, up, front] = s.camera;
      a2.set(s.x - left * back, sy + up, s.z + front * back);
      b2.set(s.x, sy + s.aim, s.z + 1);
    }
    a.lerp(a2, near);
    b.lerp(b2, near);
    yaw = lerp(yaw, yawT, ease(dt, 7));
    pitch = lerp(pitch, pitchT, ease(dt, 7));
    if (speed > 3 && !drag) {
      yawT *= 1 - dt * 1.4;
      pitchT *= 1 - dt * 1.4;
    }
    a.sub(b);
    const r = Math.hypot(a.x, a.z),
      an = Math.atan2(a.z, a.x) - yaw;
    a.set(Math.cos(an) * r, a.y + pitch * r, Math.sin(an) * r).add(b);
    a.y = Math.max(a.y, landY(a.x, a.z) + 1.6);
    // On the way down to the beach the slope behind you would block the view.
    for (const t of [0.3, 0.5, 0.7, 0.8, 0.9]) {
      const top = landY(lerp(a.x, pos.x, t), lerp(a.z, pos.z, t)) + 0.3;
      a.y = Math.max(a.y, (top - (y + 0.6) * t) / (1 - t));
    }
    if (cutCamera) {
      camPos.copy(a);
      look.copy(b);
      cutCamera = false;
    }
    const ce = ease(dt, speed > 20 ? 5 : 2.9);
    camPos.lerp(a, ce);
    look.lerp(b, ce);
    camera.position.copy(camPos);
    camera.lookAt(look);
    // make room for the caption
    shift = lerp(shift, active ? 1 : 0, ease(dt, 4));
    const W = innerWidth,
      H = canvas.clientHeight || innerHeight,
      side = W > 760 || W > innerHeight;
    camera.setViewOffset(
      W,
      H,
      side ? shift * 90 : 0,
      side ? 0 : shift * caption.offsetHeight * 0.5,
      W,
      H,
    );
    signs.hang(pos.x, goal.x, active, W, H);

    sky.update(clamp(pos.x / STOPS.at(-1).x, 0, 1), time, me.position, camera);
    glow.emissiveIntensity = sky.night * 1.15;
    catEyes.emissiveIntensity = 0.12 + sky.night * 0.8;
    lantern.intensity = sky.night * 38;
    lantern.position.set(pos.x - 1.5, y + 3.4, pos.z + 1.6);
    for (const q of STOPS) {
      const k = q.x - pos.x;
      q.group.visible = k > -48 && k < 150;
      if (k > -40 && k < 70) q.update?.(dt, time);
    }
    const end = STOPS.at(-1),
      L = end.group.userData.lamp;
    lampPos.set(end.x + L[0], end.group.position.y + L[1], end.z + L[2]);
    flies.update(
      dt,
      time,
      cat.group.position,
      Math.abs(pos.x - end.stand) < 6 ? lampPos : null,
      sky.night,
    );
    life(time, dt, pos.x, sky.night);
    fx.update(dt);
    renderer.shadowMap.autoUpdate = false;
    turn = !turn;
    if (!lite || turn) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  }

  let last = performance.now(),
    slow = 0,
    frames = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    // A 120 Hz screen or faster gets every second or third frame, for half the load.
    if (now - last < 10) return;
    const raw = (now - last) / 1000;
    last = now;
    // drop resolution on machines that cannot keep up
    if (++frames > 40 && raw < 0.5) {
      slow = lerp(slow, raw > 0.03 ? 1 : 0, 0.04);
      if (slow > 0.75 && ratio > 0.8) {
        ratio = Math.max(0.75, ratio * 0.8);
        renderer.setPixelRatio(ratio);
        resize();
        slow = 0;
        frames = 0;
      }
    }
    tick(Math.min(raw, 0.05));
  }
  const from = STOPS.find((s) => `#${s.id}` === location.hash);
  if (from) {
    pos.x = goal.x = from.stand;
    pos.z = trailZ(pos.x);
    cat.place(pos.x - 2.3, pos.z + 0.2);
  }
  resize();
  // Compiling the shaders in the first frame would freeze the page for about a second.
  renderer.compileAsync(scene, camera).then(() => {
    tick(0.016);
    root.classList.add('ready');
    requestAnimationFrame(loop);
  });
}

if (touch)
  for (const n of document.querySelectorAll('[data-touch]')) n.textContent = n.dataset.touch;
document.fonts.ready.then(start);
