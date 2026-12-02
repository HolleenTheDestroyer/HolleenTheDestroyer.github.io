// boss.js: The boss: its slam attack and the B key / #boss jump straight to the boss fight. (The
// boss's size and its weak spot hits are in battle.js and collide.js.)
import { audioOn, play } from "./audio.js";
import { nextRound, restart, startBattle } from "./battle.js";
import { COLS } from "./data.js";
import { fl } from "./fx.js";
import { P } from "./save.js";
import { board } from "./state/board.js";
import { juice } from "./state/juice.js";
import { run } from "./state/run.js";
import { breakShield, hpSize, kill } from "./units.js";

export function bossTick(dt) {
  if (run.phase === "fight") {
    for (const b of board.pucks) {
      if (!b.boss || b.pin || b.back) continue;
      // the weak spot circles the boss
      b.weakA = (b.weakA === undefined ? Math.PI / 2 : b.weakA) + dt * 1.6;
      b.atkT = (b.atkT === undefined ? 7 : b.atkT) - dt;
      if (b.atkT <= 0) {
        b.atkGap = Math.max(3.5, (b.atkGap || 7) - 0.5);
        b.atkT = b.atkGap; // the slam: shoves and hurts your pucks, a bit faster each time
        juice.shakeA = Math.max(juice.shakeA, 10 * P.shake);
        juice.shakeT = 0.35;
        play("hit", 1);
        fl(b.x, b.y - b.r - 22, "SLAM!", "#ff6a6a");
        b.hit = 1;
        for (const k of board.pucks.slice()) {
          if (k.enemy || k.striker || k.pin || k.back) continue;
          const dx = k.x - b.x,
            dy = k.y - b.y,
            d = Math.hypot(dx, dy) || 1;
          k.vx += (dx / d) * 650;
          k.vy += (dy / d) * 650;
          if (k.shield) breakShield(k);
          else {
            k.hp -= 3;
            if (k.hp <= 0) kill(k);
            else {
              fl(k.x, k.y - k.r, "-3", "#ff8a8a");
              hpSize(k);
            }
          }
        }
      }
    }
  }
}

export function jumpToBoss() {
  audioOn();
  restart();
  run.round = Math.max(1, P.finalRound - 1);
  board.pucks = board.pucks.filter((k) => !k.striker); // nextRound puts your white puck back itself
  run.roster = [
    [3, 6],
    [4, 6],
    [5, 5],
    [6, 5],
    [3, 4],
    [1, 4],
    // magnet 6, archer 6, shield 5, comeback 5, magnet 4, plain 4
  ].map(([c, u]) => ({ col: COLS[c], size0: u }));
  nextRound();
  run.gold = 0;
  startBattle();
}
