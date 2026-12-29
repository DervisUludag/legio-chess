// The Coach's pure rules (src/lib/coach.ts) and its line library: the classes by eval loss (NOTES.md thresholds),
// the priority, Quiet vs Chatty, never a repeated line in a game, 130 lines (10 per class, all different).
//   node --import ./scripts/ts-register.mjs scripts/coach-test.mjs
globalThis.localStorage ??= { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const { classify, pick, COACH_RULES } = await import("../src/lib/coach.ts");
const { COACH_LINES } = await import("../src/lib/coachLines.ts");
let n = 0;
const ok = (c, m) => {
  if (!c) throw new Error(`FAIL ${m}`);
  n++;
  console.log("ok ", m);
};
const M = 100000;
const c = (best, played, o = {}) => classify({ best, second: o.second ?? best - 10, played, isBest: o.isBest ?? best === played, gaveMaterial: o.gaveMaterial ?? false });
ok(c(40, 30) === "good", "loss 10 → good");
ok(c(40, 40 - COACH_RULES.good) === "good", "loss 30 → good");
ok(c(40, -20) === "inaccuracy", "loss 60 → inaccuracy");
ok(c(40, -100) === "mistake", "loss 140 → mistake");
ok(c(40, -300) === "blunder", "loss 340 → blunder");
ok(c(40, -M) === "blunder", "a mate allowed → blunder");
ok(c(M, 300) === "missedMate", "a mate there, not played → missedMate");
ok(c(120, 120, { second: 20, isBest: true }) === "great", "the best move, 2nd 100 cp worse → great");
ok(c(350, 350, { second: 100, isBest: true }) === "brilliant", "the only good move winning ≥ 300 → brilliant");
ok(c(60, 60, { second: -200, isBest: true, gaveMaterial: true }) === "brilliant", "the only good move, a sacrifice → brilliant");
ok(c(M, M, { second: 300, isBest: true, gaveMaterial: true }) === "brilliant", "a sacrifice into a forced mate → brilliant");
ok(c(M, M, { second: 300, isBest: true }) !== "brilliant", "just keeping a mate on is not brilliant");
ok(c(60, 60, { second: 50, isBest: true }) === "good", "best but not the only good move → good");

// priority and modes
const used = new Set();
const one = () => 0;
ok(pick(["capture", "blunder"], new Set(), "chatty", one).kind === "blunder", "a capture that blunders gets the blunder line");
ok(pick(["mate", "capture", "check", "great"], new Set(), "chatty", one).kind === "mate", "mate first");
ok(pick(["castle", "good"], new Set(), "quiet", one) === null, "Quiet: castle and good stay silent");
ok(pick(["brilliant"], new Set(), "quiet", one).kind === "brilliant", "Quiet: brilliant speaks");
ok(pick(["missedMate", "capture"], new Set(), "quiet", one).kind === "missedMate", "Quiet: missed mate speaks");
ok(pick(["good"], new Set(), "chatty", () => 0.9) === null && pick(["good"], new Set(), "chatty", () => 0.1)?.kind === "good", "Chatty: a plain good move about 1 in 3");
ok(pick(["blunder"], new Set(), "off", one) === null, "Off: silent");
const seen = new Set();
for (let i = 0; i < 10; i++) seen.add(pick(["blunder"], used, "chatty").line);
ok(seen.size === 10, "10 blunders in a game: 10 different lines");
ok(pick(["blunder"], used, "chatty") === null, "the 11th: silent (no repeats)");
ok(pick(["blunder", "capture"], used, "chatty").kind === "capture", "…or the next class that still has lines");

// the library
const classes = Object.keys(COACH_LINES);
const all = classes.flatMap((k) => COACH_LINES[k]);
ok(classes.length === 13 && classes.every((k) => COACH_LINES[k].length === 10), "13 classes × 10 lines");
ok(all.length === 130 && new Set(all).size === 130, "130 lines, all different");
ok(all.every((l) => l.length <= 70), "every line fits the bubble (≤ 70 characters)");
console.log(`Coach rules: all ${n} checks passed`);
