// settings.js: The Feel panel (press S): builds the sliders, shows the numbers, Reset / + gold /
// Defaults.
import { audioOn, play } from "./audio.js";
import { restart } from "./battle.js";
import { jumpToBoss } from "./boss.js";
import { P, savePrefs } from "./save.js";
import { board } from "./state/board.js";
import { run } from "./state/run.js";
import { S } from "./tuning.js";

const box = document.getElementById("sliders");
export function showNums() {
  S.forEach((s) => {
    document.getElementById("v_" + s[0]).textContent = P[s[0]];
  });
  document.getElementById("nums").textContent = S.map((s) => s[0] + ": " + P[s[0]]).join("\n");
  savePrefs();
}

export function initFeelPanel() {
  box.innerHTML = S.map(
    (s) =>
      `<label for="s_${s[0]}">${s[1]} <b id="v_${s[0]}"></b></label>` +
      `<input type="range" id="s_${s[0]}" min="${s[2]}" max="${s[3]}" step="${s[4]}">`,
  ).join("");
  S.forEach((s) => {
    const el = document.getElementById("s_" + s[0]);
    el.value = P[s[0]];
    el.addEventListener("input", () => {
      P[s[0]] = +el.value;
      showNums();
      if (s[0] === "size")
        board.pucks.forEach((p) => {
          if (!p.striker) p.r = P.size * p.scale;
        });
      if (s[0] === "strikerSize") board.striker.r = P.strikerSize * (run.up.big ? 1.35 : 1);
      if (s[0] === "count") restart();
    });
  });
  showNums();

  addEventListener("keydown", (e) => {
    const kk = (e.key || "").toLowerCase();
    if (
      kk === "b" &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      !/input|textarea/i.test((e.target && e.target.tagName) || "")
    ) {
      jumpToBoss();
      return;
    }
    if (
      kk === "s" &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      !/input|textarea/i.test((e.target && e.target.tagName) || "")
    )
      document.body.classList.toggle("showpanel");
  }); // the Feel panel is hidden on desktop now; press S to bring it back
}

export function initPanelButtons() {
  document.getElementById("restart").onclick = () => {
    restart();
  };
  document.getElementById("addgold").onclick = () => {
    audioOn();
    run.gold += P.turnGold;
    play("buy", 0.6);
  };
  document.getElementById("defaults").onclick = () => {
    S.forEach((s) => {
      P[s[0]] = s[5];
      document.getElementById("s_" + s[0]).value = s[5];
    });
    showNums();
    restart();
  };
}
