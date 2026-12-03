// pucksdraw.js: Draws the pucks: glow, trails, health or price labels, icons, boss ring, shields.
import { TIER_COL, nc } from "./data.js";
import { icon } from "./icons.js";
import { cost, tierOf } from "./shop.js";
import { board } from "./state/board.js";
import { run } from "./state/run.js";
import { ui } from "./state/ui.js";
import { kindOf } from "./units.js";
import { cx } from "./view.js";

// enemies are all drawn red so your team stands out (a friend's note: hard to tell them apart);
// their kind still shows by the icon
const ENEMY_RED = "#ff2b2b";
function pcol(k) {
  return k.enemy ? ENEMY_RED : nc(k.col);
}

export function drawPucks(dt) {
  for (const q of board.pops) {
    q.t += dt;
    const f = q.t / 0.45;
    cx.beginPath();
    cx.arc(q.x, q.y, q.r * (1 + f * 1.2), 0, 7);
    cx.strokeStyle = q.col;
    cx.globalAlpha = Math.max(0, 1 - f);
    cx.lineWidth = 4;
    cx.stroke();
    cx.globalAlpha = 1;
  }
  board.pops = board.pops.filter((q) => q.t < 0.45);
  for (const k of board.pucks) {
    const vis = k.vis === undefined ? 1 : k.vis;
    if (vis <= 0.01) continue;
    {
      const R = Math.max(0.1, k.r * vis * (1 + k.hit * 0.12)),
        col = k.striker ? "#eaf4ff" : pcol(k),
        sp = Math.hypot(k.vx || 0, k.vy || 0);
      k.tr = k.tr || [];
      if (sp > 90 && !k.pin) {
        k.tr.push({ x: k.x, y: k.y });
        if (k.tr.length > 8) k.tr.shift();
      } else if (k.tr.length) k.tr.shift();
      cx.save();
      cx.globalCompositeOperation = "lighter";
      for (let i = 0; i < k.tr.length; i++) {
        const a = (i + 1) / k.tr.length;
        cx.globalAlpha = a * 0.22;
        cx.beginPath();
        cx.arc(k.tr[i].x, k.tr[i].y, R * (0.5 + 0.4 * a), 0, 7);
        cx.fillStyle = col;
        cx.fill();
      }
      cx.globalAlpha = 0.28 + 0.25 * k.hit;
      const gr = cx.createRadialGradient(k.x, k.y, R * 0.5, k.x, k.y, R * 2);
      gr.addColorStop(0, col);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      cx.fillStyle = gr;
      cx.beginPath();
      cx.arc(k.x, k.y, R * 2, 0, 7);
      cx.fill();
      cx.restore();
      cx.beginPath();
      cx.arc(k.x, k.y, R, 0, 7);
      cx.fillStyle = "#07060d";
      cx.fill();
      cx.globalAlpha = 0.2 + 0.4 * k.hit;
      cx.fillStyle = col;
      cx.fill();
      cx.globalAlpha = 1;
      cx.save();
      cx.shadowColor = col;
      cx.shadowBlur = k.owned ? 18 : 11;
      cx.lineWidth = k.owned ? 4 : 2.5;
      cx.strokeStyle = k === ui.grab ? "#ffb21e" : col;
      cx.beginPath();
      cx.arc(k.x, k.y, R, 0, 7);
      cx.stroke();
      cx.restore();
      if (k.owned && !k.striker) {
        cx.beginPath();
        cx.arc(k.x, k.y, Math.max(0.1, R - 6), 0, 7);
        cx.lineWidth = 1.2;
        cx.strokeStyle = "rgba(255,255,255,.55)";
        cx.stroke();
      }
    }
    if (k.enemy) {
      cx.lineWidth = 2;
      cx.strokeStyle = "#ff3d5a";
      cx.setLineDash([6, 4]);
      cx.beginPath();
      cx.arc(k.x, k.y, Math.max(0.1, k.r * vis - 4), 0, 7);
      cx.stroke();
      cx.setLineDash([]);
    }
    if (k.frozen) {
      cx.beginPath();
      cx.arc(k.x, k.y, k.r * vis + 6, 0, 7);
      cx.lineWidth = 4;
      cx.strokeStyle = "#9fe8ff";
      cx.stroke();
    }
    if (k.boss) {
      cx.beginPath();
      cx.arc(
        k.x,
        k.y,
        Math.max(0.1, k.r * vis - 3),
        (k.weakA === undefined ? Math.PI / 2 : k.weakA) - 0.6,
        (k.weakA === undefined ? Math.PI / 2 : k.weakA) + 0.6,
      );
      cx.lineWidth = 10;
      cx.lineCap = "round";
      cx.strokeStyle = "#ffe08a";
      cx.stroke();
      cx.lineCap = "butt";
    } // the weak spot
    if (!k.striker) {
      const lab = k.hp !== undefined ? String(k.hp) : k.owned ? "YOURS" : cost(k) + "g";
      cx.fillStyle = "#fff";
      cx.font = (k.hp !== undefined ? "800 18px" : "700 13px") + " system-ui";
      cx.textAlign = "center";
      cx.fillText(lab, k.x, k.y + 6);
      const kd = kindOf(k);
      if (kd) {
        icon(kd, k.x, k.y - k.r * vis * 0.46, Math.max(5, k.r * vis * 0.2), pcol(k));
      }
      if (kd === "spinner") {
        cx.save();
        cx.translate(k.x, k.y);
        cx.rotate(k.spin || 0);
        cx.strokeStyle = pcol(k);
        cx.lineWidth = 3;
        cx.shadowColor = pcol(k);
        cx.shadowBlur = 8;
        for (let i = 0; i < 3; i++) {
          cx.rotate(2.094);
          cx.beginPath();
          cx.moveTo(k.r * vis + 2, 0);
          cx.lineTo(k.r * vis + 15, 0);
          cx.stroke();
        }
        cx.restore();
      }
      if (kd === "gravity" && run.phase === "fight") {
        cx.save();
        cx.globalAlpha = 0.14;
        cx.strokeStyle = pcol(k);
        cx.lineWidth = 2;
        cx.setLineDash([4, 7]);
        cx.beginPath();
        cx.arc(k.x, k.y, k.r * vis + 130, 0, 7);
        cx.stroke();
        cx.restore();
      }
      if (k.boss) {
        cx.font = "800 13px ui-monospace,Menlo,Consolas,monospace";
        cx.fillText("BOSS", k.x, k.y - k.r * vis * 0.45);
        if (k.atkT !== undefined && run.phase === "fight") {
          cx.font = "800 15px ui-monospace,Menlo,Consolas,monospace";
          cx.fillStyle = "#ffe08a";
          cx.fillText("SLAM in " + Math.max(0, Math.ceil(k.atkT)), k.x, k.y + k.r * vis * 0.62);
        }
      }
      if (!k.owned && k.hp === undefined) {
        const t = tierOf(k);
        for (let p = 0; p < t; p++) {
          cx.fillStyle = TIER_COL[t - 1];
          cx.beginPath();
          cx.arc(k.x + (p - (t - 1) / 2) * 7, k.y + k.r * vis * 0.66, 2.4, 0, 7);
          cx.fill();
        }
      }
      cx.textAlign = "left";
    }
    if (k.shield) {
      cx.beginPath();
      cx.arc(k.x, k.y, k.r * vis + 7, 0, 7);
      cx.strokeStyle = "#e8eef6";
      cx.lineWidth = 3;
      cx.setLineDash([3, 3]);
      cx.stroke();
      cx.setLineDash([]);
    }
  }
}
