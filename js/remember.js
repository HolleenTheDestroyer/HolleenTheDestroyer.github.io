// remember.js: remembers that the player has seen the practice round, in this browser's own storage.
// Wrapped in try/catch so a browser that blocks storage cannot break the game.
const KEY = "slingCoachSeen";

export function practiceSeen() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch (e) {
    return false;
  }
}
export function practiceRemember() {
  try {
    localStorage.setItem(KEY, "1");
  } catch (e) {}
}
