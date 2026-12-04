// shop.js: The shop: tiers and odds, Tier up (climb), rolling, spawning shop pucks, prices and team
// cap.
import { noise, play, tone } from "./audio.js";
import { phaseBanner } from "./banners.js";
import { COLS, KIND, ODDS, TIERS, TIER_W, UPS } from "./data.js";
import { fl } from "./fx.js";
import { P } from "./save.js";
import { board } from "./state/board.js";
import { juice } from "./state/juice.js";
import { run } from "./state/run.js";
import { sound } from "./state/sound.js";
import { H, LINE_H, W } from "./view.js";

function autoLevel(r) {
  return r >= 11 ? 6 : r >= 9 ? 5 : r >= 7 ? 4 : r >= 5 ? 3 : r >= 3 ? 2 : 1;
} // a new tier about every 2 rounds   // the schedule: tier 2 opens in round 3, tier 3 in round 5
export function tiersOpen(r) {
  return Math.max(autoLevel(r === undefined ? run.round : r), run.shopLevel);
}
const LVL_BASE = [0, 0, 6, 8, 10, 12, 14];
export function climbCost() {
  return Math.max(2, LVL_BASE[tiersOpen() + 1] - (run.round - 1));
} // base price minus 1 per round, never under 2 (my numbers)
function tierBanner(level) {
  juice.tb = { t: 0, level };
  if (sound.ac) {
    [523, 659, 784, 1047].forEach((f, i) => tone("triangle", f, f, 0.35, 0.16, i * 0.07));
    noise(0.5, 0.12, 900, 6000, 0.1);
  }
  for (let i = 0; i < 26; i++) {
    const an = Math.random() * 6.283,
      sp = 160 + Math.random() * 320;
    board.sparks.push({
      x: W / 2,
      y: H * 0.38,
      vx: Math.cos(an) * sp,
      vy: Math.sin(an) * sp,
      t: 0,
      col: i % 2 ? "#ffd24a" : "#fff",
    });
  }
} // its own banner for climbing a tier: rays, a pop-in plate, four pips and a rising chime
export function climb() {
  if (run.phase !== "shop") return;
  if (tiersOpen() >= 6) {
    play("no", 0.7);
    return;
  }
  const c = climbCost();
  if (run.gold < c) {
    play("no", 0.7);
    fl(210, 150, "need " + c + "g", "#ff8a8a");
    return;
  }
  run.gold -= c;
  run.shopLevel = tiersOpen() + 1;
  fl(300, 70, "-" + c, "#f0c860");
  tierBanner(run.shopLevel);
  play("merge", 1);
} // tier 2 opens in round 3, tier 3 in round 5 (my call: about every 2 rounds)
export function tierOf(k) {
  const c = COLS.indexOf(k.col);
  for (let t = 0; t < TIERS.length; t++) if (TIERS[t].indexOf(c) >= 0) return t + 1;
  return 1;
}
export function randCol() {
  const o = ODDS[tiersOpen() - 1];
  let t = Math.random() * 100,
    ti = 0;
  for (let i = 0; i < o.length; i++) {
    t -= o[i];
    if (t <= 0) {
      ti = i;
      break;
    }
    ti = i;
  }
  const cs = TIERS[ti],
    w = TIER_W[ti];
  let x = w.reduce((a, b) => a + b, 0) * Math.random();
  for (let i = 0; i < cs.length; i++) {
    x -= w[i];
    if (x <= 0) return COLS[cs[i]];
  }
  return COLS[cs[0]];
}
export function capNow() {
  return P.teamCap + (run.up.hero_collector ? 2 : 0);
}
export function applyPerk(id) {
  if (id === "hero_banker") run.gold += 3;
  else if (id === "hero_sharp") {
    run.up.thrifty = true;
    run.up.sight = true;
  } else if (id === "hero_scout") run.shopLevel = Math.max(run.shopLevel, 2);
}
export function shopIntro(sub) {
  if ((run.round - 1) % 3 === 0 && UPS.some((u) => !run.up[u[0]])) {
    run.shopSub = sub;
    juice.pb = null;
  } else phaseBanner("SHOP PHASE", sub, "#2bffcf");
} // with an upgrade pick coming, the SHOP PHASE banner waits until the pick is made
export function cost(k) {
  return Math.round(P.price * k.scale * k.scale);
}
function spawnOne(col, idx) {
  const top = 60 + 150,
    bot = H - LINE_H - 60;
  let x,
    y,
    tries = 0;
  do {
    x = 60 + Math.random() * (W - 120);
    y = top + Math.random() * (bot - top);
    tries++;
  } while (
    tries < 200 &&
    board.pucks.some((p) => Math.hypot(p.x - x, (p.ent ? p.ent.ty : p.y) - y) < P.size * 2.6)
  );
  const cc = col || randCol(),
    sc = KIND[COLS.indexOf(cc)] === "titan" ? Math.SQRT2 : 1; // Titan is a size-2 puck in the shop
  board.pucks.push({
    x,
    y: -70,
    vx: 0,
    vy: 0,
    scale: sc,
    r: P.size * sc,
    col: cc,
    hit: 0,
    owned: false,
    bought: -1,
    pin: true,
    vis: 0,
    ent: { t: -(0.3 + (idx || 0) * 0.13), dur: 0.4, ty: y, i: idx || 0 },
  });
}
export function spawnShop(held) {
  held = held || [];
  for (let i = 0; i < P.count; i++) spawnOne(held.shift(), i);
}
export function reroll() {
  if (run.phase !== "shop") return;
  if (run.gold < P.rerollCost) {
    play("no", 0.7);
    fl(210, 150, "need " + P.rerollCost + "g", "#ff8a8a");
    return;
  }
  const old = shopPucks().filter((k) => !k.frozen);
  run.gold -= P.rerollCost;
  if (P.rerollCost) fl(300, 70, "-" + P.rerollCost, "#f0c860");
  for (const k of old) {
    board.pops.push({ x: k.x, y: k.y, r: k.r, t: 0, col: k.col });
    board.pucks.splice(board.pucks.indexOf(k), 1);
  }
  if (shopHook) shopHook(old.length);
  else for (let i = 0; i < old.length; i++) spawnOne(undefined, i);
  play("swoosh", 0.6);
} // reroll: refresh every shop puck that is not frozen

// --- the scripted practice round puts fixed pucks in the shop; every other game is random
let shopHook = null;
export function setShopHook(fn) {
  shopHook = fn;
}
export function fixedShopPuck(col, x, y, idx) {
  const sc = KIND[COLS.indexOf(col)] === "titan" ? Math.SQRT2 : 1;
  const k = {
    x,
    y: -70,
    vx: 0,
    vy: 0,
    scale: sc,
    r: P.size * sc,
    col,
    hit: 0,
    owned: false,
    bought: -1,
    pin: true,
    vis: 0,
    ent: { t: -(0.3 + (idx || 0) * 0.13), dur: 0.4, ty: y, i: idx || 0 },
  };
  board.pucks.push(k);
  return k;
}

// --- battle: starts when your gold can't buy anything left in the shop
export function shopPucks() {
  return board.pucks.filter((k) => !k.striker && !k.owned && !k.enemy);
}
