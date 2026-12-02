// mute.js: The speaker button in the top corner and the M key. Muting silences sounds and music;
// the choice is remembered in this browser.
import { sound } from "./state/sound.js";

const KEY = "sling_muted";
const ON = "M3 9v6h4l5 4V5L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z";
const CROSS =
  "M19 8l-1.4 1.4 2.6 2.6-2.6 2.6L19 16l2.6-2.6L24 16l-1.4-1.4-2.6-2.6 2.6-2.6L22 8l-2.6 2.6z";
const OFF = ON + CROSS;

function load() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch (e) {
    return false;
  }
}
function save() {
  try {
    localStorage.setItem(KEY, sound.muted ? "1" : "0");
  } catch (e) {
    // private window: the choice just isn't remembered
  }
}
function paint(btn) {
  btn.querySelector("path").setAttribute("d", sound.muted ? OFF : ON);
  btn.setAttribute("aria-pressed", String(sound.muted));
  btn.title = sound.muted ? "Sound off (M)" : "Sound on (M)";
}

export function initMute() {
  const btn = document.getElementById("mute");
  sound.muted = load();
  paint(btn);
  const toggle = () => {
    sound.muted = !sound.muted;
    save();
    paint(btn);
  };
  btn.addEventListener("click", toggle);
  btn.addEventListener("pointerdown", (e) => e.stopPropagation());
  addEventListener("keydown", (e) => {
    const typing = /input|textarea/i.test((e.target && e.target.tagName) || "");
    if ((e.key || "").toLowerCase() === "m" && !e.ctrlKey && !e.metaKey && !e.altKey && !typing)
      toggle();
  });
}
