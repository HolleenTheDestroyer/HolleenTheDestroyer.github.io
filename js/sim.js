// sim.js: Fast balance simulation (#sim&runs=N): a simple bot plays whole runs with no drawing.
import { fire, restart, startBattle } from "./battle.js";
import { HEROES, MAXSIZE } from "./data.js";
import { maxPull } from "./input.js";
import { tick } from "./main.js";
import { allStill } from "./physics.js";
import { P } from "./save.js";
import { applyPerk, capNow, climb, climbCost, cost, shopPucks, tiersOpen } from "./shop.js";
import { board } from "./state/board.js";
import { fight } from "./state/fight.js";
import { run } from "./state/run.js";
import { ui } from "./state/ui.js";
import { mergeTeam, teamCount, teamMatch, units } from "./team.js";
import { kindOf } from "./units.js";
import { home } from "./view.js";

// --- fast simulation for balance checks (#sim): a simple bot plays whole runs with no drawing
function simRuns(N) {
  const out = [];
  const oldPlay = window.__noSound;
  window.__simRunning = true;
  for (let r = 0; r < N; r++) {
    restart();
    {
      const hh = HEROES[Math.floor(Math.random() * HEROES.length)];
      run.up[hh[0]] = true;
      applyPerk(hh[0]);
    }
    const log = [];
    let guard = 0,
      lastPhase = "",
      cur = null,
      maxRound = 1;
    while (guard++ < 200000) {
      if (run.phase === "title") break;
      if (run.phase === "upgrade") {
        const c = run.offer[Math.floor(Math.random() * run.offer.length)];
        run.up[c[0]] = true;
        applyPerk(c[0]);
        if (c[0] === "big") board.striker.r = P.strikerSize * 1.35;
        run.phase = "shop";
        continue;
      }
      maxRound = Math.max(maxRound, run.round);
      if (run.phase === "shop" && allStill() && !board.striker.back) {
        // bot shot: aim at a random affordable shop puck (updated for the cap, merging and Tier up)
        if (tiersOpen() < 6 && run.gold >= climbCost() + 4 && Math.random() < 0.5) climb();
        for (let i = 0; i < board.bench.length; i++)
          for (let j = i + 1; j < board.bench.length; j++)
            if (
              board.bench[i] &&
              board.bench[j] &&
              board.bench[i].col === board.bench[j].col &&
              units(board.bench[i]) + units(board.bench[j]) <= MAXSIZE
            ) {
              mergeTeam(board.bench[i], board.bench[j]);
              i = -1;
              break;
            }
        const atCap = teamCount() >= capNow();
        const sp = shopPucks().filter(
          (k) => cost(k) <= run.gold - P.shotCost && (!atCap || teamMatch(k)),
        );
        const shotNow = run.up.thrifty && !run.freeUsed ? 0 : P.shotCost;
        if (sp.length && run.gold >= shotNow + Math.min(...sp.map(cost))) {
          const t = sp[Math.floor(Math.random() * sp.length)];
          const dx = t.x - board.striker.x,
            dy = t.y - board.striker.y,
            d = Math.hypot(dx, dy),
            err = (Math.random() - 0.5) * 0.25,
            a = Math.atan2(dy, dx) + err,
            sp2 = Math.min(maxPull(), 60 + d * 0.5) * P.power;
          if (run.up.thrifty && !run.freeUsed) run.freeUsed = true;
          run.gold -= shotNow;
          board.striker.vx = Math.cos(a) * sp2;
          board.striker.vy = Math.sin(a) * sp2;
          run.shots++;
          run.turn++;
        } else startBattle();
        // the bot ends the shop when it cannot buy anything (the game has no Start battle button
        // yet)
      }
      if (run.phase === "aim") {
        cur = {
          round: run.round,
          team: board.queue.length,
          teamSize: board.queue.reduce((s, k) => s + units(k), 0),
          teamHp: board.queue.reduce((s, k) => s + k.hp, 0),
          kinds: board.queue.map((k) => kindOf(k) || "plain").join(","),
          foes: board.pucks.filter((k) => k.enemy).length,
          foeSize: board.pucks.filter((k) => k.enemy).reduce((s, k) => s + k.size0, 0),
          foeHp: board.pucks.filter((k) => k.enemy).reduce((s, k) => s + k.hp, 0),
          gold: run.gold,
        };
        const foes = board.pucks.filter((k) => k.enemy),
          cxm = foes.reduce((s, k) => s + k.x, 0) / foes.length,
          cym = foes.reduce((s, k) => s + k.y, 0) / foes.length,
          h = home();
        ui.aimPt = { x: cxm, y: cym };
        fire({ dx: 0, dy: -1, L: 1, auto: true });
      }
      if (run.phase === "result" && (!cur || cur.round !== run.round)) {
        cur = {
          round: run.round,
          team: 0,
          teamSize: 0,
          gold: run.gold,
          result: "loss(no team)",
          done: true,
        };
        log.push(cur);
      }
      if (run.phase === "result" && cur && !cur.done) {
        cur.done = true;
        cur.result = run.lostWin === true ? "win" : run.lostWin === false ? "loss" : "draw";
        cur.left = board.pucks.filter((k) => k.owned && !k.enemy).length;
        cur.foesLeft = board.pucks.filter((k) => k.enemy).length;
        log.push(cur);
        fight.resultT = 99;
      }
      tick(1 / 60);
      if (run.phase === "title" || run.round > 15) break;
    }
    out.push({ rounds: maxRound, log });
  }
  window.__simRunning = false;
  return out;
}

export function initSim() {
  window.__simRuns = simRuns;
  if (location.hash.startsWith("#sim")) {
    const gm = location.hash.match(/grow=([\d.]+)/);
    if (gm) P.enemyGrow = +gm[1];
    const am = location.hash.match(/accel=([\d.]+)/);
    if (am) P.enemyAccel = +am[1];
    setTimeout(() => {
      const rm = location.hash.match(/runs=(\d+)/),
        res = simRuns(rm ? +rm[1] : 100);
      const pre = document.createElement("pre");
      pre.id = "simout";
      pre.textContent = JSON.stringify(res);
      document.body.appendChild(pre);
    }, 300);
  }
}
