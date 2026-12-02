// fx.js: Floating numbers (fl), and drawing arrows, lightning bolts, sparks and floating text.
import { board } from "./state/board.js";
import { cx } from "./view.js";

export function fl(x, y, txt, col) {
  board.floats.push({ x, y, t: 0, txt, col: col || "#fff" });
}
export function drawArrows() {
  cx.strokeStyle = "#e8f6ff";
  cx.lineWidth = 3;
  for (const a of board.arrows) {
    const d = Math.hypot(a.vx, a.vy);
    cx.beginPath();
    cx.moveTo(a.x, a.y);
    cx.lineTo(a.x - (a.vx / d) * 16, a.y - (a.vy / d) * 16);
    cx.stroke();
  }
}

export function drawFx(dt) {
  for (const b of board.bolts) {
    b.t += dt;
    cx.save();
    cx.globalCompositeOperation = "lighter";
    cx.globalAlpha = Math.max(0, 1 - b.t / 0.18);
    cx.strokeStyle = "#7fc4ff";
    cx.shadowColor = "#4da6ff";
    cx.shadowBlur = 14;
    cx.lineWidth = 3;
    cx.beginPath();
    cx.moveTo(b.x1, b.y1);
    const n = 5;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      cx.lineTo(
        b.x1 + (b.x2 - b.x1) * t + (Math.random() - 0.5) * 16,
        b.y1 + (b.y2 - b.y1) * t + (Math.random() - 0.5) * 16,
      );
    }
    cx.lineTo(b.x2, b.y2);
    cx.stroke();
    cx.restore();
  }
  board.bolts = board.bolts.filter((b) => b.t < 0.18);
  for (const q of board.sparks) {
    q.t += dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.vx *= 0.93;
    q.vy *= 0.93;
    cx.globalCompositeOperation = "lighter";
    cx.globalAlpha = Math.max(0, 1 - q.t / 0.45);
    cx.fillStyle = q.col;
    cx.shadowColor = q.col;
    cx.shadowBlur = 8;
    cx.beginPath();
    cx.arc(q.x, q.y, 3.5 * (1 - q.t / 0.6), 0, 7);
    cx.fill();
    cx.shadowBlur = 0;
    cx.globalCompositeOperation = "source-over";
  }
  cx.globalAlpha = 1;
  board.sparks = board.sparks.filter((q) => q.t < 0.45);
  for (const f of board.floats) {
    f.t += dt;
    cx.globalAlpha = Math.max(0, 1 - f.t / 0.9);
    cx.fillStyle = f.col;
    cx.font = "800 21px ui-monospace,Menlo,Consolas,monospace";
    cx.shadowColor = "#0d0b14";
    cx.shadowBlur = 5;
    cx.textAlign = "center";
    cx.fillText(f.txt, f.x, f.y - f.t * 40);
    cx.shadowBlur = 0;
    cx.globalAlpha = 1;
    cx.textAlign = "left";
  }
  board.floats = board.floats.filter((f) => f.t < 0.9);
}
