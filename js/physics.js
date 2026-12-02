// physics.js: Movement: shop pucks dropping in, pull-together, moving, friction, walls and your
// puck popping home.
import { play } from "./audio.js";
import { releaseTick } from "./battle.js";
import { bossTick } from "./boss.js";
import { collide } from "./collide.js";
import { nc } from "./data.js";
import { P } from "./save.js";
import { board } from "./state/board.js";
import { fight } from "./state/fight.js";
import { run } from "./state/run.js";
import { ui } from "./state/ui.js";
import { archerTick, kindOf, kindTick } from "./units.js";
import { H, IN_T, LINE_H, OUT_T, W, home } from "./view.js";

let lastWall = 0;
export function allStill() {
  return board.pucks.every(
    (k) => !k.back && (k.striker ? !k.vx && !k.vy : Math.hypot(k.vx, k.vy) < P.strikerReset),
  );
  // unit pucks count as still once they are as slow as your puck's pop-home speed (no invisible 2 s
  // creep before the battle)
}
export function step(dt) {
  if (run.phase === "fight") kindTick(dt);
  dropInShopPucks(dt);
  bossTick(dt);
  releaseTick(dt);
  archerTick(dt);
  pullTogether(dt);
  movePucks(dt);
  collide();
}
function dropInShopPucks(dt) {
  if (run.phase !== "upgrade")
    for (const k of board.pucks)
      if (k.ent) {
        const e = k.ent;
        e.t += dt;
        if (e.t < 0) {
          k.vis = 0;
          continue;
        }
        const p = Math.min(1, e.t / e.dur),
          ez = 1 - Math.pow(1 - p, 3);
        k.y = -70 + (e.ty + 70) * ez;
        k.vis = Math.min(1, p * 4);
        if (p >= 1) {
          k.y = e.ty;
          k.vis = 1;
          k.hit = 1;
          k.pin = false;
          delete k.ent;
          board.pops.push({ x: k.x, y: k.y, r: k.r, t: 0, col: nc(k.col) });
          play("pop", 0.7, 1 + e.i * 0.06);
        }
      }
}

function movePucks(dt) {
  const damp = Math.exp(-P.friction * dt);

  for (const k of board.pucks) {
    if (k === ui.grab || (k.pin && !k.back)) {
      continue;
    }
    if (k.back) {
      k.bt += dt; // white puck pops out where it stopped, then pops in at home
      if (k.back === "out") {
        const f = Math.min(1, k.bt / OUT_T);
        k.vis = f < 0.35 ? 1 + 0.25 * (f / 0.35) : 1.25 * (1 - (f - 0.35) / 0.65);
        if (f >= 1) {
          const h = home();
          k.x = h.x;
          k.y = h.y;
          k.back = "in";
          k.bt = 0;
          k.vis = 0;
          play("popIn", 0.8);
        }
      } else {
        const f = Math.min(1, k.bt / IN_T),
          c1 = 1.9,
          c3 = c1 + 1;
        k.vis = 1 + c3 * Math.pow(f - 1, 3) + c1 * Math.pow(f - 1, 2);
        if (f < 0) k.vis = 0;
        if (f >= 1) {
          k.vis = 1;
          k.back = false;
        }
      }
      continue;
    }
    k.x += k.vx * dt;
    k.y += k.vy * dt;
    k.vx *= damp;
    k.vy *= damp;
    if (k.striker && !k.back && (k.vx || k.vy) && Math.hypot(k.vx, k.vy) < P.strikerReset) {
      k.vx = k.vy = 0;
      const h = home();
      if (!run.up.stay && Math.hypot(h.x - k.x, h.y - k.y) > 3) {
        k.back = "out";
        k.bt = 0;
        play("popOut", 0.8);
      }
    }
    if (Math.hypot(k.vx, k.vy) < 4 && !(run.phase === "fight" && fight.pulling)) {
      k.vx = k.vy = 0;
      if (k.striker) {
        const h = home();
        if (!run.up.stay && Math.hypot(h.x - k.x, h.y - k.y) > 3) {
          k.back = "out";
          k.bt = 0;
          play("popOut", 0.8);
        }
      }
    }
    if (k.x < k.r) {
      k.x = k.r;
      k.wallHit = Math.abs(k.vx);
      k.vx = Math.abs(k.vx) * P.wallBounce;
    }
    if (k.x > W - k.r) {
      k.x = W - k.r;
      k.wallHit = Math.abs(k.vx);
      k.vx = -Math.abs(k.vx) * P.wallBounce;
    }
    if (k.y < k.r) {
      k.y = k.r;
      k.wallHit = Math.abs(k.vy);
      k.vy = Math.abs(k.vy) * P.wallBounce;
    }
    if (k.y > H - k.r) {
      k.y = H - k.r;
      k.wallHit = Math.abs(k.vy);
      k.vy = -Math.abs(k.vy) * P.wallBounce;
    }
    if (!k.striker && !k.enemy && !k.pin && !k.back) {
      const L = H - LINE_H;
      if (k.y + k.r <= L) k.above = true;
      if (run.phase === "shop" || k.above) {
        if (k.y + k.r > L) {
          k.y = L - k.r;
          if (k.vy > 0) {
            k.wallHit = Math.max(k.wallHit || 0, k.vy);
            k.vy = -k.vy * P.wallBounce;
          }
        }
      }
      if (run.phase !== "shop" && run.phase !== "fight") k.above = false;
    }
    if (k.wallHit) {
      const sp = k.wallHit;
      k.wallHit = 0;
      const t = performance.now();
      if (sp > 120 && t - lastWall > 60) {
        lastWall = t;
        play("wall", Math.min(1, sp / 900));
      }
    }
    if (k.tried && k.tried !== run.turn) k.tried = 0;
    k.hit = Math.max(0, k.hit - dt * 3);
  }
}

function pullTogether(dt) {
  if (run.phase === "fight") {
    for (const k of board.pucks) {
      if (k.pin || k.striker) continue;
      if (!fight.pulling && kindOf(k) !== "magnet") continue;
      let best = null,
        bd = 1e9;
      for (const o of board.pucks) {
        if (o.pin || o.striker || !!o.enemy === !!k.enemy) continue;
        const d = Math.hypot(o.x - k.x, o.y - k.y);
        if (d < bd) {
          bd = d;
          best = o;
        }
      }
      if (best && bd > 0) {
        k.vx += ((best.x - k.x) / bd) * P.pullTogether * dt;
        k.vy += ((best.y - k.y) / bd) * P.pullTogether * dt;
      }
    }
  }
}
