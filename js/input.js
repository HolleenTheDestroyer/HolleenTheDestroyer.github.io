// input.js: Mouse and touch: the sling, tapping shop buttons, upgrade cards, bench drag, cancel
// with right click.
import { audioOn, play } from "./audio.js";
import { phaseBanner } from "./banners.js";
import { fire } from "./battle.js";
import { beginPractice, practiceAuto } from "./practice.js";
import { practiceRect, practiceTap } from "./practice_ui.js";
import { nc } from "./data.js";
import { fl } from "./fx.js";
import { startRun } from "./newrun.js";
import { P } from "./save.js";
import { showNums } from "./settings.js";
import { applyPerk, climb, reroll, shopPucks } from "./shop.js";
import { board } from "./state/board.js";
import { fight } from "./state/fight.js";
import { juice } from "./state/juice.js";
import { run } from "./state/run.js";
import { ui } from "./state/ui.js";
import { view } from "./state/view.js";
import { endBenchDrag, teamCount } from "./team.js";
import { howToRect, openTutorial, tutKey, tutOn, tutTap } from "./tutorial.js";
import { H, W, cv } from "./view.js";

let grabPid = null;
let pt = { x: 0, y: 0 };
let anchor = null;
function pos(e) {
  const r = cv.getBoundingClientRect();
  return {
    x: (e.clientX - r.left - view.VX) / view.VS,
    y: (e.clientY - r.top - view.VY) / view.VS,
  };
}
function cancelShot() {
  if (ui.benchDrag) {
    ui.benchDrag = null;
    return;
  }
  if (!ui.grab) return;
  const g = ui.grab;
  ui.grab = null;
  anchor = null;
  cv.style.cursor = "grab";
  play("no", 0.5);
  fl(g.x, g.y - g.r - 14, "cancelled", "#8fd9c8");
}
export function maxPull() {
  return P.maxPull;
}
export function shotVel(v) {
  const L = v.L || 1,
    boost = run.up.reach && run.phase === "shop";
  const k = P.power * (boost ? 1.3 : 1),
    floor = boost ? 160 : 0;
  return { vx: v.dx * k + (v.dx / L) * floor, vy: v.dy * k + (v.dy / L) * floor };
}
export function pullVec() {
  const o = anchor || ui.grab;
  // a shorter drag reaches full power: drag distance is scaled so dragFull px = maxPull
  const k = maxPull() / Math.max(1, P.dragFull);
  let dx = (o.x - pt.x) * k,
    dy = (o.y - pt.y) * k;
  const L = Math.hypot(dx, dy),
    M = maxPull();
  if (L > M) {
    dx *= M / L;
    dy *= M / L;
  }
  return { dx, dy, L: Math.min(L, M) };
}

export function initInput() {
  cv.addEventListener("pointerdown", (e) => {
    ui.hoverPt = pos(e);
    audioOn();
    if (practiceTap(pos(e))) return;
    if (tutOn()) {
      tutTap(pos(e));
      return;
    }
    if (e.button === 2) {
      cancelShot();
      return;
    }
    if (ui.grab && e.pointerType === "touch" && grabPid !== null && e.pointerId !== grabPid) {
      cancelShot();
      return;
    }
    if (e.pointerType === "touch") grabPid = e.pointerId;
    const p = pos(e);
    if (run.phase === "upgrade") {
      for (const c of run.cards) {
        if (p.x > c.x && p.x < c.x + c.w && p.y > c.y && p.y < c.y + c.h) {
          run.up[c.u[0]] = true;
          applyPerk(c.u[0]);
          if (c.u[0] === "big") board.striker.r = P.strikerSize * 1.35;
          run.phase = "shop";
          juice.banner = "";
          fl(W / 2, H * 0.3, c.u[1] + "!", "#2bffcf");
          phaseBanner("SHOP PHASE", run.shopSub, "#2bffcf");
          play("merge", 1);
        }
      }
      return;
    }

    if (run.phase === "result" && fight.resultT > 0.5) {
      fight.resultT = 99;
      return;
    } // tap to skip the result screen
    if (run.phase === "title") {
      const hb = howToRect();
      if (p.x >= hb.x && p.x <= hb.x + hb.w && p.y >= hb.y && p.y <= hb.y + hb.h) {
        openTutorial();
        return;
      }
      const pb = practiceRect();
      if (p.x >= pb.x && p.x <= pb.x + pb.w && p.y >= pb.y && p.y <= pb.y + pb.h) {
        beginPractice();
        return;
      }
      if (practiceAuto()) beginPractice();
      else startRun();
      return;
    }
    if (run.phase === "aim" || run.phase === "fight") {
      for (const b of ui.spdBtns) {
        if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
          if (b.v === "skip") {
            fight.skipping = true;
            play("swoosh", 0.5);
            return;
          }
          P.battleSpeed = b.v;
          document.getElementById("s_battleSpeed").value = b.v;
          showNums();
          play("grab", 0.5);
          return;
        }
      }
    } // speed buttons
    if (run.phase === "aim") {
      ui.aimPt = p;
      fire({ dx: 0, dy: -1, L: 1, auto: true });
      return;
    } // battle aim: a click or tap releases the team toward that spot
    if (run.phase === "fight") {
      ui.aimPt = p;
      return;
    } // battle: no sling, the team releases itself toward your cursor or finger
    if (run.phase !== "shop") return;
    for (const b of ui.shopBtns) {
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        if (b.id === "fight") {
          if (teamCount() < 1) {
            play("no");
            fl(b.x + b.w / 2, b.y - 8, "buy a puck first", "#ff8a8a");
          } else {
            run.forceBattle = true;
            play("grab", 0.6);
          }
        } else if (b.id === "reroll") reroll();
        else if (b.id === "climb") climb();
        else if (b.id === "delete") {
          ui.deleteMode = !ui.deleteMode;
          ui.freezeMode = false;
          play("grab", 0.5);
        } else {
          ui.freezeMode = !ui.freezeMode;
          ui.deleteMode = false;
          play("grab", 0.5);
        }
        return;
      }
    }
    if (ui.deleteMode) {
      const mine = board.pucks.find(
        (k) => k.owned && !k.enemy && !k.striker && Math.hypot(k.x - p.x, k.y - p.y) <= k.r + 8,
      );
      if (mine) {
        ui.deleteMode = false;
        board.pucks.splice(board.pucks.indexOf(mine), 1);
        run.gold += 1;
        board.pops.push({ x: mine.x, y: mine.y, r: mine.r, t: 0, col: nc(mine.col) });
        for (let i = 0; i < 10; i++) {
          const an = Math.random() * 6.283,
            sp = 120 + Math.random() * 220;
          board.sparks.push({
            x: mine.x,
            y: mine.y,
            vx: Math.cos(an) * sp,
            vy: Math.sin(an) * sp,
            t: 0,
            col: nc(mine.col),
          });
        }
        fl(mine.x, mine.y - mine.r - 8, "+1  sold", "#f0c860");
        play("zap", 0.8);
        return;
      }
    }
    if (ui.deleteMode) {
      const t = shopPucks().find((k) => !k.ent && Math.hypot(k.x - p.x, k.y - p.y) <= k.r + 8);
      ui.deleteMode = false;
      if (t) {
        if (run.gold < P.deleteCost) {
          play("no", 0.7);
          fl(t.x, t.y - t.r - 8, "need " + P.deleteCost + "g", "#ff8a8a");
        } else {
          run.gold -= P.deleteCost;
          board.pops.push({ x: t.x, y: t.y, r: t.r, t: 0, col: nc(t.col) });
          for (let i = 0; i < 12; i++) {
            const an = Math.random() * 6.283,
              sp = 120 + Math.random() * 240;
            board.sparks.push({
              x: t.x,
              y: t.y,
              vx: Math.cos(an) * sp,
              vy: Math.sin(an) * sp,
              t: 0,
              col: nc(t.col),
            });
          }
          board.pucks.splice(board.pucks.indexOf(t), 1);
          fl(t.x, t.y - t.r - 8, "-" + P.deleteCost + "  deleted", "#f0c860");
          play("zap", 1);
        }
      }
      return;
    } // delete: pay gold to remove a shop puck, clearing the way for better ones
    if (ui.freezeMode) {
      const t = shopPucks().find((k) => Math.hypot(k.x - p.x, k.y - p.y) <= k.r + 8);
      ui.freezeMode = false;
      if (t) {
        for (const o of shopPucks()) if (o !== t) o.frozen = false;
        t.frozen = !t.frozen;
        play(t.frozen ? "popIn" : "popOut", 0.6);
        fl(t.x, t.y - t.r - 8, t.frozen ? "held" : "released", "#9fe8ff");
      }
      return;
    } // freeze: tap Freeze, then a shop puck; it stays for next round (one at a time)
    {
      const h = ui.benchHits.find((h) => Math.hypot(p.x - h.x, p.y - h.y) <= h.r + 8);
      if (h) {
        ui.benchDrag = { k: h.k, x: p.x, y: p.y, sx: p.x, sy: p.y, moved: false, hx: h.x, hy: h.y };
        try {
          cv.setPointerCapture(e.pointerId);
        } catch (er) {}
        return;
      }
    }
    if (Math.hypot(board.striker.vx, board.striker.vy) > 4 || board.striker.back) return;
    play("grab", 0.8);
    ui.grab = board.striker;
    anchor = p;
    pt = p;
    cv.setPointerCapture(e.pointerId);
    cv.style.cursor = "grabbing";
  });
  cv.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    cancelShot();
  });
  cv.addEventListener("pointerleave", () => {
    ui.hoverPt = { x: -999, y: -999 };
  });
  cv.addEventListener("pointermove", (e) => {
    if (ui.grab && grabPid !== null && e.pointerType === "touch" && e.pointerId !== grabPid) return;
    const p = pos(e);
    ui.aimPt = p;
    ui.hoverPt = p;
    if (ui.benchDrag) {
      ui.benchDrag.x = p.x;
      ui.benchDrag.y = p.y;
      if (Math.hypot(p.x - ui.benchDrag.sx, p.y - ui.benchDrag.sy) > 10) ui.benchDrag.moved = true;
      return;
    }
    if (ui.grab && e.buttons & 2) {
      cancelShot();
      return;
    }
    if (ui.grab) pt = p;
  });
  cv.addEventListener("pointerup", (e) => {
    if (e.pointerType === "touch") ui.hoverPt = { x: -999, y: -999 };
    if (ui.benchDrag) {
      endBenchDrag();
      return;
    }
    if (!ui.grab) return;
    releaseShot();
  });
}

// release the sling (mouse, touch or keyboard): fire in battle aim, or take a shop shot
function releaseShot() {
  const v = pullVec();
  ui.grab = null;
  anchor = null;
  cv.style.cursor = "grab";
  if (v.L <= 6) return;
  if (run.phase === "aim") {
    fire(v);
    return;
  }
  const shotNow = run.up.thrifty && !run.freeUsed ? 0 : P.shotCost;
  if (run.gold < shotNow) {
    play("no");
    fl(board.striker.x, board.striker.y - board.striker.r, "need " + shotNow + "g", "#ff8a8a");
    run.forceBattle = true;
    return;
  } // can't afford a shot: the battle starts
  if (run.up.thrifty && !run.freeUsed) {
    run.freeUsed = true;
    fl(board.striker.x, board.striker.y - board.striker.r - 10, "free shot", "#8fe06a");
  }
  run.gold -= shotNow;
  if (shotNow)
    fl(board.striker.x, board.striker.y - board.striker.r - 10, "-" + shotNow, "#f0c860");
  {
    const sv = shotVel(v);
    board.striker.vx = sv.vx;
    board.striker.vy = sv.vy;
  }
  run.shots++;
  run.turn++;
  play("fling", 0.3 + (0.7 * v.L) / P.maxPull);
}

// --- keyboard shots: hold Space to charge (the aim line grows), Left/Right to aim, let go to
// shoot; Escape cancels. In the battle aim screen Space releases the team.
const keys = { left: false, right: false, charging: false, ang: -Math.PI / 2, pow: 0 };

function keyAim() {
  const o = board.striker,
    M = maxPull(),
    k = M / Math.max(1, P.dragFull),
    len = Math.max(8, keys.pow * M) / k;
  anchor = { x: o.x, y: o.y };
  pt = { x: o.x - Math.cos(keys.ang) * len, y: o.y - Math.sin(keys.ang) * len };
}

export function keyTick(dt) {
  if (!keys.charging) return;
  if (run.phase !== "shop" || ui.grab !== board.striker) {
    keys.charging = false;
    return;
  }
  keys.pow = Math.min(1, keys.pow + dt / 0.9);
  keys.ang += ((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) * 2.2 * dt;
  keyAim();
}

export function initKeys() {
  const typing = (e) => /input|textarea/i.test((e.target && e.target.tagName) || "");
  addEventListener("keydown", (e) => {
    if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (tutKey(e)) return;
    if (e.key === "ArrowLeft") keys.left = true;
    else if (e.key === "ArrowRight") keys.right = true;
    else if (e.key === "Escape" && keys.charging) {
      keys.charging = false;
      cancelShot();
    } else if (e.key === " " || e.code === "Space") {
      e.preventDefault();
      if (e.repeat) return;
      audioOn();
      if (run.phase === "aim") {
        fire({ dx: 0, dy: -1, L: 1, auto: true });
        return;
      }
      if (run.phase !== "shop" || ui.grab || ui.benchDrag) return;
      if (Math.hypot(board.striker.vx, board.striker.vy) > 4 || board.striker.back) return;
      play("grab", 0.8);
      ui.grab = board.striker;
      keys.charging = true;
      keys.pow = 0;
      keyAim();
    }
  });
  addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft") keys.left = false;
    else if (e.key === "ArrowRight") keys.right = false;
    else if ((e.key === " " || e.code === "Space") && keys.charging) {
      keys.charging = false;
      if (ui.grab === board.striker) releaseShot();
    }
  });
}
