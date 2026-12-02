// view.js: The board size (420x760), the launch line, where your puck waits, and fitting the board
// to the window.
import { view } from "./state/view.js";

export const cv = document.getElementById("c"),
  cx = cv.getContext("2d");
export const W = 420,
  H = 760;
export const LINE_H = 110;
export const OUT_T = 0.16,
  IN_T = 0.24; // pop out / pop in times (s)              // your launch zone along the bottom
export function home() {
  return { x: W / 2, y: H - LINE_H / 2 };
}
export function fit() {
  view.dpr = window.devicePixelRatio || 1;
  const CW = cv.clientWidth,
    CH = cv.clientHeight;
  view.VS = Math.min(CW / W, CH / H);
  view.VX = (CW - W * view.VS) / 2;
  view.VY = (CH - H * view.VS) / 2;
  cv.width = CW * view.dpr;
  cv.height = CH * view.dpr;
}

export function initView() {
  new ResizeObserver(fit).observe(cv);
}
