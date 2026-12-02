// collide.js: Puck-to-puck hits: battle damage, buying with your striker, merges, bouncing.
import { play } from "./audio.js";
import { fl } from "./fx.js";
import { P } from "./save.js";
import { capNow, cost } from "./shop.js";
import { board } from "./state/board.js";
import { juice } from "./state/juice.js";
import { run } from "./state/run.js";
import { ui } from "./state/ui.js";
import { joinTeam, merge, teamCount, teamMatch, units } from "./team.js";
import { breakShield, hpPer, hpSize, kill, kindOf } from "./units.js";

let lastHit = 0;
export function collide() {
  for (let i = 0; i < board.pucks.length; i++)
    for (let j = i + 1; j < board.pucks.length; j++) {
      const a = board.pucks[i],
        b = board.pucks[j];
      if (a.back || b.back || a.pin || b.pin) continue;
      if (run.phase === "result") continue;
      let dx = b.x - a.x,
        dy = b.y - a.y,
        d = Math.hypot(dx, dy),
        m = a.r + b.r;
      if (d >= m || d === 0) continue;
      {
        let skip = false;
        const nw = performance.now();
        for (const [x, y] of [
          [a, b],
          [b, a],
        ])
          if (kindOf(x) === "phase" && !!x.enemy !== !!y.enemy && !y.striker) {
            if (x.phWith === y && nw < x.phUntil) skip = true;
            else if (!x.phUsed) {
              x.phUsed = true;
              x.phWith = y;
              x.phUntil = nw + 650;
              skip = true;
              fl(x.x, x.y - x.r, "phase", "#d9d9ff");
            }
          }
        if (skip) continue;
      } // Phase: passes through the first enemy it touches
      if (!!a.enemy !== !!b.enemy && !a.striker && !b.striker) {
        // battle: the bigger puck always wins
        const key =
          Math.min(board.pucks.indexOf(a), board.pucks.indexOf(b)) +
          "_" +
          (a.id || (a.id = Math.random())) +
          (b.id || (b.id = Math.random()));
        const now = performance.now();
        a.cd = a.cd || {};
        if (!a.cd[b.id] || now - a.cd[b.id] > 350) {
          a.cd[b.id] = now;
          for (const [k, o] of [
            [a, b],
            [b, a],
          ])
            if (!k.enemy && o.enemy && kindOf(k) === "magnet") {
              k.size0 = (k.size0 || units(k)) + 1 / hpPer(k);
              k.hp = Math.round(k.hp + 1);
              if (k.ri !== undefined && run.roster[k.ri]) run.roster[k.ri].size0 = k.size0;
              fl(k.x, k.y - k.r - 18, "+1 max", "#b9a2ff");
            }
          a.touched = b.touched = true;
          const bo = a.boss ? a : b.boss ? b : null,
            bn = kindOf(a) === "bouncer" ? a : kindOf(b) === "bouncer" ? b : null;
          if (bo) {
            const al = bo === a ? b : a,
              ang = Math.atan2(al.y - bo.y, al.x - bo.x),
              dA = Math.abs(
                ((((ang - (bo.weakA || 0)) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) -
                  Math.PI,
              );
            if (dA < 0.6) {
              bo.hp -= al.hp * 2;
              al.hit = 1;
              fl(bo.x, bo.y - bo.r - 22, "WEAK SPOT!", "#ffe08a");
              play("merge", 1);
              // boss: a hit on the glowing weak spot does double your puck's health and your puck
              // survives
            } else {
              bo.hp -= Math.max(1, Math.ceil(al.hp / 3));
              if (al.shield) breakShield(al);
              else al.hp = 0;
            }
          } // anywhere else it is armoured: it only takes a third and your puck dies
          else if (bn) {
            const o = bn === a ? b : a;
            if (o.shield) breakShield(o);
            else o.hp -= 2;
            if (bn.shield) breakShield(bn);
            else bn.hp -= 1;
            fl(bn.x, bn.y - bn.r, "bounce", "#ffe14d");
          } // Bouncer: no kill on contact; it takes 1, deals 2
          else {
            const lose = a.hp === b.hp ? [a, b] : [a.hp < b.hp ? a : b];
            if (lose.length === 1) {
              const w = lose[0] === a ? b : a,
                l = lose[0];
              if (l.shield) breakShield(l);
              else {
                w.hp -= Math.ceil(l.hp * (kindOf(w) === "titan" ? 0.5 : 1));
                if (kindOf(w) === "vampire") w.hp += Math.ceil(l.hp / 2);
                l.hp = 0;
              }
            } else
              for (const k of lose) {
                if (k.shield) breakShield(k);
                else k.hp = 0;
              }
          }
          for (const k of [a, b]) {
            fl(k.x, k.y - k.r, k.hp > 0 ? String(k.hp) : "pop", "#fff");
            if (k.hp <= 0) {
              k.dead = true;
            } else {
              hpSize(k);
            }
          }
          for (let i = 0; i < (a.hp <= 0 || b.hp <= 0 ? 16 : 8); i++) {
            const an = Math.random() * 6.283,
              sp = 120 + Math.random() * 260;
            board.sparks.push({
              x: (a.x + b.x) / 2,
              y: (a.y + b.y) / 2,
              vx: Math.cos(an) * sp,
              vy: Math.sin(an) * sp,
              t: 0,
              col: i % 2 ? "#ffe08a" : "#fff",
            });
          } // hit sparks
          play("hit", 1);
          {
            const dead = a.hp <= 0 || b.hp <= 0;
            juice.shakeA = Math.max(juice.shakeA, (dead ? 7 : 3) * P.shake);
            juice.shakeT = 0.2;
            if (dead && P.shake > 0)
              juice.freezeT = Math.max(juice.freezeT, (0.06 * P.shake) / 0.6);
          } // juice: bump the board, and freeze a moment when a puck dies
          if (a.dead || b.dead) {
            for (const k of [a, b]) if (k.dead) kill(k);
            return;
          }
        }
      } else if (a.striker || b.striker) {
        const u = a.striker ? b : a; // your white puck buys what it hits
        if (!u.owned && !u.tried) {
          u.tried = run.turn;
          const c = cost(u);
          if (run.gold >= c) {
            if (teamCount() >= capNow()) {
              const m = teamMatch(u),
                st = a.striker ? a : b;
              if (m) {
                run.gold -= c;
                fl(u.x, u.y - u.r, "-" + c, "#f0c860");
                fl(u.x, u.y - u.r - 24, "joined your team!", "#2bffcf");
                joinTeam(m, u);
                play("merge", 1);
                return;
              }
              play("no", 0.7);
              fl(u.x, u.y - u.r, "team full: sell one", "#ff8a8a");
              st.vx = st.vy = 0;
              st.back = "out";
              st.bt = 0;
              play("popOut", 0.8);
              return;
            }
            run.gold -= c;
            u.owned = true;
            u.bought = run.turn;
            play("buy", 0.9);
            fl(u.x, u.y - u.r, "-" + c, "#f0c860");
          } else {
            play("no", 0.7);
            fl(u.x, u.y - u.r, "need " + c + "g", "#ff8a8a"); // can't pay: the shot ends right here
            const st = a.striker ? a : b;
            st.vx = st.vy = 0;
            st.back = "out";
            st.bt = 0;
            play("popOut", 0.8);
            return;
          }
        }
      } else if (a.col === b.col && run.phase !== "shop") {
        if (!!a.enemy === !!b.enemy) {
          const hp = (a.hp || 0) + (b.hp || 0);
          merge(a, b);
          a.hp = hp;
          a.size0 = (a.size0 || 0) + (b.size0 || 0);
          hpSize(a);
          return;
        }
      } else if (a.col === b.col) {
        if (a.owned === b.owned) {
          merge(a, b);
          return;
        } else {
          const o = a.owned ? a : b,
            u = a.owned ? b : a;
          if (o.bought === run.turn) {
            fl(u.x, u.y - u.r, "free!", "#8fe06a");
            merge(o, u);
            o.bought = run.turn;
            return;
          } // bought this turn: the second one is free
          const c = cost(u);
          if (run.gold >= c) {
            run.gold -= c;
            fl(u.x, u.y - u.r, "-" + c, "#f0c860");
            play("buy", 0.7);
            merge(o, u);
            return;
          }
        }
      }
      const nx = dx / d,
        ny = dy / d;
      const ma = a === ui.grab ? 1e9 : a.r * a.r * (kindOf(a) === "anvil" ? 3 : 1),
        mb = b === ui.grab ? 1e9 : b.r * b.r * (kindOf(b) === "anvil" ? 3 : 1),
        over = m - d; // Anvil is three times as heavy
      a.x -= (nx * over * mb) / (ma + mb);
      a.y -= (ny * over * mb) / (ma + mb);
      b.x += (nx * over * ma) / (ma + mb);
      b.y += (ny * over * ma) / (ma + mb);
      const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rv > 0) continue;
      {
        const t = performance.now();
        if (-rv > 80 && t - lastHit > 50) {
          lastHit = t;
          play("hit", Math.min(1, -rv / 900));
        }
      }
      const s = Math.min(1, -rv / 600);
      a.hit = Math.max(a.hit, s);
      b.hit = Math.max(b.hit, s);
      const jimp = (-(1 + P.puckBounce) * rv) / (1 / ma + 1 / mb);
      a.vx -= (jimp * nx) / ma;
      a.vy -= (jimp * ny) / ma;
      b.vx += (jimp * nx) / mb;
      b.vy += (jimp * ny) / mb;
    }
}
