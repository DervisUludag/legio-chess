// Unit test for Today's battle (src/lib/schedule.ts): the short's battle during its 24 h window, deterministic,
// no repeat on consecutive battle periods (every hour over two years, shorts included), stable pick keys inside a
// period, and the countdown target.   node --import ./scripts/ts-register.mjs scripts/daily-test.mjs
import { dailyBattle, normalBattle, phoenixToUtc, untilText, VIDEO_DAYS, DAILY_BATTLES } from "../src/lib/schedule.ts";

let fails = 0;
const ok = (c, m) => {
  if (!c) {
    fails++;
    console.log("FAIL", m);
  } else console.log("ok  ", m);
};
const H = 3600000;
// 1. video days
for (const [when, ep, slug] of VIDEO_DAYS) {
  const t = phoenixToUtc(when);
  ok(dailyBattle(t - 60000).preset.slug !== slug || dailyBattle(t - 60000).video === null, `${ep}: one minute before, not the short's window`);
  ok(dailyBattle(t).preset.slug === slug && dailyBattle(t).video?.episode === ep, `${ep}: from publish time, ${slug}`);
  ok(dailyBattle(t + 23.9 * H).preset.slug === slug, `${ep}: still the short's battle 23.9 h later`);
  ok(dailyBattle(t + 24 * H).video === null, `${ep}: back to the daily draw after 24 h`);
  ok(dailyBattle(t - 60000).endsAt === t, `${ep}: the countdown before it ends at the publish time`);
}
ok(phoenixToUtc("2026-12-29 12:00") === Date.UTC(2026, 11, 29, 19, 0), "Phoenix 12:00 = 19:00 UTC");
// 2. deterministic
const t0 = Date.UTC(2026, 11, 28, 10);
ok(JSON.stringify(dailyBattle(t0)) === JSON.stringify(dailyBattle(t0)), "the same moment gives the same battle");
// 3. no repeats over two years, hour by hour (periods change at midnight and at a short's start / end)
let prev = null;
let repeats = 0;
let keyChanges = 0;
const start = Date.UTC(2026, 11, 1);
for (let t = start; t < start + 730 * 24 * H; t += H) {
  const d = dailyBattle(t);
  if (prev && d.key !== prev.key) {
    keyChanges++;
    if (d.preset.slug === prev.preset.slug) {
      repeats++;
      if (repeats < 4) console.log("   repeat at", new Date(t).toISOString(), d.preset.slug);
    }
  }
  if (prev && d.key === prev.key) ok.quiet = (ok.quiet ?? true) && d.preset.slug === prev.preset.slug;
  prev = d;
}
ok(repeats === 0, `no battle repeats on consecutive periods over 730 days (${keyChanges} changes)`);
ok(ok.quiet !== false, "the battle never changes inside a period (same key = same battle)");
// 4. every battle shows up
const seen = new Set();
for (let day = 20000; day < 20000 + DAILY_BATTLES.length * 3; day++) seen.add(normalBattle(day).slug);
ok(seen.size === DAILY_BATTLES.length, `all ${DAILY_BATTLES.length} battles appear within ${DAILY_BATTLES.length * 3} days (${seen.size})`);
// 5. countdown text
ok(untilText(7.4 * H) === "7 h" && untilText(42 * 60000) === "42 min" && untilText(10000) === "1 min", "countdown text: 7 h · 42 min · 1 min");
console.log(fails ? `${fails} failed` : "Daily: all passed");
process.exit(fails ? 1 : 0);
