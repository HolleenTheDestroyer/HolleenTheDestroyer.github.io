// tutorial.js: The "How to play" button on the title screen and its short tutorial pages.
import { play } from "./audio.js";
import { MAXSIZE } from "./data.js";
import { P } from "./save.js";
import { climbCost } from "./shop.js";
import { run } from "./state/run.js";
import { H, W, cx } from "./view.js";

const MONO = "ui-monospace,Menlo,Consolas,monospace";
const PANEL = { x: 16, y: 56, w: 388, h: 648 };
const PIC = { x: PANEL.x + 22, y: PANEL.y + 68, w: PANEL.w - 44, h: 160 };
const BTN_Y = PANEL.y + PANEL.h - 58;

// the tutorial's own state: open or not, which page
const tut = { open: false, page: 0 };

// the button under "Click to play" on the title screen
export function howToRect() {
  return { x: W / 2 - 120, y: 512, w: 240, h: 48 };
}
export function tutOn() {
  return tut.open;
}

// every fact here is read from the game's own numbers (save.js, shop.js, data.js)
function shopLines() {
  const out = [
    "Roll " + P.rerollCost + "g: fresh pucks in the shop.",
    "Freeze: tap it, then a puck, to keep it for next round.",
    "Del " + P.deleteCost + "g: tap it, then a puck, to remove it.",
    "Tier " + climbCost() + "g: open the next tier right away.",
  ];
  return out;
}
export function tutPages() {
  return [
    {
      title: "SLING TO BUY",
      pic: 0,
      lines: [
        "Drag back from your white puck, then let go to sling it.",
        "Hit a coloured puck to buy it for your team.",
        "A small puck costs " + P.price + " gold. Bigger ones cost more.",
        "A shot costs " + P.shotCost + " gold. You start with " + P.startGold + ".",
        "Your team can hold " + P.teamCap + " pucks.",
      ],
    },
    {
      title: "MERGE SAME COLOURS",
      pic: 1,
      lines: [
        "Two pucks of the same colour merge into one bigger puck.",
        "Bigger pucks have more health and hit harder.",
        "The biggest size is " + MAXSIZE + ".",
        "In the shop: tap a bench puck to sell it for 1 gold,",
        "or drag it onto the same colour to merge.",
      ],
    },
    {
      title: "FIGHT",
      pic: 2,
      lines: [
        "Fight starts the battle. Your team waits in a line at the bottom.",
        "Tap or click where your team should go.",
        "Your pucks launch one at a time. Bigger beats smaller.",
        "The fight also starts by itself when you can't buy anything else.",
      ],
    },
    {
      title: "ROUNDS AND GOLD",
      pic: 3,
      lines: [
        "Win a round and you get " + P.turnGold + " gold.",
        "Every 3rd round you pick one upgrade.",
        "New shop tiers open as you go: tier 2 from round 3,",
        "then one more every 2 rounds.",
        "Lose a round and the run is over.",
      ],
    },
    { title: "SHOP BUTTONS", pic: 4, lines: shopLines() },
    {
      title: "THE BOSS",
      pic: 5,
      lines: [
        "Round " + P.finalRound + " is the boss: one big armoured puck.",
        "It slams your team every few seconds.",
        "Hit its glowing weak spot: double damage, and your puck survives.",
        "Anywhere else it takes only a third, and your puck pops.",
        "Beat the boss to win the run.",
      ],
    },
  ];
}

function btnRects(n) {
  const h = 44,
    y = BTN_Y,
    last = tut.page >= n - 1;
  return [
    { id: "close", label: "Close", x: PANEL.x + 16, y, w: 92, h },
    { id: "back", label: "Back", x: PANEL.x + 120, y, w: 92, h },
    { id: "next", label: last ? "Done" : "Next", x: PANEL.x + PANEL.w - 16 - 116, y, w: 116, h },
  ];
}

export function openTutorial() {
  tut.open = true;
  tut.page = 0;
  play("popIn", 0.8);
}
export function tutNext() {
  const n = tutPages().length;
  if (tut.page >= n - 1) {
    tutClose();
    return;
  }
  tut.page++;
  play("grab", 0.5);
}
export function tutBack() {
  if (tut.page <= 0) return;
  tut.page--;
  play("grab", 0.5);
}
export function tutClose() {
  if (!tut.open) return;
  tut.open = false;
  tut.page = 0;
  play("popOut", 0.8);
}

// keyboard while the tutorial is open: Escape closes, Left/Right move, Space goes on
export function tutKey(e) {
  if (!tut.open) return false;
  if (e.key === "Escape") tutClose();
  else if (e.key === "ArrowLeft") tutBack();
  else if (e.key === "ArrowRight" || e.key === " " || e.code === "Space") tutNext();
  try {
    e.preventDefault();
  } catch (er) {}
  return true;
}

function inside(b, p) {
  return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
}
// called from input.js on every tap while the tutorial is open; always swallows the tap
export function tutTap(p) {
  if (!tut.open) return false;
  const n = tutPages().length;
  for (const b of btnRects(n)) {
    if (!inside(b, p)) continue;
    if (b.id === "close") tutClose();
    else if (b.id === "back") tutBack();
    else if (b.id === "next") tutNext();
    return true;
  }
  return true;
}

function puck(x, y, r, col, glow) {
  cx.save();
  cx.shadowColor = glow || col;
  cx.shadowBlur = 14;
  cx.beginPath();
  cx.arc(x, y, r, 0, 7);
  cx.fillStyle = "#07060d";
  cx.fill();
  cx.globalAlpha = 0.32;
  cx.fillStyle = col;
  cx.fill();
  cx.globalAlpha = 1;
  cx.lineWidth = 3;
  cx.strokeStyle = col;
  cx.stroke();
  cx.restore();
}
function dash(x1, y1, x2, y2, col) {
  cx.save();
  cx.strokeStyle = col || "rgba(240,176,64,.7)";
  cx.lineWidth = 2;
  cx.setLineDash([6, 7]);
  cx.beginPath();
  cx.moveTo(x1, y1);
  cx.lineTo(x2, y2);
  cx.stroke();
  cx.restore();
}

// one small drawn picture per page, in the game's own colours
function pic(i) {
  const cxp = PIC.x + PIC.w / 2,
    cy = PIC.y + PIC.h / 2;
  cx.save();
  cx.beginPath();
  cx.roundRect(PIC.x, PIC.y, PIC.w, PIC.h, 8);
  cx.fillStyle = "rgba(255,255,255,.025)";
  cx.fill();
  cx.strokeStyle = "rgba(43,255,207,.16)";
  cx.lineWidth = 1;
  cx.stroke();
  cx.textAlign = "center";
  if (i === 0) {
    puck(PIC.x + 62, PIC.y + 116, 21, "#f4f1ff");
    dash(PIC.x + 78, PIC.y + 100, PIC.x + 222, PIC.y + 58);
    puck(PIC.x + 248, PIC.y + 52, 23, "#3fd0b0", "#2bffcf");
    cx.fillStyle = "#f0c860";
    cx.font = "800 16px " + MONO;
    cx.fillText(P.price + "g", PIC.x + 248, PIC.y + 100);
  } else if (i === 1) {
    puck(PIC.x + 54, PIC.y + 58, 16, "#f0b040", "#ffb21e");
    puck(PIC.x + 54, PIC.y + 112, 16, "#f0b040", "#ffb21e");
    dash(PIC.x + 76, PIC.y + 85, PIC.x + 166, PIC.y + 85);
    puck(PIC.x + 226, PIC.y + 85, 34, "#f0b040", "#ffb21e");
    cx.fillStyle = "#ffe08a";
    cx.font = "800 15px " + MONO;
    cx.fillText("bigger", PIC.x + 226, PIC.y + 148);
  } else if (i === 2) {
    puck(PIC.x + 120, PIC.y + 30, 17, "#ff2b2b", "#ff2a55");
    puck(PIC.x + 226, PIC.y + 34, 15, "#ff2b2b", "#ff2a55");
    dash(PIC.x + 110, PIC.y + 120, PIC.x + 120, PIC.y + 58);
    dash(PIC.x + 190, PIC.y + 120, PIC.x + 218, PIC.y + 60);
    puck(PIC.x + 84, PIC.y + 132, 13, "#3fd0b0", "#2bffcf");
    puck(PIC.x + 146, PIC.y + 132, 13, "#9b7bff", "#a98bff");
    puck(PIC.x + 208, PIC.y + 132, 13, "#e86a8a", "#ff3d8b");
  } else if (i === 3) {
    for (let k = 0; k < 12; k++) {
      const x = PIC.x + 26 + (k % 6) * 58,
        y = PIC.y + 40 + Math.floor(k / 6) * 40,
        boss = k === P.finalRound - 1;
      cx.beginPath();
      cx.arc(x, y, boss ? 13 : 8, 0, 7);
      cx.fillStyle = boss ? "#ff2a55" : "rgba(43,255,207,.28)";
      cx.shadowColor = boss ? "#ff2a55" : "#2bffcf";
      cx.shadowBlur = boss ? 14 : 4;
      cx.fill();
      cx.shadowBlur = 0;
    }
    cx.fillStyle = "#f0c860";
    cx.font = "800 15px " + MONO;
    cx.fillText("win: +" + P.turnGold + " gold", cxp, PIC.y + 136);
  } else if (i === 4) {
    const labs = ["Roll", "Freeze", "Del", "Tier"],
      bw = (PIC.w - 20 - 3 * 6) / 4;
    labs.forEach((l, k) => {
      const x = PIC.x + 10 + k * (bw + 6);
      cx.beginPath();
      cx.roundRect(x, cy - 18, bw, 36, 7);
      cx.fillStyle = "rgba(255,255,255,.12)";
      cx.fill();
      cx.fillStyle = "#d8d4ea";
      cx.font = "700 11px " + MONO;
      cx.fillText(l, x + bw / 2, cy + 4);
    });
    cx.fillStyle = "#8fd9c8";
    cx.font = "600 12px " + MONO;
    cx.fillText("the shop button row", cxp, PIC.y + 140);
  } else {
    puck(cxp, PIC.y + 62, 42, "#b0344c", "#ff2a55");
    cx.beginPath();
    cx.arc(cxp + 42, PIC.y + 62, 8, 0, 7);
    cx.fillStyle = "#ffe08a";
    cx.shadowColor = "#ffd24a";
    cx.shadowBlur = 16;
    cx.fill();
    cx.shadowBlur = 0;
    cx.fillStyle = "#ffd24a";
    cx.font = "700 11px " + MONO;
    cx.fillText("weak spot", cxp, PIC.y + 124);
    puck(cxp - 46, PIC.y + 148, 10, "#3fd0b0", "#2bffcf");
    puck(cxp, PIC.y + 148, 10, "#9b7bff", "#a98bff");
    puck(cxp + 46, PIC.y + 148, 10, "#e86a8a", "#ff3d8b");
  }
  cx.restore();
}

function wrapLines(text, maxW) {
  const out = [];
  let cur = "";
  for (const w of String(text).split(/\s+/)) {
    const t = cur ? cur + " " + w : w;
    if (cx.measureText(t).width > maxW && cur) {
      out.push(cur);
      cur = w;
    } else cur = t;
  }
  if (cur) out.push(cur);
  return out;
}
// fit the page's text in the space above the buttons, shrinking the font if it needs to
function body(lines, y0, maxH) {
  const maxW = PANEL.w - 56;
  for (let size = 17; size >= 13; size--) {
    cx.font = "600 " + size + "px " + MONO;
    const wrapped = [];
    for (const l of lines) wrapped.push(...wrapLines(l, maxW));
    const lh = Math.round(size * 1.55);
    if (wrapped.length * lh <= maxH || size === 13)
      return { wrapped, size, lh, y0, maxW: maxW };
  }
  return { wrapped: [], size: 17, lh: 26, y0, maxW };
}

function drawBtn(b, col, on) {
  cx.beginPath();
  cx.roundRect(b.x, b.y, b.w, b.h, 9);
  cx.fillStyle = on ? col : "rgba(255,255,255,.08)";
  cx.fill();
  cx.strokeStyle = on ? col : "rgba(255,255,255,.14)";
  cx.lineWidth = 1.5;
  cx.stroke();
  cx.fillStyle = on ? "#10222a" : "#6f6a86";
  cx.font = "800 15px " + MONO;
  cx.textAlign = "center";
  cx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 5);
}

function drawHowTo() {
  const b = howToRect(),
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
  cx.font = "800 17px " + MONO;
  cx.textAlign = "center";
  cx.fillText("How to play", W / 2, b.y + b.h / 2 + 6);
  cx.restore();
}

export function drawTutorial() {
  if (run.phase !== "title") return;
  if (!tut.open) {
    drawHowTo();
    return;
  }
  const pages = tutPages(),
    n = pages.length,
    pg = pages[Math.min(tut.page, n - 1)];
  cx.save();
  cx.textAlign = "left";
  cx.fillStyle = "#07060d";
  cx.fillRect(0, 0, W, H);
  cx.shadowColor = "#2bffcf";
  cx.shadowBlur = 18;
  cx.fillStyle = "rgba(10,9,22,.98)";
  cx.strokeStyle = "#2bffcf";
  cx.lineWidth = 2;
  cx.beginPath();
  cx.roundRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h, 12);
  cx.fill();
  cx.stroke();
  cx.shadowBlur = 0;
  cx.textAlign = "center";
  cx.fillStyle = "#fff";
  cx.font = "800 21px " + MONO;
  try { cx.letterSpacing = "3px"; } catch (e) {}
  cx.fillText(pg.title, W / 2, PANEL.y + 34);
  try { cx.letterSpacing = "0px"; } catch (e) {}
  cx.fillStyle = "#8fd9c8";
  cx.font = "600 12px " + MONO;
  cx.fillText("page " + (tut.page + 1) + " of " + n, W / 2, PANEL.y + 54);
  pic(pg.pic);
  const bt = body(pg.lines, PIC.y + PIC.h + 34, BTN_Y - 26 - (PIC.y + PIC.h + 34));
  cx.font = "600 " + bt.size + "px " + MONO;
  cx.fillStyle = "#e6e2f6";
  cx.textAlign = "left";
  bt.wrapped.forEach((l, i) => cx.fillText(l, PANEL.x + 28, bt.y0 + i * bt.lh));
  for (let k = 0; k < n; k++) {
    const x = W / 2 + (k - (n - 1) / 2) * 16;
    cx.beginPath();
    cx.arc(x, BTN_Y - 34, 3.5, 0, 7);
    cx.fillStyle = k === tut.page ? "#2bffcf" : "rgba(255,255,255,.22)";
    cx.fill();
  }
  for (const b of btnRects(n)) {
    const on = b.id !== "back" || tut.page > 0;
    drawBtn(b, b.id === "close" ? "#ff8a8a" : b.id === "back" ? "#d8d4ea" : "#9fe8ff", on);
  }
  cx.restore();
}
