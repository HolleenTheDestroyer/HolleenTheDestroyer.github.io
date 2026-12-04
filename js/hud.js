// hud.js: Draws the text on top: help line, gold and round, the tier bar, upgrade list, storm
// warning.
import { COLS, HEROES, ODDS, TIER_COL, UPS, nc } from "./data.js";
import { icon } from "./icons.js";
import { practiceOn } from "./practice.js";
import { P } from "./save.js";
import { tiersOpen } from "./shop.js";
import { fight } from "./state/fight.js";
import { run } from "./state/run.js";
import { H, LINE_H, W, cx } from "./view.js";

export function drawHud() {
  cx.save();
  cx.shadowColor = "#15131f";
  cx.shadowBlur = 6;
  cx.fillStyle = "#8c84b8";
  cx.font = "600 14px ui-monospace,Menlo,Consolas,monospace";
  cx.textAlign = "left";
  cx.fillText(
    matchMedia("(pointer: fine)").matches
      ? "Drag to aim, or hold Space + arrow keys."
      : "Drag anywhere to aim your white puck.",
    14,
    24,
  );
  cx.save();
  cx.fillStyle = "rgba(180,190,200,.45)";
  cx.font = "600 11px ui-monospace,Menlo,Consolas,monospace";
  cx.fillText("shots " + run.shots + " · merges " + run.merges, 14, H - 8);
  cx.restore(); // moved to the bottom corner to make room for four shop buttons
  cx.fillStyle = "#f0c860";
  cx.font = "700 24px ui-monospace,Menlo,Consolas,monospace";
  cx.textAlign = "left";
  cx.fillText(
    "Gold " +
      run.gold +
      "   " +
      (practiceOn() ? "Practice" : "Round " + run.round + "/" + P.finalRound),
    14,
    78,
  );
  if (run.phase === "shop") {
    const o = ODDS[tiersOpen() - 1],
      open = tiersOpen(),
      pw = (W - 28 - 12) / 3,
      MONO = "ui-monospace,Menlo,Consolas,monospace";
    // tier bar: six tiers in two rows; each pill shows its number, its chance (or the round it
    // opens) and which pucks it holds
    cx.save();
    const ICS = [
        [],
        ["magnet", "archer", "splitter"],
        ["shield", "comeback", "bomb", "healer", "bouncer"],
        ["mage", "anvil", "vampire", "spinner"],
        ["chain", "gravity", "rally", "phase"],
        ["phoenix", "titan", "singularity"],
      ],
      OPEN_R = [1, 3, 5, 7, 9, 11];
    for (let t = 0; t < 6; t++) {
      const x = 14 + (t % 3) * (pw + 6),
        y = 88 + Math.floor(t / 3) * 28,
        h = 24,
        on = t < open,
        col = TIER_COL[t];
      cx.globalAlpha = on ? 1 : 0.42;
      cx.fillStyle = "rgba(7,6,13,.78)";
      cx.shadowColor = col;
      cx.shadowBlur = on ? 9 : 0;
      cx.strokeStyle = col;
      cx.lineWidth = on ? 2 : 1;
      cx.beginPath();
      cx.roundRect(x, y, pw, h, 6);
      cx.fill();
      cx.stroke();
      cx.shadowBlur = 0;
      cx.fillStyle = col;
      cx.font = "800 12px " + MONO;
      cx.textAlign = "left";
      cx.fillText(String(t + 1), x + 7, y + h / 2 + 4);
      cx.fillStyle = "#fff";
      cx.font = "700 11px " + MONO;
      cx.fillText(on ? o[t] + "%" : "rd " + OPEN_R[t], x + 19, y + h / 2 + 4);
      const ic = ICS[t];
      ic.forEach((kd, i) => icon(kd, x + pw - 8 - (ic.length - 1 - i) * 13, y + h / 2, 3.5, col));
      if (t === 0)
        [0, 1, 2].forEach((i) => {
          cx.fillStyle = nc(COLS[i]);
          cx.beginPath();
          cx.arc(x + pw - 9 - i * 10, y + h / 2, 3.2, 0, 7);
          cx.fill();
        });
    }
    cx.restore();
  } // the tier bar
  if (run.phase === "aim") {
    cx.fillStyle = "#fff";
    cx.font = "600 16px ui-monospace,Menlo,Consolas,monospace";
    cx.fillText(
      matchMedia("(pointer: fine)").matches
        ? "Click or press Space to release."
        : "Tap to release your team.",
      14,
      104,
    );
  }
  cx.restore();
}

export function drawUpgradeList() {
  {
    const owned = HEROES.concat(UPS)
      .filter((u) => run.up[u[0]])
      .map((u) => u[1]);
    if (owned.length && run.phase !== "title") {
      cx.fillStyle = "#8fe06a";
      cx.font = "600 13px ui-monospace,Menlo,Consolas,monospace";
      cx.textAlign = "left";
      cx.fillText("Upgrades: " + owned.join(", "), 14, H - LINE_H - 10);
    }
  }
}

export function drawStorm() {
  if (run.phase === "fight" && P.stormStart) {
    const left = P.stormStart - fight.stormT,
      lvl = 1 + Math.floor(Math.max(0, fight.stormT - P.stormStart) / 10);
    cx.save();
    cx.textAlign = "center";
    cx.font = "800 12px ui-monospace,Menlo,Consolas,monospace";
    if (left > 0) {
      if (left < 10) {
        cx.fillStyle = "#ff8a8a";
        cx.fillText("STORM IN " + Math.ceil(left), W / 2, 14);
      }
    } else {
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 160);
      cx.strokeStyle = "rgba(255,61,90," + (0.25 + 0.3 * pulse) + ")";
      cx.shadowColor = "#ff3d5a";
      cx.shadowBlur = 22;
      cx.lineWidth = 6;
      cx.strokeRect(3, 3, W - 6, H - 6);
      cx.shadowBlur = 0;
      cx.fillStyle = "#ff3d5a";
      cx.fillText("STORM  -" + lvl + " every second", W / 2, 14);
    }
    cx.restore();
  }
}
