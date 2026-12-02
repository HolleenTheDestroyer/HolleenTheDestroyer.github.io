// screens.js: Draws whole screens: the upgrade/hero cards, the title, big banners and the result
// tally.
import { PENTA, tone } from "./audio.js";
import { MONO_F, TIER_COL, nc } from "./data.js";
import { icon, upIcon } from "./icons.js";
import { wrapFill } from "./render.js";
import { P } from "./save.js";
import { fight } from "./state/fight.js";
import { juice } from "./state/juice.js";
import { run } from "./state/run.js";
import { sound } from "./state/sound.js";
import { ui } from "./state/ui.js";
import { H, W, cx } from "./view.js";

export function drawUpgradeScreen(dt) {
  if (run.phase === "upgrade") {
    run.upT += dt;
    cx.save();
    cx.fillStyle = "rgba(7,6,13,.92)";
    cx.fillRect(0, 0, W, H); // upgrade screen: same look as the banners and shop
    cx.textAlign = "center";
    cx.shadowColor = "#2bffcf";
    cx.shadowBlur = 20;
    cx.fillStyle = "#fff";
    let hs = 26;
    cx.font = "800 " + hs + "px " + MONO_F;
    try {
      cx.letterSpacing = "5px";
    } catch (er) {}
    while (cx.measureText(run.offerTitle).width > W - 40 && hs > 14) {
      hs -= 2;
      cx.font = "800 " + hs + "px " + MONO_F;
    }
    cx.fillText(run.offerTitle, W / 2, H * 0.17);
    try {
      cx.letterSpacing = "0px";
    } catch (er) {}
    cx.shadowBlur = 0;
    cx.font = "600 13px " + MONO_F;
    cx.fillStyle = "#8fd9c8";
    cx.fillText(
      run.offerSub || "for the rest of the run  ·  round " + run.round + "/" + P.finalRound,
      W / 2,
      H * 0.17 + 24,
    );
    const narrow = W < 600,
      cw = narrow ? W - 40 : Math.min(260, (W - 80) / 3),
      ch = narrow ? 128 : 180,
      gap = narrow ? 14 : 20,
      x0 = narrow ? 20 : W / 2 - (cw * run.offer.length + gap * (run.offer.length - 1)) / 2;
    run.cards = [];
    run.offer.forEach((u, i) => {
      const a = Math.max(0, Math.min(1, (run.upT - 0.15 - i * 0.12) / 0.28)),
        e3 = 1 - Math.pow(1 - a, 3),
        x = narrow ? x0 : x0 + i * (cw + gap),
        y = (narrow ? H * 0.27 + i * (ch + gap) : H * 0.32) + (1 - e3) * 40,
        col = TIER_COL[i % 3];
      run.cards.push({ x, y: narrow ? H * 0.27 + i * (ch + gap) : H * 0.32, w: cw, h: ch, u });
      const hov =
        ui.aimPt.x >= x && ui.aimPt.x <= x + cw && ui.aimPt.y >= y && ui.aimPt.y <= y + ch;
      cx.globalAlpha = e3;
      cx.shadowColor = col;
      cx.shadowBlur = hov ? 26 : 10;
      cx.fillStyle = "rgba(10,9,22,.96)";
      cx.strokeStyle = col;
      cx.lineWidth = hov ? 3 : 2;
      cx.beginPath();
      cx.roundRect(x, y, cw, ch, 10);
      cx.fill();
      cx.stroke();
      cx.shadowBlur = 0;
      if (hov) {
        cx.globalAlpha = e3 * 0.12;
        cx.fillStyle = col;
        cx.fill();
        cx.globalAlpha = e3;
      }
      upIcon(u[0], x + 46, y + ch / 2, 24, col);
      cx.textAlign = "left";
      cx.fillStyle = "#fff";
      cx.font = "800 17px " + MONO_F;
      cx.fillText(u[1].toUpperCase(), x + 86, y + 34);
      cx.fillStyle = "#b9c8d8";
      cx.font = "500 13px " + MONO_F;
      const words = u[2].split(" ");
      let line = "",
        ly = y + 58;
      for (const w of words) {
        const t = line ? line + " " + w : w;
        if (cx.measureText(t).width > cw - 86 - 14) {
          cx.fillText(line, x + 86, ly);
          ly += 18;
          line = w;
        } else line = t;
      }
      cx.fillText(line, x + 86, ly);
      cx.globalAlpha = 1;
    });
    cx.restore();
  }
}

export function drawTitle() {
  if (run.phase === "title") {
    cx.fillStyle = "rgba(15,13,25,.82)";
    cx.fillRect(0, 0, W, H);
    cx.textAlign = "center";
    const bob = Math.sin(performance.now() / 400) * 6;
    cx.fillStyle = "#fff";
    cx.font = "800 " + Math.min(64, W / 8.5) + "px ui-monospace,Menlo,Consolas,monospace";
    cx.fillText("Sling Battler", W / 2, H * 0.38 + bob);
    cx.fillStyle = "#8c84b8";
    cx.font = "500 16px ui-monospace,Menlo,Consolas,monospace";
    cx.fillText("working name", W / 2, H * 0.38 + 30);
    if (run.lastRun) {
      cx.fillStyle = run.lastRunWin ? "#8fe06a" : "#ff8a8a";
      wrapFill(run.lastRun, H * 0.52, 22, "700", "ui-monospace,Menlo,Consolas,monospace", W - 40);
    }
    cx.fillStyle = "#f0c860";
    cx.font = "700 26px ui-monospace,Menlo,Consolas,monospace";
    cx.globalAlpha = 0.6 + 0.4 * Math.sin(performance.now() / 300);
    cx.fillText("Click to play", W / 2, H * 0.64);
    cx.globalAlpha = 1;
    cx.fillStyle = "#8c84b8";
    cx.font = "500 13px ui-monospace,Menlo,Consolas,monospace";
    cx.fillText("Music: Ansimuz", W / 2, H - 22);
    cx.textAlign = "left";
  }
}

export function drawBanner(dt) {
  if (juice.bannerT > 0) {
    juice.bannerT -= dt;
    cx.globalAlpha = Math.min(1, juice.bannerT * 2);
    cx.fillStyle = "#fff";
    cx.shadowColor = "#2bffcf";
    cx.shadowBlur = 22;
    cx.textAlign = "center";
    let fs = Math.min(44, W / 11),
      // long banners wrap onto more lines and shrink to fit the board (they were cut off at the
      // edges)
      lines;
    for (;;) {
      cx.font = "800 " + fs + "px ui-monospace,Menlo,Consolas,monospace";
      lines = [];
      let cur = "";
      for (const w of String(juice.banner).split(/\s+/)) {
        const t = cur ? cur + " " + w : w;
        if (cx.measureText(t).width > W - 36 && cur) {
          lines.push(cur);
          cur = w;
        } else cur = t;
      }
      if (cur) lines.push(cur);
      if (fs <= 18 || lines.every((l) => cx.measureText(l).width <= W - 36)) break;
      fs -= 2;
    }
    const lh = fs * 1.18;
    lines.forEach((l, i) => cx.fillText(l, W / 2, H * 0.45 + (i - (lines.length - 1) / 2) * lh));
    cx.shadowBlur = 0;
    cx.globalAlpha = 1;
    cx.textAlign = "left";
  }
}

export function drawResult(dt) {
  if (run.phase === "result" && fight.tally.length) {
    fight.tallyT += dt;
    const n = fight.tally.length,
      per = Math.min(n, 6),
      rows = Math.ceil(n / per),
      r = Math.min(26, (W - 50) / (2 * per + 0.6)),
      gap = r * 0.4,
      y0 = H * 0.54;
    cx.save();
    cx.fillStyle = "rgba(7,6,13,.72)";
    cx.fillRect(10, y0 - r - 34, W - 20, rows * (2 * r + 22) + 60);
    cx.strokeStyle = "rgba(43,255,207,.35)";
    cx.lineWidth = 1;
    cx.strokeRect(10, y0 - r - 34, W - 20, rows * (2 * r + 22) + 60);
    cx.font = "700 12px ui-monospace,Menlo,Consolas,monospace";
    cx.textAlign = "center";
    cx.fillStyle = "#7fe9d0";
    cx.fillText("SURVIVORS", W / 2, y0 - r - 16);
    let total = 0,
      allDone = true;
    fight.tally.forEach((q, i) => {
      const col = i % per,
        row = Math.floor(i / per),
        inRow = Math.min(per, n - row * per),
        x = W / 2 + (col - (inRow - 1) / 2) * (2 * r + gap),
        y = y0 + row * (2 * r + 22);
      const a = fight.tallyT - q.t0;
      if (a < 0) {
        allDone = false;
        return;
      }
      if (!q.chimed) {
        q.chimed = true;
        if (sound.ac) {
          const f = 330 * Math.pow(2, (PENTA[i % 6] + 12 * Math.floor(i / 6)) / 12);
          tone("triangle", f, f, 0.3, 0.2);
          tone("sine", f * 2, f * 2, 0.22, 0.07, 0.03);
        }
      }
      const v = Math.min(q.hp, Math.floor(a * 38));
      if (v < q.hp) allDone = false;
      total += v;
      const sc = a < 0.18 ? 0.6 + 0.4 * (a / 0.18) : 1,
        R = r * sc * (0.85 + 0.3 * Math.min(1, q.hp / 30)),
        colr = nc(q.col);
      cx.save();
      cx.shadowColor = colr;
      cx.shadowBlur = 16;
      cx.beginPath();
      cx.arc(x, y, R, 0, 7);
      cx.fillStyle = "#07060d";
      cx.fill();
      cx.globalAlpha = 0.22;
      cx.fillStyle = colr;
      cx.fill();
      cx.globalAlpha = 1;
      cx.lineWidth = 3;
      cx.strokeStyle = colr;
      cx.stroke();
      cx.restore();
      cx.fillStyle = "#fff";
      cx.font = "800 " + Math.round(R * 0.9) + "px ui-monospace,Menlo,Consolas,monospace";
      cx.fillText(String(v), x, y + R * 0.32);
      if (q.kind) icon(q.kind, x, y - R * 0.5, Math.max(4, R * 0.2), colr);
    });
    const ty = y0 + rows * (2 * r + 22) + 4;
    cx.font = "800 15px ui-monospace,Menlo,Consolas,monospace";
    cx.fillStyle = "#ffd24a";
    cx.fillText("TOTAL HEALTH  " + total, W / 2, ty);
    if (allDone && !fight.tallyDone) {
      fight.tallyDone = true;
      if (sound.ac) {
        const f = 330;
        [0, 4, 7, 12].forEach((st, k) =>
          tone("triangle", f * Math.pow(2, st / 12), f * Math.pow(2, st / 12), 0.5, 0.14, k * 0.07),
        );
      }
    }
    cx.restore();
  }
  if (run.phase === "result" && fight.recap.length) {
    cx.save();
    cx.shadowColor = "#0d0b14";
    cx.shadowBlur = 6;
    cx.textAlign = "center";
    cx.fillStyle = "#e6e2f6";
    cx.font = "600 15px ui-monospace,Menlo,Consolas,monospace";
    fight.recap.forEach((l, i) => cx.fillText(l, W / 2, H * 0.45 + 64 + i * 24));
    cx.restore();
  }
}
