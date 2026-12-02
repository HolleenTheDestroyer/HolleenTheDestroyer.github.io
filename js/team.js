// team.js: Your team: merging same colours on the board and on the bench, team size and selling.
import { play } from "./audio.js";
import { MAXSIZE, nc } from "./data.js";
import { fl } from "./fx.js";
import { P } from "./save.js";
import { board } from "./state/board.js";
import { run } from "./state/run.js";
import { ui } from "./state/ui.js";
import { W } from "./view.js";

export function units(k) {
  return Math.max(1, Math.round(k.scale * k.scale));
}
export function mergeTeam(a, b) {
  matchGold(W - 60, 170);
  a.scale = Math.sqrt(a.scale * a.scale + b.scale * b.scale);
  a.r = P.size * a.scale;
  a.size0 = units(a);
  a.hit = 1;
  board.bench.splice(board.bench.indexOf(b), 1);
  run.merges++;
  play("merge", 1);
  fl(210, 200, "merged!", "#2bffcf");
  board.pops.push({ x: W - 40, y: 184, r: 20, t: 0, col: nc(a.col) });
}
export function endBenchDrag() {
  const d = ui.benchDrag;
  ui.benchDrag = null;
  if (!d || board.bench.indexOf(d.k) < 0) return;
  if (!d.moved) {
    board.bench.splice(board.bench.indexOf(d.k), 1);
    run.gold += 1;
    fl(d.hx - 30, d.hy + 30, "+1", "#f0c860");
    board.pops.push({ x: d.hx, y: d.hy, r: 18, t: 0, col: nc(d.k.col) });
    play("buy", 0.7);
    return;
  } // a tap sells for 1 gold
  const t = ui.benchHits.find((h) => h.k !== d.k && Math.hypot(d.x - h.x, d.y - h.y) <= h.r + 12);
  if (!t) return;
  if (t.k.col !== d.k.col) {
    play("no", 0.6);
    fl(d.x, d.y - 24, "different colours", "#ff8a8a");
  } else if (units(t.k) + units(d.k) > MAXSIZE) {
    play("no", 0.6);
    fl(d.x, d.y - 24, "max size " + MAXSIZE, "#ff8a8a");
  } else mergeTeam(t.k, d.k);
}
export function teamCount() {
  return board.pucks.filter((k) => k.owned && !k.enemy && !k.striker).length + board.bench.length;
}
export function teamMatch(u) {
  const ok = (k) => k !== u && k.col === u.col && units(k) + units(u) <= MAXSIZE;
  return (
    board.pucks.find((k) => k.owned && !k.enemy && !k.striker && ok(k)) || board.bench.find(ok)
  );
}
export function joinTeam(m, u) {
  matchGold(u.x, u.y);
  m.scale = Math.sqrt(m.scale * m.scale + u.scale * u.scale);
  m.r = P.size * m.scale;
  m.size0 = units(m);
  m.hit = 1;
  board.pops.push({ x: u.x, y: u.y, r: u.r, t: 0, col: nc(u.col) });
  board.pucks.splice(board.pucks.indexOf(u), 1);
  run.merges++;
} // team full: buying the same colour grows that puck instead of adding a new one

// --- same colours merge when they touch; your white puck never merges
function matchGold(x, y) {
  if (run.up.matchmaker && run.phase === "shop") {
    run.gold += 1;
    fl(x, y - 26, "+1 match", "#ffd24a");
  }
} // Matchmaker upgrade: a merge in the shop pays 1 gold
export function merge(a, b) {
  matchGold(a.x, a.y);
  const ma = a.r * a.r,
    mb = b.r * b.r,
    m = ma + mb;
  const own = a.owned || b.owned;
  a.owned = own;
  a.bought = Math.max(a.bought, b.bought);
  a.x = (a.x * ma + b.x * mb) / m;
  a.y = (a.y * ma + b.y * mb) / m;
  a.vx = (a.vx * ma + b.vx * mb) / m;
  a.vy = (a.vy * ma + b.vy * mb) / m;
  a.scale = Math.sqrt(a.scale * a.scale + b.scale * b.scale);
  a.r = P.size * a.scale;
  a.hit = 1;
  run.merges++;
  board.pucks.splice(board.pucks.indexOf(b), 1);
  board.pops.push({ x: a.x, y: a.y, r: a.r, t: 0, col: a.col });
  play("merge", 1, 1.25 / Math.sqrt(a.scale));
}
