// icons.js: The little glyphs for each unit kind and each upgrade.
import { MONO_F } from "./data.js";
import { cx } from "./view.js";

export function upIcon(id, x, y, s, col) {
  cx.save();
  cx.strokeStyle = col;
  cx.fillStyle = col;
  cx.lineWidth = 3;
  cx.lineCap = "round";
  cx.lineJoin = "round";
  cx.shadowColor = col;
  cx.shadowBlur = 12;
  cx.beginPath(); // glyph for each upgrade on the upgrade screen
  if (id === "sight") {
    cx.arc(x, y, s * 0.6, 0, 7);
    cx.moveTo(x - s, y);
    cx.lineTo(x - s * 0.35, y);
    cx.moveTo(x + s * 0.35, y);
    cx.lineTo(x + s, y);
    cx.moveTo(x, y - s);
    cx.lineTo(x, y - s * 0.35);
    cx.moveTo(x, y + s * 0.35);
    cx.lineTo(x, y + s);
    cx.stroke();
  } else if (id === "stay") {
    cx.arc(x, y - s * 0.2, s * 0.7, 0, 7);
    cx.stroke();
    cx.beginPath();
    cx.arc(x, y - s * 0.2, s * 0.22, 0, 7);
    cx.fill();
    cx.beginPath();
    cx.moveTo(x, y + s * 0.5);
    cx.lineTo(x, y + s);
    cx.stroke();
  } else if (id === "matchmaker" || id === "mergeshop" || id === "table") {
    cx.arc(x - s * 0.4, y, s * 0.6, 0, 7);
    cx.stroke();
    cx.beginPath();
    cx.arc(x + s * 0.4, y, s * 0.6, 0, 7);
    cx.stroke();
  } else if (id === "big") {
    cx.arc(x, y, s, 0, 7);
    cx.stroke();
    cx.beginPath();
    cx.arc(x, y, s * 0.45, 0, 7);
    cx.stroke();
  } else if (id === "thrifty") {
    cx.arc(x, y, s * 0.9, 0, 7);
    cx.stroke();
    cx.font = "800 " + Math.round(s * 1.1) + "px " + MONO_F;
    cx.textAlign = "center";
    cx.fillText("1", x, y + s * 0.4);
  } else if (id === "reach") {
    cx.moveTo(x + s * 0.2, y - s);
    cx.lineTo(x - s * 0.5, y + s * 0.1);
    cx.lineTo(x + s * 0.1, y + s * 0.1);
    cx.lineTo(x - s * 0.2, y + s);
    cx.lineTo(x + s * 0.55, y - s * 0.15);
    cx.lineTo(x - s * 0.05, y - s * 0.15);
    cx.closePath();
    cx.stroke();
  } else if (id.indexOf("hero_") === 0) {
    cx.moveTo(x, y - s);
    cx.quadraticCurveTo(x, y, x + s, y);
    cx.quadraticCurveTo(x, y, x, y + s);
    cx.quadraticCurveTo(x, y, x - s, y);
    cx.quadraticCurveTo(x, y, x, y - s);
    cx.closePath();
    cx.stroke();
  } else {
    cx.arc(x, y, s * 0.8, 0, 7);
    cx.stroke();
  }
  cx.restore();
}
export function icon(kind, x, y, s, col) {
  cx.save();
  cx.strokeStyle = col;
  cx.fillStyle = col;
  cx.lineWidth = Math.max(1.6, s * 0.32);
  cx.lineCap = "round";
  cx.lineJoin = "round";
  cx.beginPath();
  if (kind === "magnet") {
    cx.arc(x, y, s, 0, Math.PI);
    cx.moveTo(x - s, y);
    cx.lineTo(x - s, y - s * 0.9);
    cx.moveTo(x + s, y);
    cx.lineTo(x + s, y - s * 0.9);
    cx.stroke();
  } else if (kind === "archer") {
    cx.moveTo(x - s, y + s);
    cx.lineTo(x + s, y - s);
    cx.moveTo(x + s, y - s);
    cx.lineTo(x + s, y - s * 0.1);
    cx.moveTo(x + s, y - s);
    cx.lineTo(x + s * 0.1, y - s);
    cx.stroke();
  } else if (kind === "shield") {
    cx.moveTo(x - s, y - s);
    cx.lineTo(x + s, y - s);
    cx.lineTo(x + s, y);
    cx.lineTo(x, y + s);
    cx.lineTo(x - s, y);
    cx.closePath();
    cx.stroke();
  } else if (kind === "comeback") {
    cx.arc(x, y, s, Math.PI * 0.2, Math.PI * 1.7);
    cx.stroke();
    cx.beginPath();
    cx.moveTo(x + s * 0.2, y - s * 1.0);
    cx.lineTo(x + s * 1.1, y - s * 0.9);
    cx.lineTo(x + s * 0.7, y - s * 0.1);
    cx.closePath();
    cx.fill();
  } else if (kind === "bomb") {
    cx.arc(x, y + s * 0.15, s * 0.8, 0, 7);
    cx.stroke();
    cx.beginPath();
    cx.moveTo(x + s * 0.4, y - s * 0.55);
    cx.lineTo(x + s * 0.8, y - s * 1.05);
    cx.stroke();
    cx.beginPath();
    cx.arc(x + s * 0.85, y - s * 1.1, s * 0.18, 0, 7);
    cx.fill();
  } else if (kind === "healer") {
    cx.moveTo(x - s, y);
    cx.lineTo(x + s, y);
    cx.moveTo(x, y - s);
    cx.lineTo(x, y + s);
    cx.stroke();
  } else if (kind === "bouncer") {
    cx.moveTo(x - s, y - s * 0.7);
    cx.lineTo(x - s * 0.1, y + s * 0.8);
    cx.lineTo(x + s, y - s * 0.7);
    cx.stroke();
  } else if (kind === "mage") {
    cx.moveTo(x, y - s);
    cx.quadraticCurveTo(x, y, x + s, y);
    cx.quadraticCurveTo(x, y, x, y + s);
    cx.quadraticCurveTo(x, y, x - s, y);
    cx.quadraticCurveTo(x, y, x, y - s);
    cx.closePath();
    cx.fill();
  } else if (kind === "anvil") {
    cx.moveTo(x - s, y - s * 0.6);
    cx.lineTo(x + s, y - s * 0.6);
    cx.lineTo(x + s * 0.5, y + s * 0.1);
    cx.lineTo(x + s * 0.5, y + s * 0.8);
    cx.lineTo(x - s * 0.5, y + s * 0.8);
    cx.lineTo(x - s * 0.5, y + s * 0.1);
    cx.closePath();
    cx.stroke();
  } else if (kind === "vampire") {
    cx.moveTo(x - s * 0.8, y - s * 0.6);
    cx.lineTo(x - s * 0.35, y + s * 0.8);
    cx.lineTo(x + s * 0.05, y - s * 0.6);
    cx.moveTo(x + s * 0.1, y - s * 0.6);
    cx.lineTo(x + s * 0.55, y + s * 0.8);
    cx.lineTo(x + s * 0.95, y - s * 0.6);
    cx.stroke();
  } else if (kind === "spinner") {
    cx.arc(x, y, s * 0.35, 0, 7);
    cx.moveTo(x, y - s * 0.35);
    cx.lineTo(x, y - s);
    cx.moveTo(x + s * 0.3, y + s * 0.18);
    cx.lineTo(x + s * 0.87, y + s * 0.5);
    cx.moveTo(x - s * 0.3, y + s * 0.18);
    cx.lineTo(x - s * 0.87, y + s * 0.5);
    cx.stroke();
  } else if (kind === "chain") {
    cx.moveTo(x + s * 0.3, y - s);
    cx.lineTo(x - s * 0.5, y + s * 0.1);
    cx.lineTo(x + s * 0.1, y + s * 0.1);
    cx.lineTo(x - s * 0.3, y + s);
    cx.stroke();
  } else if (kind === "gravity") {
    cx.arc(x, y, s * 0.25, 0, 7);
    cx.fill();
    cx.beginPath();
    cx.arc(x, y, s * 0.75, 0, 7);
    cx.stroke();
    cx.beginPath();
    cx.arc(x, y, s * 1.15, 0.4, 5.6);
    cx.stroke();
  } else if (kind === "rally") {
    cx.moveTo(x - s * 0.6, y + s);
    cx.lineTo(x - s * 0.6, y - s);
    cx.lineTo(x + s * 0.8, y - s * 0.45);
    cx.lineTo(x - s * 0.6, y + s * 0.1);
    cx.stroke();
  } else if (kind === "phase") {
    cx.setLineDash([3, 3]);
    cx.arc(x, y, s * 0.85, 0, 7);
    cx.stroke();
    cx.setLineDash([]);
  } else if (kind === "phoenix") {
    cx.moveTo(x, y + s);
    cx.quadraticCurveTo(x - s * 1.1, y, x - s * 0.6, y - s);
    cx.moveTo(x, y + s);
    cx.quadraticCurveTo(x + s * 1.1, y, x + s * 0.6, y - s);
    cx.moveTo(x, y + s);
    cx.lineTo(x, y - s * 0.5);
    cx.stroke();
  } else if (kind === "titan") {
    for (let i = 0; i < 6; i++) {
      const an = (i / 6) * 6.283 + 0.5236;
      cx[i ? "lineTo" : "moveTo"](x + Math.cos(an) * s, y + Math.sin(an) * s);
    }
    cx.closePath();
    cx.stroke();
  } else if (kind === "singularity") {
    cx.arc(x, y, s * 0.3, 0, 7);
    cx.fill();
    cx.beginPath();
    cx.ellipse(x, y, s * 1.1, s * 0.45, 0.6, 0, 7);
    cx.stroke();
  } else if (kind === "splitter") {
    cx.moveTo(x, y + s);
    cx.lineTo(x, y);
    cx.moveTo(x, y);
    cx.lineTo(x - s, y - s);
    cx.moveTo(x, y);
    cx.lineTo(x + s, y - s);
    cx.moveTo(x - s, y - s * 0.2);
    cx.lineTo(x - s, y - s);
    cx.lineTo(x - s * 0.2, y - s);
    cx.moveTo(x + s, y - s * 0.2);
    cx.lineTo(x + s, y - s);
    cx.lineTo(x + s * 0.2, y - s);
    cx.stroke();
  } else {
    cx.fillText(kind.slice(0, 1).toUpperCase(), x, y + s * 0.4);
  }
  cx.restore();
}
