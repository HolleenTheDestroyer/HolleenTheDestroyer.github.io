// practice.js: The scripted practice round on the player's first play. A fixed shop, a fixed
// team and two weak foes, so every step works the same way. The coach line and its ring wait for
// the real action at each step; drawing lives in practice_ui.js. Skip goes to a fresh real run.
import { play } from "./audio.js";
import { restart } from "./battle.js";
import { COLS } from "./data.js";
import { startRun } from "./newrun.js";
import { practiceRemember, practiceSeen } from "./remember.js";
import { P } from "./save.js";
import { climbCost, fixedShopPuck, setShopHook, shopPucks, tiersOpen } from "./shop.js";
import { board } from "./state/board.js";
import { fight } from "./state/fight.js";
import { run } from "./state/run.js";
import { ui } from "./state/ui.js";
import { teamCount } from "./team.js";
import { W, home } from "./view.js";

const GOLD = COLS[1],
  TEAL = COLS[0],
  PINK = COLS[2],
  MAG = COLS[3],
  SKY = COLS[4],
  SPLIT = COLS[7];
const START_GOLD = 50;

const pr = {
  on: false,
  line: 0,
  shown: false,
  seen: false,
  rolls: 0,
  partner: null,
  delArmed: false,
  delDone: false,
  shots0: 0,
  team0: 0,
  merges0: 0,
  shop0: 0,
  rolls0: 0,
  tier0: 0,
  closeT: 0,
  foesSet: false,
};

// --- small helpers on the live board
function puckY(k) {
  return k.ent ? k.ent.ty : k.y;
}
function goldShop() {
  return shopPucks().find((k) => !k.ent && k.col === GOLD);
}
function teamCols() {
  const out = {};
  for (const k of board.pucks) if (k.owned && !k.enemy) out[k.col] = 1;
  return out;
}
function oddShop() {
  const tc = teamCols();
  return shopPucks().find((k) => !k.ent && !tc[k.col]);
}
function frozenNow() {
  return shopPucks().some((k) => k.frozen);
}
function freeSpot(x, y) {
  // keep fixed pucks well apart so they never touch your team puck by themselves
  const lim = P.size * 2 + 42;
  for (let n = 0; n < 4; n++) {
    if (board.pucks.every((k) => Math.hypot(k.x - x, puckY(k) - y) > lim)) return { x, y };
    x += 64;
    if (x > W - 50) x = 60 + n * 22;
  }
  return { x, y };
}
function place(col, x, y, i) {
  const p = freeSpot(x, y);
  return fixedShopPuck(col, p.x, p.y, i);
}
function clearShop(keepFrozen) {
  for (const k of shopPucks().slice()) {
    if (keepFrozen && k.frozen) continue;
    board.pops.push({ x: k.x, y: k.y, r: k.r, t: 0, col: k.col });
    board.pucks.splice(board.pucks.indexOf(k), 1);
  }
}
function fill(list, keepFrozen) {
  clearShop(keepFrozen);
  list.forEach((q, i) => place(q.col, q.x, q.y, i));
}
function ensureShop(col, x, y) {
  const k = shopPucks().find((s) => s.col === col && !s.frozen);
  return k || place(col, x, y, 2);
}
function makeOwned(col, x, y, size) {
  const u = size || 1;
  const k = {
    x, y, vx: 0, vy: 0, scale: Math.sqrt(u), r: P.size * Math.sqrt(u), col,
    hit: 0, owned: true, bought: -1, size0: u,
  };
  board.pucks.push(k);
  return k;
}

// --- the fixed practice shop sets
const START_SHOP = [{ col: GOLD, x: 140, y: 400 },
  { col: TEAL, x: 300, y: 360 }, { col: PINK, x: 330, y: 560 }];
const ROLL_A = [{ col: GOLD, x: 150, y: 390 },
  { col: TEAL, x: 300, y: 360 }, { col: PINK, x: 330, y: 560 }];
const ROLL_B = [{ col: GOLD, x: 150, y: 370 },
  { col: TEAL, x: 300, y: 560 }, { col: PINK, x: 230, y: 360 }];
const TIER_SHOP = [{ col: MAG, x: 140, y: 400 },
  { col: SKY, x: 290, y: 370 }, { col: SPLIT, x: 220, y: 560 }];

// the Roll button in practice always brings the same pucks (the real shop is random)
function onRoll(n) {
  pr.rolls++;
  const set = pr.line === 6 ? ROLL_B : ROLL_A;
  set.slice(0, Math.max(1, n)).forEach((q, i) => place(q.col, q.x, q.y, i));
}

// --- per-step setup
function ownPuck() {
  return board.pucks.find((k) => k.owned && !k.enemy && !k.striker);
}
function mergeSetup() {
  let own = ownPuck();
  if (!own) own = makeOwned(GOLD, 210, 430);
  // put the twin one puck-width beyond your puck, away from home: a shot pushes them together
  const h = home();
  let dx = own.x - h.x,
    dy = own.y - h.y;
  const d = Math.hypot(dx, dy) || 1,
    gap = 2 * P.size + 2;
  const x = Math.max(60, Math.min(W - 60, own.x + (dx / d) * gap));
  let y = own.y + (dy / d) * gap;
  if (y < 330) y = Math.min(620, own.y + gap);
  if (y > 620) y = Math.max(330, own.y - gap);
  pr.partner = fixedShopPuck(own.col, x, y, 1);
}
function deleteSetup() {
  // exactly one puck of a colour the team does not have: clearly the one to remove
  const tc = teamCols();
  for (const k of shopPucks().slice()) {
    if (tc[k.col]) continue;
    board.pops.push({ x: k.x, y: k.y, r: k.r, t: 0, col: k.col });
    board.pucks.splice(board.pucks.indexOf(k), 1);
  }
  if (!oddShop()) {
    const col = [GOLD, TEAL, PINK].find((c) => !tc[c]) || PINK;
    place(col, 330, 560, 1);
  }
  pr.shop0 = shopPucks().length;
}
function freezeSetup() {
  ensureShop(GOLD, 150, 390);
}
function teamSetup() {
  if (teamCount() === 0) makeOwned(GOLD, 210, 520, 2);
}
function tierShop() {
  fill(TIER_SHOP, true);
}

// two weak foes, so the practice team always wins: one hit each, plain colours
function easierFoes() {
  if (pr.foesSet) return;
  pr.foesSet = true;
  board.pucks = board.pucks.filter((k) => !k.enemy);
  [TEAL, PINK].forEach((col, i) => {
    board.pucks.push({
      x: W * (0.3 + i * 0.4), y: 40 + P.size, vx: 0, vy: 0, scale: 1, r: P.size, col,
      hit: 0, enemy: true, hp: 1, size0: 1, vis: 1, pin: true,
    });
  });
  if (fight.rec) {
    fight.rec.foes = 2;
    fight.rec.foeHp = 2;
  }
}

// --- the coach lines in order; g is the Skip step number (a to i is 1 to 9)
const LINES = [
  {
    g: 1,
    text: () => "Sling your white puck: drag back and let go. " + P.shotCost + "g a shot.",
    ring: () => ({ kind: "striker" }),
    done: () => run.shots > pr.shots0,
  },
  {
    g: 2,
    text: () => "Hit the gold puck to buy it (" + P.price + "g).",
    enter: () => ensureShop(GOLD, 150, 390),
    ring: () => ({ kind: "puck", k: goldShop() || shopPucks()[0] }),
    done: () => teamCount() > pr.team0,
  },
  {
    g: 3,
    text: () => "Buy the same colour again: they merge into a bigger puck.",
    enter: () => {
      pr.partner = null;
    },
    ring: () => ({ kind: "puck", k: pr.partner }),
    done: () => run.merges > pr.merges0,
  },
  {
    g: 4,
    text: () => "Roll " + P.rerollCost + "g: fresh pucks, with a gold one for you.",
    ring: () => ({ kind: "btn", id: "reroll" }),
    done: () => pr.rolls > pr.rolls0,
  },
  {
    g: 5,
    text: () => "Del " + P.deleteCost + "g: tap Del, then the odd-coloured puck.",
    enter: deleteSetup,
    ring: () => (ui.deleteMode ? { kind: "puck", k: oddShop() } : { kind: "btn", id: "delete" }),
    done: () => pr.delDone,
  },
  {
    g: 6,
    text: () => "Freeze: tap Freeze, then a gold puck to keep.",
    enter: freezeSetup,
    ring: () => (ui.freezeMode ? { kind: "puck", k: goldShop() } : { kind: "btn", id: "freeze" }),
    done: () => frozenNow(),
  },
  {
    g: 6,
    text: () => "Held pucks stay when you roll. Press Roll.",
    ring: () => ({ kind: "btn", id: "reroll" }),
    done: () => pr.rolls > pr.rolls0,
  },
  {
    g: 7,
    text: () => "Tier " + climbCost() + "g: opens tier 2, stronger pucks.",
    ring: () => ({ kind: "btn", id: "climb" }),
    done: () => tiersOpen() > pr.tier0,
    after: tierShop,
  },
  {
    g: 8,
    text: () => "Press Fight to start the battle.",
    enter: teamSetup,
    ring: () => ({ kind: "btn", id: "fight" }),
    done: () => run.phase !== "shop",
  },
  {
    g: 8,
    text: () => "Tap where your team should go.",
    ring: () => ({ kind: "home" }),
    done: () => run.phase === "fight" || run.phase === "result",
  },
  { g: 8, text: () => "Watch them win.", ring: () => null, done: () => run.phase === "result" },
  {
    g: 9,
    text: () => "Practice done. Your real run starts now.",
    enter: () => {
      pr.closeT = 4.5;
    },
    ring: () => null,
    done: () => false,
  },
];

// --- start the practice round (a fixed hero, gold and shop; nothing carries into the real run)
export function beginPractice() {
  restart();
  run.up = { hero_brawler: true };
  run.gold = START_GOLD;
  run.shopLevel = 0;
  run.round = 1;
  run.phase = "shop";
  clearShop(false);
  fill(START_SHOP, false);
  pr.on = true;
  pr.shown = true;
  pr.rolls = 0;
  pr.closeT = 0;
  pr.foesSet = false;
  pr.partner = null;
  setShopHook(onRoll);
  practiceRemember();
  go(0);
  play("popIn", 0.8);
}

function go(i) {
  pr.line = i;
  const L = LINES[i];
  pr.shots0 = run.shots;
  pr.team0 = teamCount();
  pr.merges0 = run.merges;
  pr.shop0 = shopPucks().length;
  pr.rolls0 = pr.rolls;
  pr.tier0 = tiersOpen();
  pr.delArmed = pr.delDone = false;
  if (L.enter) L.enter();
}

function endPractice() {
  pr.on = false;
  pr.foesSet = false;
  setShopHook(null);
  startRun();
}

export function skipPractice() {
  if (!pr.on) return;
  const L = LINES[pr.line];
  play("popOut", 0.7);
  endPractice();
}

export function initPractice() {
  try {
    pr.seen = practiceSeen();
  } catch (e) {}
}
export function practiceAuto() {
  return !pr.seen && !pr.shown;
}
export function practiceOn() {
  return pr.on;
}
export function practiceStep() {
  return LINES[pr.line] ? LINES[pr.line].g : 1;
}
export function practiceLine() {
  return pr.line;
}
export function practiceLineText() {
  const L = LINES[pr.line];
  return L ? L.text() : "";
}
export function practiceRing() {
  const L = LINES[pr.line];
  return L ? L.ring() : null;
}
export function practicePartner() {
  return pr.partner;
}

// --- each frame: move on only when the player did the step's action
export function practiceTick(dt) {
  if (!pr.on) return;
  if (run.phase === "title") return;
  if (run.phase === "aim") easierFoes();
  if (run.phase === "aim" && pr.line < 9) {
    go(9);
    return;
  }
  if (run.phase === "fight" && pr.line < 10) {
    go(10);
    return;
  }
  if (run.phase === "result" && pr.line < 11) {
    go(11);
    return;
  }
  if (pr.line >= 11) {
    // hold the result screen while the closing line is up, so the practice round cannot roll
    // into a round 2 behind the coach
    if (run.phase === "result") fight.resultT = 0;
    pr.closeT -= dt;
    if (pr.closeT <= 0) endPractice();
    return;
  }
  if (pr.line === 4) {
    // only a real Del press and a puck removed count (a merge must not pass this step)
    if (ui.deleteMode && !pr.delArmed) {
      pr.delArmed = true;
      pr.shop0 = shopPucks().length;
    }
    if (pr.delArmed && shopPucks().length < pr.shop0) pr.delDone = true;
  } // Del step
  if (pr.line === 2 && (!pr.partner || board.pucks.indexOf(pr.partner) < 0)) {
    // wait until your puck has stopped and the white puck is away, so the twin never merges
    // on its own
    const own = ownPuck(),
      s = board.striker,
      far = !s || s.back || Math.hypot(s.x - own.x, s.y - own.y) > 150;
    if (own && Math.hypot(own.vx, own.vy) < 4 && far) mergeSetup();
  }
  const L = LINES[pr.line];
  if (L && L.done()) {
    if (L.after) L.after();
    go(pr.line + 1);
  }
}
