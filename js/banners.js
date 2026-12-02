// banners.js: The Tier up banner and the sliding SHOP PHASE / BATTLE PHASE banner (phaseBanner
// starts one).
import { play } from "./audio.js";
import { TIER_COL } from "./data.js";
import { juice } from "./state/juice.js";
import { sound } from "./state/sound.js";
import { H, W, cx } from "./view.js";

export function phaseBanner(text, sub, col) {
  juice.pb = { t: 0, text, sub: sub || "", col: col || "#2bffcf" };
  if (sound.ac) play("swoosh", 1);
}
export function drawTierBanner(dt) {
  if (juice.tb) {
    juice.tb.t += dt;
    const T = juice.tb.t,
      D = 1.8;
    if (T > D) juice.tb = null;
    else {
      const al = T < 0.12 ? T / 0.12 : T > D - 0.4 ? (D - T) / 0.4 : 1,
        e = Math.min(1, T / 0.38),
        sc = 0.4 + 0.6 * (1 - Math.pow(1 - e, 3)) + 0.14 * Math.sin(e * Math.PI);
      cx.save();
      cx.translate(W / 2, H * 0.38);
      cx.globalAlpha = Math.max(0, al);
      cx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 14; i++) {
        const an = (i / 14) * 6.283 + T * 0.45;
        cx.strokeStyle = "rgba(255,210,74," + (0.1 + 0.07 * Math.sin(T * 6 + i)) + ")";
        cx.lineWidth = 13;
        cx.beginPath();
        cx.moveTo(Math.cos(an) * 40, Math.sin(an) * 40);
        cx.lineTo(Math.cos(an) * W * 0.62, Math.sin(an) * W * 0.62);
        cx.stroke();
      }
      cx.globalCompositeOperation = "source-over";
      cx.scale(sc, sc);
      cx.fillStyle = "rgba(7,6,13,.86)";
      cx.beginPath();
      cx.roundRect(-150, -58, 300, 116, 14);
      cx.fill();
      cx.shadowColor = "#ffd24a";
      cx.shadowBlur = 28;
      cx.strokeStyle = "#ffd24a";
      cx.lineWidth = 3;
      cx.stroke();
      cx.shadowBlur = 0;
      for (let p = 0; p < 6; p++) {
        cx.fillStyle = p < juice.tb.level ? TIER_COL[p] : "rgba(255,210,74,.22)";
        cx.shadowColor = TIER_COL[p];
        cx.shadowBlur = p < juice.tb.level ? 10 : 0;
        cx.beginPath();
        cx.arc((p - 2.5) * 22, -36, 6, 0, 7);
        cx.fill();
      }
      cx.shadowColor = "#ffd24a";
      cx.shadowBlur = 22;
      cx.textAlign = "center";
      cx.fillStyle = "#fff";
      cx.font = "800 40px ui-monospace,Menlo,Consolas,monospace";
      try {
        cx.letterSpacing = "4px";
      } catch (er) {}
      cx.fillText("TIER " + juice.tb.level, 0, 12);
      try {
        cx.letterSpacing = "0px";
      } catch (er) {}
      cx.shadowBlur = 8;
      cx.font = "700 13px ui-monospace,Menlo,Consolas,monospace";
      cx.fillStyle = "#ffd24a";
      cx.fillText("NEW PUCKS CAN APPEAR", 0, 38);
      cx.restore();
    }
  }
}

export function drawPhaseBanner(dt) {
  if (juice.pb) {
    juice.pb.t += dt;
    const T = juice.pb.t,
      A = 0.3,
      Hd = 1.15,
      O = 0.32;
    if (T > A + Hd + O) juice.pb = null;
    else {
      const e3 = (x) => 1 - Math.pow(1 - x, 3);
      let off = 0;
      if (T < A) off = -(1 - e3(T / A)) * W;
      else if (T > A + Hd) {
        const q = (T - A - Hd) / O;
        off = q * q * W;
      }
      const y = H * 0.4,
        h = 88;
      cx.save();
      cx.translate(off, 0);
      cx.fillStyle = "rgba(7,6,13,.88)";
      cx.fillRect(0, y - h / 2, W, h);
      cx.shadowColor = juice.pb.col;
      cx.shadowBlur = 18;
      cx.fillStyle = juice.pb.col;
      cx.fillRect(0, y - h / 2, W, 3);
      cx.fillRect(0, y + h / 2 - 3, W, 3);
      cx.shadowBlur = 0;
      const sx = (((T * 1.3) % 1.5) - 0.25) * W,
        g = cx.createLinearGradient(sx - 70, 0, sx + 70, 0);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.5, "rgba(255,255,255,.2)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      cx.fillStyle = g;
      cx.fillRect(0, y - h / 2, W, h);
      cx.textAlign = "center";
      cx.shadowColor = juice.pb.col;
      cx.shadowBlur = 24;
      cx.fillStyle = "#fff";
      let fs = 38;
      cx.font = "800 " + fs + "px ui-monospace,Menlo,Consolas,monospace";
      try {
        cx.letterSpacing = "5px";
      } catch (er) {}
      while (cx.measureText(juice.pb.text).width > W - 36 && fs > 16) {
        fs -= 2;
        cx.font = "800 " + fs + "px ui-monospace,Menlo,Consolas,monospace";
      }
      cx.fillText(juice.pb.text, W / 2, y + (juice.pb.sub ? 0 : 12));
      try {
        cx.letterSpacing = "0px";
      } catch (er) {}
      if (juice.pb.sub) {
        cx.shadowBlur = 8;
        cx.font = "600 13px ui-monospace,Menlo,Consolas,monospace";
        cx.fillStyle = juice.pb.col;
        cx.fillText(juice.pb.sub, W / 2, y + 27);
      }
      cx.restore();
    }
  }
}
