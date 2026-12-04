// render.js: Draws one frame: calls each drawing part in order. Also the board, sling line and path
// preview.
import { drawPhaseBanner, drawTierBanner } from "./banners.js";
import { drawControls, drawTooltip } from "./controls.js";
import { drawArrows, drawFx } from "./fx.js";
import { drawHud, drawStorm, drawUpgradeList } from "./hud.js";
import { drawPractice } from "./practice_ui.js";
import { maxPull, pullVec, shotVel } from "./input.js";
import { drawPucks } from "./pucksdraw.js";
import { P } from "./save.js";
import { drawBanner, drawResult, drawTitle, drawUpgradeScreen } from "./screens.js";
import { board } from "./state/board.js";
import { juice } from "./state/juice.js";
import { run } from "./state/run.js";
import { ui } from "./state/ui.js";
import { view } from "./state/view.js";
import { drawTutorial } from "./tutorial.js";
import { H, LINE_H, W, cv, cx } from "./view.js";

// --- path preview: your puck alone, with friction and walls
function preview() {
  const v = pullVec();
  cx.fillStyle = "rgba(255,255,255,.55)";
  if (v.L <= 6) return;
  const sv = ui.grab.striker ? shotVel(v) : { vx: v.dx * P.power, vy: v.dy * P.power };
  let x = ui.grab.x,
    y = ui.grab.y,
    vx = sv.vx,
    vy = sv.vy,
    r = ui.grab.r;
  const dt = 1 / 60,
    damp = Math.exp(-P.friction * dt),
    n = Math.round(P.preview * 60);
  cx.fillStyle = "rgba(255,255,255,.55)";
  for (let i = 0; i < n; i++) {
    x += vx * dt;
    y += vy * dt;
    vx *= damp;
    vy *= damp;
    if (x < r) {
      x = r;
      vx = Math.abs(vx) * P.wallBounce;
    }
    if (x > W - r) {
      x = W - r;
      vx = -Math.abs(vx) * P.wallBounce;
    }
    if (y < r) {
      y = r;
      vy = Math.abs(vy) * P.wallBounce;
    }
    if (y > H - r) {
      y = H - r;
      vy = -Math.abs(vy) * P.wallBounce;
    }
    if (i % 4 === 0) {
      cx.beginPath();
      cx.arc(x, y, 2.5, 0, 7);
      cx.fill();
    }
    if (run.up.sight && ui.grab.striker) {
      let hitK = null;
      for (const k of board.pucks) {
        if (k === ui.grab || k.striker || k.pin) continue;
        if (Math.hypot(k.x - x, k.y - y) < k.r + r) {
          hitK = k;
          break;
        }
      }
      if (hitK) {
        const d = Math.hypot(hitK.x - x, hitK.y - y) || 1,
          nx = (hitK.x - x) / d,
          ny = (hitK.y - y) / d;
        cx.strokeStyle = "rgba(143,224,106,.9)";
        cx.lineWidth = 2;
        cx.setLineDash([6, 5]);
        cx.beginPath();
        cx.moveTo(hitK.x, hitK.y);
        cx.lineTo(hitK.x + nx * 140, hitK.y + ny * 140);
        cx.stroke();
        cx.beginPath();
        cx.arc(hitK.x, hitK.y, hitK.r + 5, 0, 7);
        cx.stroke();
        cx.setLineDash([]);
        break;
      }
    }
    if (Math.hypot(vx, vy) < 4) break;
  }
}

export function wrapFill(text, y, fs0, wt, fam, maxW) {
  let fs = fs0,
    // draw centred text that wraps and shrinks to fit the board (long messages were cut off at the
    // edges)
    lines;
  for (;;) {
    cx.font = wt + " " + fs + "px " + fam;
    lines = [];
    let cur = "";
    for (const w of String(text).split(/\s+/)) {
      const t = cur ? cur + " " + w : w;
      if (cx.measureText(t).width > maxW && cur) {
        lines.push(cur);
        cur = w;
      } else cur = t;
    }
    if (cur) lines.push(cur);
    if (fs <= 14 || lines.every((l) => cx.measureText(l).width <= maxW)) break;
    fs -= 1;
  }
  const lh = fs * 1.25;
  lines.forEach((l, i) => cx.fillText(l, W / 2, y + (i - (lines.length - 1) / 2) * lh));
}
export function draw(dt) {
  drawBoard(dt);
  drawPucks(dt);
  drawHud();
  drawControls();
  drawArrows();
  drawUpgradeList();
  drawUpgradeScreen(dt);
  drawTitle();
  drawBanner(dt);
  drawResult(dt);
  drawTooltip();
  drawStorm();
  drawTierBanner(dt);
  drawPhaseBanner(dt);
  drawFx(dt);
  drawTutorial();
  drawPractice();
  cx.textAlign = "left";
  cx.restore();
}
function drawBoard(dt) {
  cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.fillStyle = "#0d0b14";
  // clear the WHOLE canvas in device pixels (it was scaled by the page zoom, so below 100% zoom a
  // strip at the bottom and right was never cleared and old frames piled up there)
  cx.fillRect(0, 0, cv.width, cv.height);
  let ox = 0,
    oy = 0;
  if (juice.shakeT > 0) {
    juice.shakeT -= dt;
    const f = Math.max(0, juice.shakeT / 0.2);
    ox = (Math.random() - 0.5) * 2 * juice.shakeA * f;
    oy = (Math.random() - 0.5) * 2 * juice.shakeA * f;
    if (juice.shakeT <= 0) juice.shakeA = 0;
  }
  cx.setTransform(
    view.dpr * view.VS,
    0,
    0,
    view.dpr * view.VS,
    view.dpr * view.VX + ox * view.VS,
    view.dpr * view.VY + oy * view.VS,
  );
  cx.save();
  cx.beginPath();
  cx.rect(-2, -2, W + 4, H + 4);
  // draw only inside the board: the team waiting in line off the left edge no longer shows on
  // desktop
  cx.clip();
  cx.fillStyle = "#07060d";
  cx.fillRect(0, 0, W, H);
  cx.save();
  cx.shadowColor = "#2bffcf";
  cx.shadowBlur = 14;
  cx.strokeStyle = "rgba(43,255,207,.75)";
  cx.lineWidth = 2;
  cx.strokeRect(-1, -1, W + 2, H + 2);
  cx.restore();
  cx.strokeStyle = "rgba(43,255,207,.06)";
  cx.lineWidth = 1;
  for (let x = 0; x < W; x += 40) {
    cx.beginPath();
    cx.moveTo(x, 0);
    cx.lineTo(x, H);
    cx.stroke();
  }
  for (let y = 0; y < H; y += 40) {
    cx.beginPath();
    cx.moveTo(0, y);
    cx.lineTo(W, y);
    cx.stroke();
  }
  cx.strokeStyle = "rgba(255,61,139,.55)";
  cx.lineWidth = 2;
  cx.setLineDash([8, 6]);
  cx.beginPath();
  cx.moveTo(0, H - LINE_H);
  cx.lineTo(W, H - LINE_H);
  cx.stroke();
  cx.setLineDash([]);
  if (ui.grab) {
    const v = pullVec();
    cx.strokeStyle = "#f0b040";
    cx.lineWidth = 3;
    cx.beginPath();
    cx.moveTo(ui.grab.x, ui.grab.y);
    cx.lineTo(ui.grab.x - v.dx, ui.grab.y - v.dy);
    cx.stroke();
    preview();
    const f = v.L / maxPull();
    cx.fillStyle = "#333";
    cx.fillRect(ui.grab.x - 30, ui.grab.y + ui.grab.r + 10, 60, 7);
    cx.fillStyle = f > 0.95 ? "#ff6a6a" : "#8fe06a";
    cx.fillRect(ui.grab.x - 30, ui.grab.y + ui.grab.r + 10, 60 * f, 7);
  }
}
