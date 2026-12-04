// newrun.js: Starts a fresh run from the title screen: a new shop and the hero pick. Used by the
// title tap and by the first-run coach.
import { play } from "./audio.js";
import { restart } from "./battle.js";
import { HEROES } from "./data.js";
import { P } from "./save.js";
import { juice } from "./state/juice.js";
import { run } from "./state/run.js";

export function startRun() {
  restart();
  const hp = HEROES.slice();
  run.offer = [];
  while (run.offer.length < 3 && hp.length)
    run.offer.push(hp.splice(Math.floor(Math.random() * hp.length), 1)[0]);
  run.offerTitle = "CHOOSE YOUR HERO";
  run.offerSub = "for this run";
  run.shopSub = "Round 1/" + P.finalRound;
  run.phase = "upgrade";
  run.upT = 0;
  juice.banner = "";
  play("popIn", 1);
}
