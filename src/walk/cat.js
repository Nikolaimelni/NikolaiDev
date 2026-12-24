import { tabby } from './props.js';
import { angle, ease, groundY, lerp } from './terrain.js';

export function buildCat({ fx, collide, hold, onCatch }) {
  const cat = tabby(),
    at = { x: 0, z: 0 };
  let heading = 0,
    stride = 0,
    still = 1,
    sit = 1,
    roll = 0,
    hop = 0,
    flop = 0,
    hunt = null,
    prey = null;
  cat.traverse((m) => {
    m.userData.hit = () => {
      if (hop > 0 || flop > 0) return;
      if (sit > 0.6) flop = 3.6;
      else hop = 1;
      fx.heart(cat.position);
    };
  });
  // He keeps close, and sits down facing you when you stop.
  const heel = ({ pos, heading: h }, rest) => ({
    x: pos.x - (rest ? 2.3 : Math.cos(h) * 1.9 - Math.sin(h) * 1.1),
    z: pos.z + (rest ? 0.2 : Math.sin(h) * 1.9 + Math.cos(h) * 1.1),
  });

  return {
    group: cat,
    place(x, z) {
      at.x = x;
      at.z = z;
    },
    chase(butterfly) {
      hunt = butterfly;
    },
    update(dt, time, walker) {
      const rest = walker.speed < 1;
      if (hunt && (hunt.caught || Math.abs(hunt.g.position.x - walker.goalX) > 24)) hunt = null;
      const to = hunt ? hunt.g.position : heel(walker, rest),
        dx = to.x - at.x,
        dz = to.z - at.z,
        away = Math.hypot(dx, dz);
      // While it is out of reach he sits under it and waits.
      if (hunt && !prey && away < 1.5 && hunt.h < 1.5 && hop === 0) {
        prey = hunt;
        hop = 1;
      }
      if (prey && hop < 0.6) {
        prey.caught = true;
        fx.heart(cat.position);
        onCatch();
        if (hunt === prey) hunt = null;
        prey = null;
      }
      const reach = prey ? 0.3 : still > 0.3 ? 1.4 : 0.7;
      const speed = hunt
        ? Math.min(66, 4 + away * 3) * (away > reach ? 1 : 0)
        : away > (still > 0.3 ? 0.9 : 0.35) && flop <= 0
          ? Math.min(away * 3.4, 66)
          : 0;
      if (speed) {
        at.x += (dx / away) * speed * dt;
        at.z += (dz / away) * speed * dt;
        collide(at, 0.3);
        hold(at);
        heading = angle(heading, Math.atan2(-dz, dx), ease(dt, 9));
        still = 0;
      } else {
        still += dt;
        if (still > 0.35) heading = angle(heading, -1.45, ease(dt, 4));
      }
      sit = lerp(sit, still > 0.5 ? 1 : 0, ease(dt, speed ? 12 : 5));
      hop = Math.max(0, hop - dt * 1.7);
      flop = Math.max(0, (rest && !hunt ? flop : Math.min(flop, 0.3)) - dt);
      roll = lerp(roll, flop > 0.3 ? 1 : 0, ease(dt, 6));
      stride += dt * Math.min(speed, 12) * 2.1;
      cat.position.set(at.x, groundY(at.x, at.z) + Math.sin(hop * Math.PI) * 1.35, at.z);
      cat.rotation.y = heading;
      cat.pose({
        stride,
        gait: Math.min(1, speed / 4),
        sit,
        flop: roll,
        t: time,
        look: sit * (-0.35 + Math.sin(time * 0.5) * 0.3),
      });
    },
  };
}
