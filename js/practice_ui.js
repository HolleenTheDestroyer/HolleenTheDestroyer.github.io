// practice_ui.js: Draws the practice round's coach: the title button, the line bar, the Skip
// button and the pulsing ring on what to touch. The steps and their state live in practice.js.
import { MONO_F } from "./data.js";
import { practiceLineText, practiceOn, practiceRing, skipPractice } from "./practice.js";
import { board } from "./state/board.js";
import { run } from "./state/run.js";
import { ui } from "./state/ui.js";
import { howToRect, tutOn } from "./tutorial.js";
import { W, cx, home } from "./view.js";

const SKIP_W = 96;
const SKIP_H = 26;

// the Practice round button under How to play on the title screen, in the same style
export function practiceRect() {
  const h = howToRect();
  return { x: h.x, y: h.y + h.h + 10, w: h.w, h: 44 };
}
function drawTitleBtn() {
  const b = practiceRect(),
    a = 0.72 + 0.28 * Math.sin(performance.now() / 380);
  cx.save();
  cx.globalAlpha = a;
  cx.shadowColor = "#2bffcf";
  cx.shadowBlur = 14;
  cx.strokeStyle = "#2bffcf";
  cx.lineWidth = 2;
  cx.fillStyle = "rgba(10,28,30,.82)";
  cx.beginPath();
  cx.roundRect(b.x, b.y, b.w, b.h, 10);
  cx.fill();
  cx.stroke();
  cx.shadowBlur = 0;
  cx.fillStyle = "#c9fff4";
  cx.font = "800 16px " + MONO_F;
  cx.textAlign = "center";
  cx.fillText("Practice round", W / 2, b.y + b.h / 2 + 6);
  cx.restore();
  cx.textAlign = "left";
}

function barRect() {
  // just under the tier strip: the strip, the gold line and every practice puck stay clear
  return { x: 14, y: 156, w: W - 28 };
}
function barLines() {
  const text = practiceLineText();
  if (!text) return [];
  const bar = barRect(),
    maxW = bar.w - 12 - 12 - SKIP_W - 10;
  cx.font = "700 15px " + MONO_F;
  const out = [];
  let cur = "";
  for (const w of text.split(/\s+/)) {
    const t = cur ? cur + " " + w : w;
    if (cx.measureText(t).width > maxW && cur) {
      out.push(cur);
      cur = w;
    } else cur = t;
  }
  if (cur) out.push(cur);
  return out;
}
function barH(n) {
  return 12 + Math.max(1, n) * 18 + 12;
}
function skipRect() {
  const bar = barRect(),
    h = barH(barLines().length);
  return { x: bar.x + bar.w - 12 - SKIP_W, y: bar.y + (h - SKIP_H) / 2, w: SKIP_W, h: SKIP_H };
}
// the Skip button's box on the board (input.js and tests use the same one)
export function practiceSkipRect() {
  const b = skipRect();
  return { x: b.x, y: b.y, w: b.w, h: b.h };
}
// called from input.js on every tap; only the Skip button is swallowed
export function practiceTap(p) {
  if (!practiceOn()) return false;
  const b = practiceSkipRect();
  if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
    skipPractice();
    return true;
  }
  return false;
}

function ring() {
  const d = practiceRing();
  if (!d) return;
  const a = 0.45 + 0.45 * Math.sin(performance.now() / 240);
  cx.save();
  cx.strokeStyle = "rgba(43,255,207," + (0.35 + 0.5 * a) + ")";
  cx.shadowColor = "#2bffcf";
  cx.shadowBlur = 16;
  cx.lineWidth = 3;
  if (d.kind === "striker") {
    const s = board.striker;
    if (s) circle(s.x, s.y, s.r + 10);
  } else if (d.kind === "puck") {
    if (d.k) circle(d.k.x, d.k.ent ? d.k.ent.ty : d.k.y, d.k.r + 10);
  } else if (d.kind === "btn") {
    const b = ui.shopBtns.find((q) => q.id === d.id);
    if (b) box(b.x, b.y, b.w, b.h);
  } else if (d.kind === "home") {
    const h = home();
    circle(h.x, h.y, 46);
  }
  cx.restore();
}
function circle(x, y, r) {
  cx.beginPath();
  cx.arc(x, y, r, 0, 7);
  cx.stroke();
}
function box(x, y, w, h) {
  cx.beginPath();
  cx.roundRect(x - 6, y - 6, w + 12, h + 12, 12);
  cx.stroke();
}

export function drawPractice() {
  if (run.phase === "title") {
    if (!tutOn()) drawTitleBtn();
    return;
  }
  if (!practiceOn()) return;
  const lines = barLines();
  if (!lines.length) return;
  const bar = barRect(),
    h = barH(lines.length),
    a = 0.55 + 0.45 * Math.sin(performance.now() / 260);
  cx.save();
  cx.fillStyle = "rgba(5,12,16,.9)";
  cx.strokeStyle = "rgba(43,255,207," + (0.5 + 0.35 * a) + ")";
  cx.shadowColor = "#2bffcf";
  cx.shadowBlur = 12;
  cx.lineWidth = 2;
  cx.beginPath();
  cx.roundRect(bar.x, bar.y, bar.w, h, 12);
  cx.fill();
  cx.stroke();
  cx.shadowBlur = 0;
  cx.textAlign = "left";
  cx.fillStyle = "#eafff9";
  cx.font = "700 15px " + MONO_F;
  lines.forEach((l, i) => cx.fillText(l, bar.x + 12, bar.y + 24 + i * 18));
  const b = skipRect();
  cx.beginPath();
  cx.roundRect(b.x, b.y, b.w, b.h, 8);
  cx.fillStyle = "rgba(255,255,255,.1)";
  cx.fill();
  cx.strokeStyle = "rgba(255,255,255,.28)";
  cx.lineWidth = 1;
  cx.stroke();
  cx.fillStyle = "#d8d4ea";
  cx.font = "700 12px " + MONO_F;
  cx.textAlign = "center";
  cx.fillText("Skip tutorial", b.x + b.w / 2, b.y + 17);
  ring();
  cx.restore();
  cx.textAlign = "left";
}
