// battle.js: Rounds: starting a battle, the enemy team, releasing your team, results and the next
// round.
import { play } from "./audio.js";
import { phaseBanner } from "./banners.js";
import { UPS } from "./data.js";
import { fl } from "./fx.js";
import { P } from "./save.js";
import { randCol, shopIntro, shopPucks, spawnShop, tiersOpen } from "./shop.js";
import { board } from "./state/board.js";
import { fight } from "./state/fight.js";
import { juice } from "./state/juice.js";
import { run } from "./state/run.js";
import { ui } from "./state/ui.js";
import { units } from "./team.js";
import { hpPer, kindOf } from "./units.js";
import { H, LINE_H, W, home } from "./view.js";

let heldCols = [];
let fireT = 0;
let restT = 0;
let fired = false;

// --- the coloured pucks sit scattered in the top and middle; your white puck waits at the bottom
export function restart() {
  board.pucks = [];
  board.pops = [];
  board.floats = [];
  run.shots = 0;
  run.merges = 0;
  run.gold = P.startGold;
  run.turn = 0;
  run.roundTurn0 = 0;
  run.phase = "shop";
  run.round = 1;
  board.queue = [];
  board.bench = [];
  board.arrows = [];
  run.up = {};
  run.freeUsed = false;
  heldCols = [];
  ui.freezeMode = false;
  run.shopLevel = 0;
  spawnShop();
  const h = home();
  board.striker = {
    x: h.x,
    y: h.y,
    vx: 0,
    vy: 0,
    scale: 1,
    r: P.strikerSize * (run.up.big ? 1.35 : 1),
    col: "#f4f1ff",
    hit: 0,
    striker: true,
    back: false,
  };
  board.pucks.push(board.striker);
}
export function startBattle() {
  run.forceBattle = false;
  fight.aimT = 0;
  fight.stormT = 0;
  fight.stormAcc = 0;
  fight.skipping = false;
  run.phase = "aim";
  juice.banner = "";
  phaseBanner(
    run.round === P.finalRound ? "BOSS BATTLE" : "BATTLE PHASE",
    "Move your cursor to steer",
    "#ff3d8b",
  );
  play("popOut", 1);
  heldCols = shopPucks()
    .filter((k) => k.frozen)
    .map((k) => k.col);
  ui.freezeMode = false;
  ui.deleteMode = false;
  for (const k of shopPucks()) {
    board.pops.push({ x: k.x, y: k.y, r: k.r, t: 0, col: k.col });
    board.pucks.splice(board.pucks.indexOf(k), 1);
  }
  board.pucks.splice(board.pucks.indexOf(board.striker), 1);
  board.bench.forEach((k) => board.pucks.push(k));
  board.bench = [];
  const team = board.pucks.filter((k) => k.owned).sort((a, b) => units(b) - units(a));
  team.forEach((k) => {
    k.size0 = units(k);
    k.hp = Math.round(k.size0 * hpPer(k));
  });
  board.arrows = [];
  {
    const rl = team.filter((k) => kindOf(k) === "rally").length;
    if (rl)
      team.forEach((k) => {
        k.hp += 2 * rl;
      });
    if (run.up.hero_brawler)
      team.forEach((k) => {
        k.hp += 2;
      });
  } // Rally: every ally starts the fight with extra health
  run.roster = team.map((k, i) => {
    k.ri = i;
    return { col: k.col, size0: k.size0 };
  });
  board.queue = team.slice();
  layQueue();
  // enemy team: total size grows each round, random colours, lined up along the top
  let total = Math.round(1 + run.round * P.enemyGrow + P.enemyAccel * run.round * run.round),
    foes = [],
    total0 = total; // enemy size curve
  while (total > 0) {
    const u = Math.min(total, 1 + Math.floor(Math.random() * Math.min(3, run.round)));
    total -= u;
    foes.push({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      scale: Math.sqrt(u),
      r: P.size * Math.sqrt(u),
      col: randCol(),
      hit: 0,
      enemy: true,
      hp: u,
      size0: u,
    });
  }
  if (run.round === P.finalRound) {
    const bs = Math.min(14, Math.max(6, Math.round(total0 * 0.4)));
    // the boss: one big puck, plus a few small escorts (my call)
    foes = foes.filter(() => Math.random() < 0.5).slice(0, 3);
    foes.unshift({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      scale: Math.sqrt(bs),
      r: P.size * Math.sqrt(bs),
      col: "#b0344c",
      hit: 0,
      enemy: true,
      boss: true,
      weakA: Math.PI / 2,
      hp: bs,
      size0: bs,
    });
  }
  foes.forEach((f) => {
    f.hp = f.size0 * hpPer(f);
  });
  {
    const rl = foes.filter((f) => kindOf(f) === "rally").length;
    if (rl)
      foes.forEach((f) => {
        f.hp += 2 * rl;
      });
  }
  board.pucks.forEach((k) => {
    k.shield = kindOf(k) === "shield";
    k.cameBack = false;
  });
  foes.forEach((f, i) => {
    f.x = W * ((i + 0.5) / foes.length);
    f.y = 40 + f.r;
    f.vis = 0;
    f.pin = true;
    board.pucks.push(f);
  });
  foes.forEach((f) => {
    f.back = "in";
    f.bt = -Math.random() * 0.3;
  });
  foes.forEach((f, i) => setTimeout(() => play("pop", 0.6, 1 + i * 0.05), 350 + i * 90));
  fight.rec = {
    team: team.length,
    teamHp: team.reduce((s, k) => s + k.hp, 0),
    foes: foes.length,
    foeHp: foes.reduce((s, k) => s + k.hp, 0),
    wasted: 0,
  };
  fight.recap = []; // numbers for the end-of-battle recap
  if (!team.length) {
    juice.banner = "No team! You lose this round";
    juice.bannerT = 2;
    endBattle(false);
  }
}
function layQueue() {
  const h = home();
  let x = h.x;
  board.queue.forEach((k, i) => {
    k.vx = k.vy = 0;
    k.pin = true;
    if (i === 0) {
      k.x = h.x;
      k.y = h.y;
    } else {
      x -= board.queue[i - 1].r + k.r + 6;
      k.x = x;
      k.y = h.y;
    }
  });
}
export function fire(v) {
  fired = true;
  run.phase = "fight";
  restT = 0;
  fight.pulling = false;
  const vx = v.dx * P.power,
    vy = v.dy * P.power;
  fight.autoRel = !!v.auto;
  board.queue.forEach((k, i) => {
    k.fireAt = i * (v.auto ? P.releaseGap : 0.12);
    k.fvx = vx;
    k.fvy = vy;
  });
  fireT = 0;
  const foes = board.pucks.filter((k) => k.enemy),
    h = home();
  foes.forEach((f, i) => {
    const tx = h.x + (Math.random() - 0.5) * W * 0.5,
      ty = h.y - 60,
      dx = tx - f.x,
      dy = ty - f.y,
      d = Math.hypot(dx, dy),
      sp = P.maxPull * P.power * (0.6 + Math.random() * 0.4);
    f.pin = false;
    f.vx = (dx / d) * sp;
    f.vy = (dy / d) * sp;
  });
  play("fling", 1);
}
export function endBattle(win) {
  run.phase = "result";
  fight.resultT = 0;
  run.lostWin = win;
  if (fight.rec) {
    const mine = board.pucks.filter((k) => k.owned && !k.enemy && !k.striker),
      fs = board.pucks.filter((k) => k.enemy);
    if (win === true)
      for (const k of mine)
        if (
          kindOf(k) === "mage" &&
          (k.size0 || units(k)) < 6 &&
          k.ri !== undefined &&
          run.roster[k.ri]
        ) {
          k.size0 = (k.size0 || units(k)) + 1;
          run.roster[k.ri].size0 = k.size0;
          fl(k.x, k.y - k.r, "+1 size", "#b44dff");
        }
    fight.tally = mine.map((k, i) => ({
      col: k.col,
      hp: Math.max(0, Math.round(k.hp || 0)),
      kind: kindOf(k),
      t0: 0.35 + i * 0.32,
      chimed: false,
    }));
    fight.tallyT = 0;
    fight.tallyDone = false;
    fight.recap = [];
    if (win === false || win === null) {
      fight.recap.push(
        "Enemy left: " +
          fs.length +
          " pucks, " +
          Math.round(fs.reduce((s, k) => s + (k.hp || 0), 0)) +
          " health",
      );
      if (fight.rec.wasted > 0)
        fight.recap.push(fight.rec.wasted + " of your pucks died without hitting an enemy");
    }
  }

  juice.banner =
    win === true
      ? run.round >= P.finalRound
        ? "Boss down! Run complete"
        : "You win!"
      : win === false
        ? "You lose"
        : "Draw";
  juice.bannerT = 2.4;
  play(win === true ? "merge" : "no", 1);
}
export function toTitle(msg, won) {
  run.lastRun = msg || "";
  run.lastRunWin = !!won;
  restart();
  run.phase = "title";
  play("popOut", 1);
}
export function nextRound() {
  board.arrows = [];
  run.round++;
  run.gold += P.turnGold + (run.up.hero_banker ? 1 : 0);
  run.roundTurn0 = run.turn;
  for (const k of board.pucks.filter((k) => k.enemy)) {
    board.pops.push({ x: k.x, y: k.y, r: k.r, t: 0, col: k.col });
  }
  board.pucks = board.pucks.filter((k) => !k.enemy && !k.owned);
  for (const r of run.roster)
    board.pucks.push({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      scale: Math.sqrt(r.size0),
      r: P.size * Math.sqrt(r.size0),
      col: r.col,
      hit: 0,
      owned: true,
      bought: -1,
      size0: r.size0,
    });
  const top = 60,
    bot = H - LINE_H - 60;
  for (const k of board.pucks) {
    k.vx = k.vy = 0;
    k.pin = false;
    k.hp = undefined;
    k.scale = Math.sqrt(k.size0 || units(k));
    k.r = P.size * k.scale; // survivors heal back to their size
    k.x = 60 + Math.random() * (W - 120);
    k.y = top + Math.random() * (bot - top);
    k.bought = -1;
  }
  run.freeUsed = false;
  if (!P.teamInShop && !run.up.table) {
    board.bench = board.pucks.filter((k) => k.owned);
    board.pucks = board.pucks.filter((k) => !k.owned);
  } // team waits off the table during the shop
  spawnShop(heldCols.splice(0));
  const h = home();
  board.striker.x = h.x;
  board.striker.y = h.y;
  board.striker.vx = board.striker.vy = 0;
  board.striker.back = "in";
  board.striker.bt = 0;
  board.striker.vis = 0;
  board.pucks.push(board.striker);
  run.phase = "shop";
  juice.banner = "";
  shopIntro(
    "Round " +
      run.round +
      "/" +
      P.finalRound +
      "  ·  +" +
      P.turnGold +
      " gold" +
      (tiersOpen() > tiersOpen(run.round - 1) ? "  ·  Tier " + tiersOpen() + " open" : "") +
      (run.round === P.finalRound ? "  ·  FINAL ROUND" : ""),
  );
  if ((run.round - 1) % 3 === 0) {
    const pool = UPS.filter((u) => !run.up[u[0]]);
    run.offer = [];
    while (run.offer.length < 3 && pool.length)
      run.offer.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    run.offerTitle = "CHOOSE AN UPGRADE";
    run.offerSub = "";
    if (run.offer.length) {
      run.phase = "upgrade";
      juice.banner = "";
      juice.bannerT = 0;
      run.upT = 0;
    }
  }
}
export function releaseTick(dt) {
  if (run.phase === "fight") {
    fireT += dt;
    for (const k of board.queue) {
      if (k.pin && fireT >= k.fireAt) {
        const h = home();
        k.x = h.x;
        k.y = h.y;
        k.pin = false;
        if (fight.autoRel) {
          let dx = ui.aimPt.x - h.x,
            dy = Math.min(ui.aimPt.y - h.y, -30);
          const d = Math.hypot(dx, dy) || 1;
          k.vx = (dx / d) * P.releaseSpeed;
          k.vy = (dy / d) * P.releaseSpeed;
        } else {
          k.vx = k.fvx;
          k.vy = k.fvy;
        }
      }
    }
  } // each puck leaves toward where your cursor is at that moment
}
