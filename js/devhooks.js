// devhooks.js: Test hooks for development: window.__sling and the #boss, #...-log and #autotest
// links.
import { fire, nextRound, startBattle } from "./battle.js";
import { jumpToBoss } from "./boss.js";
import { COLS, MAXSIZE, ODDS } from "./data.js";
import { draw } from "./render.js";
import { P } from "./save.js";
import { climb, climbCost, reroll, shopPucks, tiersOpen } from "./shop.js";
import { board } from "./state/board.js";
import { juice } from "./state/juice.js";
import { run } from "./state/run.js";
import { ui } from "./state/ui.js";
import { view } from "./state/view.js";
import { mergeTeam, units } from "./team.js";
import { kindOf } from "./units.js";
import { cv } from "./view.js";

export function initDevHooks() {
  window.__sling = {
    draw: () => draw(0.016),
    tip: () => {
      const k = shopPucks()[0];
      k.col = COLS[11];
      ui.hoverPt = { x: k.x, y: k.y };
    },
    reroll,
    climb,
    mergeTeam,
    boss: () => jumpToBoss(),
    upgradeTest: () => {
      run.round = 3;
      nextRound();
    },
    arrows: () => board.arrows.length,
    own: (n) => {
      shopPucks()
        .slice(0, n)
        .forEach((k) => (k.owned = true));
    },
    startBattle,
    fire: (dx, dy) => fire({ dx, dy, L: Math.hypot(dx, dy) }),
    phase: () => run.phase,
    info: () =>
      board.pucks
        .map((k) => (k.enemy ? "E" : k.owned ? "Y" : k.striker ? "W" : "S") + (k.hp ?? ""))
        .join(" ") +
      " | " +
      run.phase +
      " " +
      juice.banner,
  }; // test hook
  if (location.hash === "#uptest") {
    window.__sling.upgradeTest();
  }
  if (location.hash === "#climb-log") {
    run.phase = "shop";
    run.gold = 30;
    setTimeout(() => {
      const out = [];
      for (let i = 0; i < 5; i++) {
        out.push(
          "lvl " +
            tiersOpen() +
            " cost " +
            (tiersOpen() < 4 ? climbCost() : "-") +
            " gold " +
            run.gold +
            " odds " +
            ODDS[tiersOpen() - 1].join("/"),
        );
        window.__sling.climb();
      }
      console.log("CL " + out.join(" | "));
    }, 400);
  }
  if (location.hash === "#mm-log") {
    run.phase = "shop";
    run.up.matchmaker = true;
    setTimeout(() => {
      const mk = (u) => ({
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        scale: Math.sqrt(u),
        r: P.size * Math.sqrt(u),
        col: COLS[1],
        hit: 0,
        owned: true,
        bought: -1,
        size0: u,
      });
      board.bench = [mk(1), mk(1)];
      const g0 = run.gold;
      window.__sling.mergeTeam(board.bench[0], board.bench[1]);
      console.log("MM gold " + g0 + " -> " + run.gold);
    }, 300);
  }
  if (location.hash === "#merge-log") {
    run.phase = "shop";
    setTimeout(() => {
      const mk = (u) => ({
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        scale: Math.sqrt(u),
        r: P.size * Math.sqrt(u),
        col: COLS[1],
        hit: 0,
        owned: true,
        bought: -1,
        size0: u,
      });
      board.bench = [mk(1), mk(1), mk(3)];
      const a = board.bench[0];
      window.__sling.mergeTeam(a, board.bench[1]);
      console.log(
        "MG after 1+1 -> units " +
          units(a) +
          " bench " +
          board.bench.length +
          " fit3 " +
          (units(a) + units(board.bench[1]) <= 4) +
          " (2+3 allowed? " +
          (units(a) + units(board.bench[1]) <= MAXSIZE) +
          ")",
      );
    }, 300);
  }
  if (location.hash === "#tip-log") {
    run.phase = "shop";
    setTimeout(() => {
      for (const k of board.pucks)
        if (k.ent) {
          k.y = k.ent.ty;
          k.vis = 1;
          delete k.ent;
          k.pin = false;
        }
      window.__sling.tip();
      window.__sling.draw();
      window.__sling.draw();
      console.log(
        "TIP drawn ok hover " + Math.round(ui.hoverPt.x) + "," + Math.round(ui.hoverPt.y),
      );
    }, 500);
  }
  if (location.hash === "#hero-log") {
    setTimeout(() => {
      const R = cv.getBoundingClientRect(),
        fire = (wx, wy) =>
          cv.dispatchEvent(
            new PointerEvent("pointerdown", {
              clientX: R.left + view.VX + wx * view.VS,
              clientY: R.top + view.VY + wy * view.VS,
              bubbles: true,
              pointerId: 1,
            }),
          );
      fire(100, 100);
      const ph1 = run.phase;
      window.__sling.draw();
      window.__sling.draw();
      const c = run.cards[0];
      const nm = c && c.u[1];
      fire(c.x + 20, c.y + 20);
      console.log(
        "HERO phase after title " +
          ph1 +
          " offer " +
          run.offer.length +
          " picked " +
          nm +
          " -> phase " +
          run.phase +
          " gold " +
          run.gold +
          " up " +
          JSON.stringify(run.up) +
          " level " +
          tiersOpen(),
      );
    }, 400);
  }
  if (location.hash === "#rr-log") {
    run.phase = "shop";
    setTimeout(() => {
      console.log(
        "RR before gold " +
          run.gold +
          " " +
          shopPucks()
            .map((k) => k.col)
            .join(","),
      );
      const f = shopPucks()[0];
      f.frozen = true;
      const keep = f.col;
      window.__sling.reroll();
      console.log(
        "RR after gold " +
          run.gold +
          " " +
          shopPucks()
            .map((k) => k.col)
            .join(",") +
          " frozenKept " +
          shopPucks().some((k) => k.frozen && k.col === keep) +
          " count " +
          shopPucks().length,
      );
    }, 500);
  }
  if (location.hash.startsWith("#boss")) {
    jumpToBoss();
    if (location.hash === "#boss-log")
      setInterval(() => console.log("B " + window.__sling.info() + " round " + run.round), 700);
  }
  if (location.hash.startsWith("#autotest")) {
    const S = window.__sling;
    if (location.hash.includes("storm")) P.stormStart = 3;
    if (location.hash.includes("boss")) P.finalRound = 1;
    if (location.hash.includes("units")) {
      shopPucks().forEach(
        (k, i) =>
          (k.col =
            COLS[
              location.hash.match(/allkinds(\d+)/)
                ? 7 + ((i + +location.hash.match(/allkinds(\d+)/)[1]) % 15)
                : location.hash.includes("splitters")
                  ? 7
                  : 3 + (i % 2)
            ]),
      );
      P.unitChance = 1;
    }
    S.own(location.hash.includes("allkinds") ? 7 : 3);
    S.startBattle();
    if (!location.hash.includes("auto")) setTimeout(() => S.fire(0, -150), 1200);
    setInterval(
      () =>
        console.log(
          "T " +
            S.info() +
            " arrows " +
            S.arrows() +
            " kinds " +
            board.pucks.map(kindOf).filter(Boolean).join(","),
        ),
      500,
    );
  }
}
