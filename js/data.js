// data.js: Fixed game data: unit colours and kinds, tiers and shop odds, heroes, upgrades and unit
// descriptions.

const GLOW = {
  "#3fd0b0": "#2bffcf",
  "#f0b040": "#ffb21e",
  "#e86a8a": "#ff3d8b",
  "#9b7bff": "#a98bff",
  "#7fd4ff": "#4fd1ff",
  "#c9d3df": "#eaf4ff",
  "#7be07b": "#6bff7b",
  "#b0344c": "#ff2a55",
  "#e8743b": "#ff7a2b",
};
export function nc(c) {
  return GLOW[c] || c;
} // glow colours for drawing; units are keyed by the base colours
export const COLS = [
  "#3fd0b0",
  "#f0b040",
  "#e86a8a",
  "#9b7bff",
  "#7fd4ff",
  "#c9d3df",
  "#7be07b",
  "#e8743b",
  "#ff4d4d",
  "#4dffb8",
  "#ffe14d",
  "#b44dff",
  "#9aa6b2",
  "#c0003c",
  "#ff8c1a",
  "#4da6ff",
  "#6b4dff",
  "#ffb3e6",
  "#d9d9ff",
  "#ff5e00",
  "#c8a165",
  "#00d0ff",
];
export const KIND = [
  "",
  "",
  "",
  "magnet",
  "archer",
  "shield",
  "comeback",
  "splitter",
  "bomb",
  "healer",
  "bouncer",
  "mage",
  "anvil",
  "vampire",
  "spinner",
  "chain",
  "gravity",
  "rally",
  "phase",
  "phoenix",
  "titan",
  "singularity",
  // silver = Shield (survives one hit), green = Comeback (returns once, weaker, elsewhere) //
  // colour
  // = unit; purple = Magnet (pulls toward enemies from the start), sky = Archer (shoots arrows)
];
export const TIERS = [
  [0, 1, 2],
  [3, 4, 7],
  [5, 6, 8, 9, 10],
  [11, 12, 13, 14],
  [15, 16, 17, 18],
  [19, 20, 21],
];
export const TIER_COL = ["#2bffcf", "#ffd24a", "#ff3d8b", "#a98bff", "#4fd1ff", "#ff7a2b"];
export const TIER_W = [
  [1, 1, 1],
  [1, 1, 1],
  [0.5, 1, 1, 1, 1],
  [1, 1, 1, 1],
  [1, 1, 1, 1],
  [1, 1, 1],
];
export const ODDS = [
  [100],
  [60, 40],
  [30, 35, 35],
  [15, 25, 30, 30],
  [8, 15, 25, 27, 25],
  [5, 10, 20, 25, 20, 20],
];
export const MONO_F = "ui-monospace,Menlo,Consolas,monospace";
export const HEROES = [
  ["hero_banker", "Banker", "Start with +3 gold and earn +1 extra gold every round."],
  [
    "hero_sharp",
    "Sharpshooter",
    "Your first shot each round is free, and your aim line shows where you'll bounce.",
  ],
  ["hero_collector", "Collector", "Your team can hold 2 more pucks."],
  ["hero_brawler", "Brawler", "Every puck of yours starts each fight with +2 health."],
  ["hero_scout", "Scout", "The shop starts with tier 2 already open."],
];
export const UPS = [
  ["sight", "Aim sight", "Your aim line also shows which way the first puck you hit will go."],
  ["stay", "Stay put", "Your puck stays where it stops instead of popping home."],
  [
    "matchmaker",
    "Matchmaker",
    "Every merge you make in the shop pays you 1 gold, whether the " +
      "pucks are on the board or already in your team.",
  ],
  ["big", "Big puck", "Your puck is 35% bigger, easier to hit things with."],
  ["thrifty", "Thrifty", "Your first shot each round is free."],
  ["reach", "Power shot", "Every shot is stronger, short pulls included."],
];
export const KIND_INFO = {
  plain: ["Plain", "No ability. Good for merging up."],
  magnet: ["Magnet", "Pulls toward enemies as soon as the fight starts."],
  archer: ["Archer", "Shoots arrows at the nearest enemy."],
  shield: ["Shield", "Survives one hit."],
  comeback: ["Comeback", "Returns once, at half health, somewhere else."],
  splitter: ["Splitter", "Splits into two smaller pucks when it dies."],
  bomb: ["Bomb", "Explodes on death: 4 damage and a shove to everything near it."],
  healer: ["Healer", "Heals +1 health to allies it touches every second."],
  bouncer: ["Bouncer", "Doesn't die on contact: takes 1, deals 2."],
  mage: ["Mage", "Gets +1 size after every fight it survives (max 6)."],
  anvil: ["Anvil", "Three times as heavy, extra health, shoves pucks aside."],
  vampire: ["Vampire", "Heals half of the damage it deals."],
  spinner: ["Spinner", "Blade ring: 1 damage to touching enemies every half second."],
  chain: ["Chain", "Zaps the nearest enemy for 2 every couple of seconds."],
  gravity: ["Gravity well", "Pulls nearby enemies toward it."],
  rally: ["Rally", "Every ally starts the fight with +2 health."],
  phase: ["Phase", "Passes through the first enemy it touches."],
  phoenix: ["Phoenix", "Returns once at full health."],
  titan: ["Titan", "A giant puck that takes half damage."],
  singularity: ["Singularity", "Pulls everything toward it; big explosion on death."],
};
export const MAXSIZE = 4;
