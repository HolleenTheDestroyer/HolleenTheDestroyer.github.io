// audio.js: All sounds, made on the fly with Web Audio (no sound files), and the music fader.
import { P } from "./save.js";
import { run } from "./state/run.js";
import { sound } from "./state/sound.js";

let musOn = false;
let master = null;
let nbuf = null;

// --- sounds (Cute & Cozy packs)
const SFX = {
  grab: "Object_Pick_Up",
  fling: "Tool_Swing",
  hit: "Stone_Hit",
  wall: "Place_Wood",
  merge: "Crop_Harvest_Pop",
  buy: "Purchase",
  no: "Error",
  popOut: "Clicked_Out",
  popIn: "Clicked_In",
  die0: "Duck",
  die1: "Chick",
  die2: "Pig",
  die3: "Cow",
  die4: "Horse",
  die5: "Sheep",
  die6: "Dog",
  shieldBreak: "Object_Break",
};
const buf = {};
// Music: Ansimuz "Action Music Pack 1" (free for personal and commercial use, credit appreciated)
const MUS = {
    menu: "music/nesquence.ogg",
    battle: "music/battle_encounter.ogg",
  },
  musEl = {};
let musNow = "",
  musVol = {};
function musWant() {
  return run.phase === "aim" || run.phase === "fight"
    ? "battle"
    : run.phase === "result"
      ? ""
      : "menu";
}
export function musTick(dt) {
  if (!musOn) return;
  const want = musWant();
  for (const k in MUS) {
    if (!musEl[k]) {
      const a = new Audio(MUS[k]);
      a.loop = true;
      a.preload = "auto";
      musEl[k] = a;
      musVol[k] = 0;
    }
    const a = musEl[k],
      tgt = (k === want && !sound.muted ? 1 : 0) * P.musicVol,
      cur = musVol[k],
      step = dt * (k === want ? 0.8 : 1.4); // fade in about 1.2 s, out faster
    musVol[k] = cur < tgt ? Math.min(tgt, cur + step * 0.5) : Math.max(tgt, cur - step * 0.5);
    a.volume = Math.max(0, Math.min(1, musVol[k]));
    if (musVol[k] > 0.001 && a.paused) {
      const pr = a.play();
      if (pr && pr.catch) pr.catch(() => {});
    } else if (musVol[k] <= 0.001 && !a.paused && k !== want) a.pause();
  }
}
export function audioOn() {
  musOn = true;
  if (sound.ac) return;
  sound.ac = new (window.AudioContext || window.webkitAudioContext)();
  master = sound.ac.createGain();
  master.gain.value = P.volume;
  const comp = sound.ac.createDynamicsCompressor();
  master.connect(comp);
  comp.connect(sound.ac.destination);
  nbuf = sound.ac.createBuffer(1, sound.ac.sampleRate * 0.6, sound.ac.sampleRate);
  const d = nbuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
// synthesized sound: every effect is a short tone or noise burst, no sample files
export function tone(type, f0, f1, dur, vol, delay) {
  delay = delay || 0;
  const t = sound.ac.currentTime + delay,
    o = sound.ac.createOscillator(),
    g = sound.ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.03);
}
export function noise(dur, vol, f0, f1, delay) {
  delay = delay || 0;
  const t = sound.ac.currentTime + delay,
    s = sound.ac.createBufferSource(),
    f = sound.ac.createBiquadFilter(),
    g = sound.ac.createGain();
  s.buffer = nbuf;
  f.type = "bandpass";
  f.Q.value = 1.2;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f);
  f.connect(g);
  g.connect(master);
  s.start(t);
  s.stop(t + dur + 0.03);
}
export const PENTA = [0, 2, 4, 7, 9, 12];
export function play(k, vol, rate) {
  if (!sound.ac || P.volume <= 0 || sound.muted) return;
  vol = vol === undefined ? 1 : vol;
  rate = rate || 1;
  master.gain.value = P.volume;
  if (k === "grab") tone("sine", 300, 560, 0.07, 0.16 * vol);
  else if (k === "fling") {
    noise(0.22, 0.22 * vol, 2600, 380);
    tone("sawtooth", 220, 70, 0.16, 0.06 * vol);
  } else if (k === "hit") {
    const f = 130 + vol * 150;
    tone("sine", f, 45, 0.14, 0.35 * vol + 0.05);
    noise(0.05, 0.12 * vol, 3000, 900);
  } else if (k === "wall") tone("square", 440, 260, 0.04, 0.07 * vol);
  else if (k === "merge") {
    const b = 392 * rate;
    [0, 1, 2].forEach((i, n) =>
      tone(
        "triangle",
        b * Math.pow(2, PENTA[(2 * i) % 6] / 12),
        b * Math.pow(2, PENTA[(2 * i) % 6] / 12),
        0.13,
        0.16,
        n * 0.06,
      ),
    );
  } else if (k === "buy") {
    tone("triangle", 520, 520, 0.1, 0.18);
    tone("triangle", 780, 780, 0.14, 0.18, 0.07);
  } else if (k === "no") {
    tone("sawtooth", 150, 80, 0.2, 0.14);
  } else if (k === "popOut") tone("sine", 760, 200, 0.1, 0.14 * vol);
  else if (k === "popIn") tone("sine", 200, 760, 0.13, 0.14 * vol);
  else if (k === "shieldBreak") {
    noise(0.25, 0.3, 5000, 900);
    tone("triangle", 1300, 260, 0.22, 0.12);
  } else if (k === "pop") {
    tone("sine", 380 * rate, 880 * rate, 0.09, 0.22 * vol);
    tone("triangle", 1200 * rate, 1200 * rate, 0.025, 0.06 * vol);
  } else if (k === "swoosh") {
    noise(0.42, 0.3, 300, 4200);
    tone("sine", 120, 420, 0.3, 0.07);
  } else if (k === "zap") {
    tone("sawtooth", 900, 120, 0.12, 0.14);
    noise(0.1, 0.12, 3500, 500);
  } else if (k === "boom") {
    noise(0.5, 0.4, 900, 60);
    tone("sine", 110, 28, 0.45, 0.4);
  } else if (k === "split") {
    tone("sawtooth", 520, 200, 0.09, 0.12);
    tone("square", 700, 1100, 0.1, 0.09, 0.05);
    tone("square", 760, 1200, 0.1, 0.09, 0.1);
  } else if (k.indexOf("die") === 0) {
    const n = +k.slice(3) || 0,
      b = [262, 330, 392, 494, 587, 698, 784][n % 7];
    tone("square", b * 1.6, b * 0.5, 0.17, 0.1 * vol);
    noise(0.08, 0.1 * vol, 2400, 600);
  }
}
