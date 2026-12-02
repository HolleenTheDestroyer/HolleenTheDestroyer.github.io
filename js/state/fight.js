// state/fight.js: Battle timers and bookkeeping: storm, release timing, the result screen tally and
// recap.
export const fight = {
  skipping: false,
  stormT: 0,
  stormAcc: 0,
  tally: [],
  tallyT: 0,
  tallyDone: false,
  slowT: 0,
  rec: null,
  recap: [],
  aimT: 0,
  autoRel: false,
  pulling: false,
  resultT: 0,
};
