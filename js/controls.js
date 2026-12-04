// controls.js: Draws the aim line, shop buttons, battle speed buttons, the bench and the hover
// tooltip.
import { KIND_INFO, MAXSIZE, TIER_COL, nc } from "./data.js";
import { P } from "./save.js";
import { capNow, climbCost, cost, tierOf, tiersOpen } from "./shop.js";
import { board } from "./state/board.js";
import { fight } from "./state/fight.js";
import { run } from "./state/run.js";
import { ui } from "./state/ui.js";
import { teamCount, units } from "./team.js";
import { hpPer, kindOf } from "./units.js";
import { H, LINE_H, W, cx, home } from "./view.js";

export function drawControls() {
  if (run.phase === "aim" || (run.phase === "fight" && fight.autoRel)) {
    const h = home();
    let dx = ui.aimPt.x - h.x,
      dy = Math.min(ui.aimPt.y - h.y, -30);
    const d = Math.hypot(dx, dy) || 1,
      L = Math.min(d, 330);
    cx.save();
    cx.strokeStyle = "rgba(240,176,64,.55)";
    cx.lineWidth = 2;
    cx.setLineDash([6, 7]);
    cx.beginPath();
    cx.moveTo(h.x, h.y - 20);
    cx.lineTo(h.x + (dx / d) * L, h.y + (dy / d) * L);
    cx.stroke();
    cx.setLineDash([]);
    cx.beginPath();
    cx.arc(h.x + (dx / d) * L, h.y + (dy / d) * L, 5, 0, 7);
    cx.fillStyle = "rgba(240,176,64,.8)";
    cx.fill();
    cx.restore();
  } // aim line toward the cursor
  ui.shopBtns = [];
  if (run.phase === "shop") {
    const bw = 66,
      bh = 26,
      g = 5,
      n = 4;
    let bx = W - 10 - (bw * n + g * (n - 1));
    cx.font = "700 11px ui-monospace,Menlo,Consolas,monospace";
    cx.textAlign = "center";
    const row = [
      ["reroll", "Roll " + P.rerollCost + "g", false],
      ["freeze", ui.freezeMode ? "Tap one" : "Freeze", ui.freezeMode],
      ["delete", ui.deleteMode ? "Tap one" : "Del " + P.deleteCost + "g", ui.deleteMode],
      [
        "climb",
        tiersOpen() >= 6 ? "Tier max" : "Tier " + climbCost() + "g",
        tiersOpen() < 6 && run.gold >= climbCost(),
      ],
    ];
    for (const [id, lab, on] of row) {
      ui.shopBtns.push({ x: bx, y: 34, w: bw, h: bh, id });
      cx.fillStyle = on ? "#9fe8ff" : "rgba(255,255,255,.12)";
      cx.beginPath();
      cx.roundRect(bx, 34, bw, bh, 7);
      cx.fill();
      cx.fillStyle = on ? "#10222a" : "#d8d4ea";
      cx.fillText(lab, bx + bw / 2, 34 + 17);
      bx += bw + g;
    }
    // Fight: end the shop now (bottom right, near your puck); it lights up when the team is full
    const full = teamCount() >= capNow(),
      fw = 100,
      fh = 32,
      fx = W - 10 - fw,
      fy = H - 46;
    ui.shopBtns.push({ x: fx, y: fy, w: fw, h: fh, id: "fight" });
    cx.fillStyle = full ? "#f0c860" : "rgba(255,255,255,.12)";
    cx.beginPath();
    cx.roundRect(fx, fy, fw, fh, 8);
    cx.fill();
    cx.fillStyle = full ? "#1b1828" : "#d8d4ea";
    cx.font = "800 13px ui-monospace,Menlo,Consolas,monospace";
    cx.fillText(full ? "Team full ▶" : "Fight ▶", fx + fw / 2, fy + 21);
    cx.textAlign = "left";
  } // shop buttons: reroll, freeze, delete, tier up, fight
  ui.spdBtns = [];
  if (run.phase === "aim" || run.phase === "fight") {
    const vals = [
        [0.5, "0.5x"],
        [1, "1x"],
        [2, "2x"],
        ["skip", "Skip"],
      ],
      bw = 44,
      bh = 26,
      g = 6;
    let bx = W - 10 - (bw * 4 + g * 3);
    cx.font = "700 13px ui-monospace,Menlo,Consolas,monospace";
    cx.textAlign = "center";
    for (const [v, lab] of vals) {
      const on = v === "skip" ? fight.skipping : Math.abs(P.battleSpeed - v) < 0.13;
      ui.spdBtns.push({ x: bx, y: 34, w: bw, h: bh, v });
      cx.fillStyle = on ? "#f0b040" : "rgba(255,255,255,.12)";
      cx.beginPath();
      cx.roundRect(bx, 34, bw, bh, 7);
      cx.fill();
      cx.fillStyle = on ? "#1b1828" : "#d8d4ea";
      cx.fillText(lab, bx + bw / 2, 34 + 17);
      bx += bw + g;
    }
    cx.textAlign = "left";
  } // battle speed buttons (touch friendly; the slider is hidden on phones)
  ui.benchHits = [];
  if (board.bench.length && run.phase === "shop") {
    let x = W - 20;
    cx.save();
    cx.font = "600 11px ui-monospace,Menlo,Consolas,monospace";
    cx.textAlign = "right";
    cx.fillStyle = "#8fd9c8";
    cx.font = "600 10px ui-monospace,Menlo,Consolas,monospace";
    cx.fillText(
      "TEAM " +
        teamCount() +
        "/" +
        capNow() +
        " · tap: sell +1g · drag onto same colour: merge (max " +
        MAXSIZE +
        ")",
      W - 14,
      160,
    );
    for (const k of board.bench) {
      const r = Math.min(18, 9 + units(k) * 3),
        colr = nc(k.col);
      x -= r;
      ui.benchHits.push({ x, y: 184, r, k });
      cx.shadowColor = colr;
      cx.shadowBlur = 10;
      cx.beginPath();
      cx.arc(x, 184, r, 0, 7);
      cx.fillStyle = "#07060d";
      cx.fill();
      cx.globalAlpha = 0.25;
      cx.fillStyle = colr;
      cx.fill();
      cx.globalAlpha = 1;
      cx.lineWidth = 2.5;
      cx.strokeStyle = colr;
      cx.stroke();
      cx.shadowBlur = 0;
      cx.fillStyle = "#fff";
      cx.font = "700 12px ui-monospace,Menlo,Consolas,monospace";
      cx.textAlign = "center";
      cx.fillText(units(k), x, 188);
      x -= r + 6;
    }
    if (ui.benchDrag && ui.benchDrag.moved) {
      const d = ui.benchDrag;
      for (const h of ui.benchHits) {
        if (h.k !== d.k && h.k.col === d.k.col && units(h.k) + units(d.k) <= MAXSIZE) {
          cx.beginPath();
          cx.arc(h.x, h.y, h.r + 5, 0, 7);
          cx.lineWidth = 2.5;
          cx.strokeStyle = "#ffd24a";
          cx.shadowColor = "#ffd24a";
          cx.shadowBlur = 14;
          cx.stroke();
        }
      }
      const colr = nc(d.k.col);
      cx.shadowColor = colr;
      cx.shadowBlur = 16;
      cx.beginPath();
      cx.arc(d.x, d.y, 18, 0, 7);
      cx.fillStyle = "#07060d";
      cx.fill();
      cx.lineWidth = 3;
      cx.strokeStyle = colr;
      cx.stroke();
      cx.shadowBlur = 0;
      cx.fillStyle = "#fff";
      cx.font = "800 14px ui-monospace,Menlo,Consolas,monospace";
      cx.textAlign = "center";
      cx.fillText(units(d.k), d.x, d.y + 5);
    }
    cx.restore();
  }
}

export function drawTooltip() {
  if (run.phase === "shop" && !ui.grab && !ui.benchDrag && ui.hoverPt.x > -900) {
    let tk = board.pucks.find(
        (k) =>
          !k.striker &&
          !k.enemy &&
          !k.ent &&
          Math.hypot(k.x - ui.hoverPt.x, k.y - ui.hoverPt.y) <= k.r + 4,
      ),
      team = false,
      ax = 0,
      ay = 0,
      ar = 0;
    if (tk) {
      ax = tk.x;
      ay = tk.y;
      ar = tk.r;
      team = !!tk.owned;
    } else {
      const h = ui.benchHits.find(
        (h) => Math.hypot(ui.hoverPt.x - h.x, ui.hoverPt.y - h.y) <= h.r + 4,
      );
      if (h) {
        tk = h.k;
        team = true;
        ax = h.x;
        ay = h.y;
        ar = h.r;
      }
    }
    if (tk) {
      const kd = kindOf(tk) || "plain",
        info = KIND_INFO[kd] || [kd, ""],
        tr = tierOf(tk),
        col = TIER_COL[tr - 1],
        sz = units(tk),
        hp = Math.round((tk.size0 || sz) * hpPer(tk));
      const F = "ui-monospace,Menlo,Consolas,monospace",
        pw = 216;
      cx.save();
      cx.font = "500 12px " + F;
      const words = info[1].split(" ");
      let lines = [],
        cur = "";
      for (const w of words) {
        const t = cur ? cur + " " + w : w;
        if (cx.measureText(t).width > pw - 20 && cur) {
          lines.push(cur);
          cur = w;
        } else cur = t;
      }
      if (cur) lines.push(cur);
      const ph = 58 + lines.length * 16;
      let px = ax + ar + 12;
      if (px + pw > W - 6) px = ax - ar - 12 - pw;
      px = Math.max(6, Math.min(W - pw - 6, px));
      let py = Math.max(6, Math.min(H - LINE_H - ph, ay - ph / 2));
      cx.shadowColor = col;
      cx.shadowBlur = 14;
      cx.fillStyle = "rgba(7,6,13,.94)";
      cx.strokeStyle = col;
      cx.lineWidth = 2;
      cx.beginPath();
      cx.roundRect(px, py, pw, ph, 8);
      cx.fill();
      cx.stroke();
      cx.shadowBlur = 0;
      cx.textAlign = "left";
      cx.fillStyle = "#fff";
      cx.font = "800 14px " + F;
      cx.fillText(info[0].toUpperCase(), px + 10, py + 20);
      cx.fillStyle = col;
      cx.font = "700 11px " + F;
      cx.fillText("TIER " + tr, px + pw - 54, py + 20);
      cx.fillStyle = "#b9d6d0";
      cx.font = "600 12px " + F;
      cx.fillText(
        "Health " + hp + "   Size " + sz + (team ? "   (your team)" : "   Cost " + cost(tk) + "g"),
        px + 10,
        py + 39,
      );
      cx.fillStyle = "#d8e2ea";
      cx.font = "500 12px " + F;
      lines.forEach((l, i) => cx.fillText(l, px + 10, py + 58 + i * 16 - 4));
      cx.restore();
    }
  }
}
