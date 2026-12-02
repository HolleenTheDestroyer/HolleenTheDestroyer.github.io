// save.js: Saved data: the Feel numbers (P) and the CRT strength, kept in the browser's local
// storage.
import { S } from "./tuning.js";

export const P = loadSaved("slingP");

// --- saved data: the Feel numbers and the CRT strength live in the browser's local storage
function loadSaved(key) {
  let v = {};
  try {
    v = JSON.parse(localStorage.getItem(key) || "{}");
  } catch (e) {}
  return v;
}
export function savePrefs() {
  try {
    localStorage.setItem("slingP", JSON.stringify(P));
  } catch (e) {}
}
export function loadCrtAmt(d) {
  try {
    const v = parseFloat(localStorage.getItem("crtAmt"));
    if (v >= 0 && v <= 1) return v;
  } catch (e) {}
  return d;
}
export function saveCrtAmt(v) {
  try {
    localStorage.setItem("crtAmt", String(v));
  } catch (e) {}
}

export function applySavedDefaults() {
  S.forEach((s) => {
    if (typeof P[s[0]] !== "number") P[s[0]] = s[5];
  });
  if (P._v !== 2) {
    P.friction = 0.5;
    P._v = 2;
  }
  if (P._v7 !== 1) {
    P.enemyAccel = 0.12;
    P._v7 = 1;
  } // 2026-12-01: retuned for the fixed tall board
  if (P._v6 !== 1) {
    P.enemyGrow = 1.6;
    P.enemyAccel = 0.1;
    P._v6 = 1;
  } // 2026-12-01: tuned from 100-run sims (team comes back after battles)
  if (P._v5 !== 1) {
    P.strikerReset = 25;
    P._v5 = 1;
  }
  if (P._v4 !== 1) {
    P.pullSpeed = 250;
    P._v4 = 1;
  }
  if (P._v3 !== 1) {
    P.startGold = 15;
    P.turnGold = 8;
    P.shotCost = 1;
    P._v3 = 1;
  }
  if (P._v9 !== 1) {
    P.enemyAccel = 0.08;
    P._v9 = 1;
  }
  if (P._v10 !== 1) {
    P.musicVol = 0;
    P._v10 = 1;
  }
  if (P._v12 !== 1) {
    P.musicVol = 0.3;
    P._v12 = 1;
  }
  if (P._v11 !== 1) {
    P.enemyGrow = 1.1;
    P.enemyAccel = 0.06;
    P._v11 = 1;
  }
}
