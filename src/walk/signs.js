import * as THREE from 'three';
import { STOPS } from './stops.js';
import { clamp } from './terrain.js';

// The signs over the places, and the count of things to try in the corner.
export function buildSigns(canvas, camera) {
  const $ = (s) => document.querySelector(s),
    caption = $('#caption'),
    tally = $('#tally'),
    signs = new Map(
      [...document.querySelectorAll('.sign')].map((el) => [
        STOPS.find((s) => `#${s.id}` === el.hash),
        el,
      ]),
    ),
    tried = new Set(),
    spot = new THREE.Vector3();
  const count = () => {
    $('#tasks').textContent =
      tried.size < signs.size
        ? `Things to try: ${tried.size} of ${signs.size}`
        : `You tried all ${signs.size}. Thanks for walking!`;
  };
  count();
  tally.hidden = false;

  return {
    finish(s) {
      const el = signs.get(s);
      if (!el || tried.has(s)) return;
      tried.add(s);
      el.classList.add('done');
      el.querySelector('small').textContent = 'Done';
      el.querySelector('b').textContent = el.dataset.done;
      count();
    },
    // The sign of the place you are at stays on the screen, the next one hangs in the distance.
    hang(x, goalX, active, W, H) {
      const forward = goalX > x - 1,
        ahead = STOPS.filter((s) => signs.has(s) && s !== active && s.stand > x === forward),
        next = forward ? ahead[0] : ahead.at(-1),
        room = W > 900 || !signs.has(active),
        right = tally.offsetLeft + tally.offsetWidth,
        upper = tally.offsetTop - canvas.offsetTop,
        lower = upper + tally.offsetHeight;
      camera.updateMatrixWorld();
      for (const [s, el] of signs) {
        const here = s === active;
        let on = here || (room && s === next && Math.abs(s.stand - x) < 60);
        if (on) {
          const p = s.group.position;
          spot.set(p.x + s.hook[0], p.y + s.hook[1], p.z).project(camera);
          let left = ((spot.x + 1) / 2) * W,
            top = ((1 - spot.y) / 2) * H;
          const w = el.offsetWidth / 2 + 8,
            h = el.offsetHeight + 16;
          if (!here) on = spot.z < 1 && left > 0 && left < W;
          left = clamp(left, w, W - w);
          top = Math.max(top, h);
          if (left - w < right && top > upper && top - h < lower) top = lower + h;
          if (active && top > caption.offsetTop - canvas.offsetTop && left + w > caption.offsetLeft)
            left = Math.max(w, caption.offsetLeft - w);
          el.style.transform = `translate(${left}px, ${top}px) translate(-50%, calc(-100% - 0.6rem))`;
        }
        el.classList.toggle('open', on);
      }
    },
  };
}
