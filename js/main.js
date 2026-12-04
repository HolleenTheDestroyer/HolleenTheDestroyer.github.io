// main.js: Starts the game and runs the game loop (tick = game rules each frame, loop = tick + draw
// + CRT).
import { musTick } from "./audio.js";
import { endBattle, fire, nextRound, restart, startBattle, toTitle } from "./battle.js";
import { initPractice, practiceTick } from "./practice.js";
import { glFrame, initCrt } from "./crt.js";
import { initDevHooks } from "./devhooks.js";
import { initInput, initKeys, keyTick } from "./input.js";
import { initMute } from "./mute.js";
import { allStill, step } from "./physics.js";
import { draw } from "./render.js";
import { P, applySavedDefaults } from "./save.js";
import { initFeelPanel, initPanelButtons } from "./settings.js";
import { cost, shopPucks } from "./shop.js";
import { initSim } from "./sim.js";
import { board } from "./state/board.js";
import { fight } from "./state/fight.js";
import { juice } from "./state/juice.js";
import { run } from "./state/run.js";
import { ui } from "./state/ui.js";
import { fit, initView } from "./view.js";

if (location.hash.startsWith("#autotest"))
  // test runs only
  window.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 16);

let pullT = 0;
let last;
export function tick(dt) {
  if (run.phase === "aim") {
    fight.aimT += dt;
    // players release with a click, tap or Space; test links (any #hash) release by themselves
    if (fight.aimT >= P.aimDelay && location.hash.length > 1)
      fire({ dx: 0, dy: -1, L: 1, auto: true });
  }
  musTick(dt);
  keyTick(dt);
  practiceTick(dt);
  if (fight.slowT > 0) fight.slowT -= dt;
  const spd = Math.max(
      (run.phase === "fight" ? P.battleSpeed : 1) * (fight.slowT > 0 ? 0.25 : 1),
      fight.skipping && run.phase === "fight" ? 6 : 0,
    ),
    n = Math.max(4, Math.round(4 * spd));
  if (juice.freezeT > 0) juice.freezeT -= dt;
  // battle speed slows or speeds only the fight; more sub-steps when faster so pucks never skip
  // through each other
  else for (let i = 0; i < n; i++) step((dt * spd) / n);
  if (
    run.phase === "shop" &&
    !ui.grab &&
    allStill() &&
    (run.forceBattle || (run.gold < P.shotCost && !(run.up.thrifty && !run.freeUsed)))
  ) {
    run.forceBattle = false;
    startBattle();
  }
  if (run.phase === "shop" && run.turn > run.roundTurn0 && allStill() && !ui.grab) {
    const sp = shopPucks();
    const cheapest = sp.length ? Math.min(...sp.map(cost)) : Infinity;
    if (run.gold < cheapest + P.shotCost) startBattle();
  }
  if (run.phase === "fight") {
    const mine = board.pucks.filter((k) => k.owned && !k.enemy),
      foes = board.pucks.filter((k) => k.enemy);
    const allOut = board.queue.every((k) => !k.pin);
    if ((allOut && !mine.length) || !foes.length) endBattle(mine.length ? true : false);
    else if (allOut) {
      if (!fight.pulling) {
        if (board.pucks.every((k) => k.pin || Math.hypot(k.vx, k.vy) < P.pullSpeed)) {
          fight.pulling = true;
          pullT = 0;
          juice.banner = "";
        }
      } else {
        pullT += dt * spd;
        if (pullT > 15) {
          const a = mine.reduce((s, k) => s + k.hp, 0),
            b = foes.reduce((s, k) => s + k.hp, 0);
          endBattle(a > b ? true : a < b ? false : null);
        }
      }
    }
  }
  if (run.phase === "result") {
    fight.resultT += dt;
    if (
      fight.resultT >
      Math.max(
        run.lostWin === false ? 5 : run.round >= P.finalRound && run.lostWin === true ? 4 : 2.2,
        fight.tally.length ? Math.min(9, fight.tally.length * 0.32 + 2.4) : 0,
      )
    ) {
      if (run.lostWin === false) toTitle("Lost in round " + run.round);
      else if (run.round >= P.finalRound && run.lostWin === true)
        toTitle("You beat the boss! Run complete in " + run.round + " rounds", true);
      else nextRound();
    }
  }
}
function loop(t) {
  let dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  if (!window.__simRunning) {
    // one bad frame must never stop the game: catch it, report it, keep the loop going
    try {
      tick(dt);
    } catch (e) {
      try {
        if (window.onerror) window.onerror("tick: " + e.message, "", 0, 0, e);
      } catch (er) {}
    }
    try {
      draw(dt);
      glFrame();
    } catch (e) {
      try {
        if (window.onerror) window.onerror("draw: " + e.message, "", 0, 0, e);
      } catch (er) {}
    }
  }
  requestAnimationFrame(loop);
}

// --- start the game: the same steps in the same order as the old one-file version
applySavedDefaults();
initFeelPanel();
initView();
initPanelButtons();
initInput();
initKeys();
initMute();
initPractice();

fit();
restart();
run.phase = "title";
initDevHooks();
initCrt();

last = performance.now();

requestAnimationFrame(loop);
initSim();
