// units.js: Unit abilities: health per size, shields, deaths (bomb, splitter, comeback, phoenix),
// storm, healer, spinner, chain, gravity, archers and magnet arrows.
import { play } from "./audio.js";
import { COLS, KIND } from "./data.js";
import { fl } from "./fx.js";
import { P } from "./save.js";
import { board } from "./state/board.js";
import { fight } from "./state/fight.js";
import { juice } from "./state/juice.js";
import { run } from "./state/run.js";
import { units } from "./team.js";
import { H, LINE_H, W } from "./view.js";

let nextDie = 0;
export function kindOf(k) {
  return KIND[COLS.indexOf(k.col)] || "";
}
export function hpPer(k) {
  const t = kindOf(k);
  return t === "archer"
    ? Math.max(1, P.hpMult - 1)
    : t === "magnet"
      ? P.hpMult + P.magnetHp
      : t === "anvil"
        ? P.hpMult + 2
        : P.hpMult;
}
export function hpSize(k) {
  k.scale = Math.sqrt(Math.max(0.25, k.hp / hpPer(k)));
  k.r = P.size * k.scale;
}
export function breakShield(k) {
  k.shield = false;
  k.hit = 1;
  fl(k.x, k.y - k.r - 14, "shield!", "#c9d3df");
  play("shieldBreak", 1);
}
export function kill(k) {
  if (board.pucks.indexOf(k) < 0) return;
  {
    const kd0 = kindOf(k);
    if (run.phase === "fight" && (kd0 === "bomb" || kd0 === "singularity") && !k.exploded) {
      k.exploded = true;
      const R = P.size * (kd0 === "bomb" ? 3.4 : 4.6),
        // death explosion: hurts and shoves everything around it, both sides
        dm = kd0 === "bomb" ? 4 : 5;
      const vic = board.pucks.filter(
        (o) => o !== k && !o.striker && !o.pin && Math.hypot(o.x - k.x, o.y - k.y) <= R + o.r,
      );
      for (const o of vic) {
        const dx = o.x - k.x,
          dy = o.y - k.y,
          d = Math.hypot(dx, dy) || 1;
        o.vx = (o.vx || 0) + (dx / d) * 520;
        o.vy = (o.vy || 0) + (dy / d) * 520;
        if (o.shield) breakShield(o);
        else {
          o.hp -= dm;
          fl(o.x, o.y - o.r, "-" + dm, "#ff8a8a");
          if (o.hp <= 0) o.dead = true;
          else hpSize(o);
        }
      }
      for (let i = 0; i < 24; i++) {
        const an = Math.random() * 6.283,
          sp = 200 + Math.random() * 320;
        board.sparks.push({
          x: k.x,
          y: k.y,
          vx: Math.cos(an) * sp,
          vy: Math.sin(an) * sp,
          t: 0,
          col: i % 2 ? "#ffb21e" : "#fff",
        });
      }
      juice.shakeA = Math.max(juice.shakeA, 9 * P.shake);
      juice.shakeT = 0.3;
      play("boom", 1);
      for (const o of vic) if (o.dead) kill(o);
    }
  }
  if (run.phase === "fight" && kindOf(k) === "splitter" && !k.split) {
    const hpc = Math.max(1, Math.floor(((k.size0 || 1) * hpPer(k)) / 2)),
      // Splitter: when it dies it splits in two smaller pucks that keep fighting
      u = Math.max(0.25, hpc / hpPer(k));
    for (const sg of [-1, 1])
      board.pucks.push({
        x: k.x + sg * k.r * 0.5,
        y: k.y,
        vx: (k.vx || 0) + sg * 260,
        vy: k.vy || 0,
        scale: Math.sqrt(u),
        r: P.size * Math.sqrt(u),
        col: k.col,
        hit: 1,
        owned: k.owned,
        enemy: k.enemy,
        size0: u,
        hp: hpc,
        split: true,
        bought: -1,
      });
    for (let i = 0; i < 10; i++) {
      const an = Math.random() * 6.283,
        sp = 140 + Math.random() * 220;
      board.sparks.push({
        x: k.x,
        y: k.y,
        vx: Math.cos(an) * sp,
        vy: Math.sin(an) * sp,
        t: 0,
        col: "#ff7a2b",
      });
    }
    play("split", 1);
  }
  if (k.enemy && (k.boss || !board.pucks.some((o) => o.enemy && o !== k)))
    fight.slowT = k.boss ? 1.4 : 0.8; // slow motion on the last enemy or the boss
  if (fight.rec && !k.enemy && k.owned && !k.striker && !k.touched) fight.rec.wasted++;
  if ((kindOf(k) === "comeback" || kindOf(k) === "phoenix") && !k.cameBack) {
    k.cameBack = true;
    k.dead = false;
    board.pops.push({ x: k.x, y: k.y, r: k.r, t: 0, col: k.col });
    play("popOut", 0.7); // comes back once: half health, other side of the board
    k.hp = Math.max(1, Math.floor((k.size0 * hpPer(k)) / (kindOf(k) === "phoenix" ? 1 : 2)));
    hpSize(k);
    let x,
      y,
      tries = 0;
    do {
      x = k.r + Math.random() * (W - 2 * k.r);
      y = k.r + 60 + Math.random() * (H - LINE_H - 2 * k.r - 60);
      tries++;
    } while (tries < 50 && Math.hypot(x - k.x, y - k.y) < W * 0.35);
    k.x = x;
    k.y = y;
    k.vx = k.vy = 0;
    k.back = "in";
    k.bt = 0;
    k.vis = 0;
    fl(x, y - k.r - 14, "back!", "#7be07b");
    setTimeout(() => play("popIn", 1), 120);
    return;
  }
  board.pops.push({ x: k.x, y: k.y, r: k.r, t: 0, col: k.col });
  play("popOut", 0.5);
  const now = performance.now(),
    at = Math.max(now, nextDie);
  nextDie = at + 140;
  // every death gets its own animal sound, spaced out so none drown
  const snd = "die" + COLS.indexOf(k.col);
  setTimeout(() => play(snd, 1), at - now);
  board.pucks.splice(board.pucks.indexOf(k), 1);
}
function stormTick(dt) {
  if (!P.stormStart) return;
  fight.stormT += dt;
  if (fight.stormT < P.stormStart) return;
  fight.stormAcc += dt;
  if (fight.stormAcc >= 1.2) {
    fight.stormAcc = 0;
    // the storm: every 1.2 s everything on the board loses health, a little more every 10 s
    const lvl = 1 + Math.floor((fight.stormT - P.stormStart) / 10);
    for (const o of board.pucks.slice()) {
      if (o.striker || o.pin || o.back || o.ent) continue;
      o.hp -= lvl;
      fl(o.x, o.y - o.r, "-" + lvl, "#ff3d5a");
      if (o.hp <= 0) {
        o.dead = true;
        kill(o);
      } else hpSize(o);
    }
    play("zap", 0.5);
    juice.shakeA = Math.max(juice.shakeA, 3 * P.shake);
    juice.shakeT = 0.15;
  }
}
export function kindTick(dt) {
  stormTick(dt);
  for (const k of board.pucks.slice()) {
    if (k.pin || k.striker || k.back || k.ent || board.pucks.indexOf(k) < 0) continue;
    const kd = kindOf(k);
    if (!kd) continue;
    const foes = board.pucks.filter(
        (o) => !o.striker && !o.pin && !o.back && !o.ent && !!o.enemy !== !!k.enemy,
      ),
      mates = board.pucks.filter(
        (o) => o !== k && !o.striker && !o.pin && !o.back && !o.ent && !!o.enemy === !!k.enemy,
      );
    const hurt = (o, n, col) => {
      if (o.shield) {
        breakShield(o);
        return;
      }
      o.hp -= n;
      fl(o.x, o.y - o.r, "-" + n, col || "#ff8a8a");
      if (o.hp <= 0) {
        o.dead = true;
        kill(o);
      } else hpSize(o);
    };
    if (kd === "healer") {
      k.hT = (k.hT || 0) - dt;
      if (k.hT <= 0) {
        k.hT = 0.9;
        for (const o of mates)
          if (Math.hypot(o.x - k.x, o.y - k.y) <= k.r + o.r + 12 && o.size0) {
            const mx = Math.round(o.size0 * hpPer(o));
            if (o.hp < mx) {
              o.hp += 1;
              fl(o.x, o.y - o.r, "+1", "#4dffb8");
              hpSize(o);
            }
          }
      }
    } else if (kd === "spinner") {
      k.spin = (k.spin || 0) + dt * 6;
      k.sT = (k.sT || 0) - dt;
      if (k.sT <= 0) {
        k.sT = 0.45;
        for (const o of foes)
          if (Math.hypot(o.x - k.x, o.y - k.y) <= k.r + o.r + 16) hurt(o, 1, "#ff8c1a");
      }
    } else if (kd === "chain") {
      k.zT = (k.zT === undefined ? 1.2 : k.zT) - dt;
      if (k.zT <= 0 && foes.length) {
        k.zT = 2.2;
        let b = null,
          bd = 1e9;
        for (const o of foes) {
          const d = Math.hypot(o.x - k.x, o.y - k.y);
          if (d < bd) {
            bd = d;
            b = o;
          }
        }
        if (b) {
          board.bolts.push({ x1: k.x, y1: k.y, x2: b.x, y2: b.y, t: 0 });
          play("zap", 0.6);
          for (let i = 0; i < 6; i++) {
            const an = Math.random() * 6.283;
            board.sparks.push({
              x: b.x,
              y: b.y,
              vx: Math.cos(an) * 200,
              vy: Math.sin(an) * 200,
              t: 0,
              col: "#4da6ff",
            });
          }
          hurt(b, 2, "#4da6ff");
        }
      }
    } else if (kd === "gravity") {
      for (const o of foes) {
        const dx = k.x - o.x,
          dy = k.y - o.y,
          d = Math.hypot(dx, dy) || 1;
        if (d < k.r + 130 && d > k.r + o.r) {
          o.vx += (dx / d) * 380 * dt;
          o.vy += (dy / d) * 380 * dt;
        }
      }
    } else if (kd === "singularity") {
      for (const o of foes.concat(mates)) {
        const dx = k.x - o.x,
          dy = k.y - o.y,
          d = Math.hypot(dx, dy) || 1;
        if (d < k.r + 170 && d > k.r + o.r) {
          o.vx += (dx / d) * 260 * dt;
          o.vy += (dy / d) * 260 * dt;
        }
      }
    }
  }
}
export function archerTick(dt) {
  if (run.phase === "fight") {
    for (const k of board.pucks) {
      if (k.pin || k.striker || kindOf(k) !== "archer") continue;
      k.shootT = (k.shootT ?? Math.random() * P.archerEvery) - dt;
      if (k.shootT > 0) continue;
      k.shootT = P.archerEvery;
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
      if (best) {
        const sp = 700;
        board.arrows.push({
          x: k.x,
          y: k.y,
          vx: ((best.x - k.x) / bd) * sp,
          vy: ((best.y - k.y) / bd) * sp,
          enemy: !!k.enemy,
          dmg: units(k),
          t: 0,
        });
        play("fling", 0.35, 1.6);
      }
    }
    for (const a of board.arrows) {
      a.t += dt;
      let mg = null,
        md = 1e9;
      for (const o of board.pucks) {
        if (o.pin || o.striker || !!o.enemy === a.enemy || kindOf(o) !== "magnet") continue;
        const d = Math.hypot(o.x - a.x, o.y - a.y);
        if (d < md) {
          md = d;
          mg = o;
        }
      }
      if (mg && md > 0) {
        const sp = Math.hypot(a.vx, a.vy);
        a.vx += ((mg.x - a.x) / md) * P.arrowPull * dt;
        a.vy += ((mg.y - a.y) / md) * P.arrowPull * dt;
        const s2 = Math.hypot(a.vx, a.vy);
        a.vx *= sp / s2;
        a.vy *= sp / s2;
      } // arrows bend toward enemy magnets
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      for (const o of board.pucks) {
        if (o.pin || o.striker || !!o.enemy === a.enemy) continue;
        if (Math.hypot(o.x - a.x, o.y - a.y) < o.r) {
          a.t = 9;
          if (o.shield) {
            breakShield(o);
            break;
          }
          o.hp -= a.dmg;
          o.hit = 1;
          fl(o.x, o.y - o.r, o.hp > 0 ? String(o.hp) : "pop", "#fff");
          play("hit", 0.6, 1.4);
          if (o.hp <= 0) kill(o);
          else hpSize(o);
          break;
        }
      }
    }
    board.arrows = board.arrows.filter(
      (a) => a.t < 1.5 && a.x > -20 && a.x < W + 20 && a.y > -20 && a.y < H + 20,
    );
  }
}
