// Daily games in the app, end to end (CC / Derviş, 28 Dec 2026): two signed-in test users (A Dark, B Light) on the
// local Firebase Auth emulator + the local Worker and D1. A invites B from Friends (Live | Daily, 3 days), our
// notification sheet comes once, B accepts from the incoming sheet, White moves (the move waits for Send move),
// the other side sees "Your move" (live nudge), Home's Legion card shows "Your move: 1" and the short list, a late
// move turns red, a second invite to the same friend shows the pair limit, draw offer and accept, the offline strip
// and the calm "needs the internet" states (Play still works), the iPhone hint in the sheet, 360 px and desktop.
// Needs: firebase auth emulator (9099), npm run rooms:auth (8787), npm run build:emulator + preview on 4173.
//   OUT=… node scripts/daily-e2e.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/daily/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
let passed = 0;
const ok = (c, m) => {
  if (!c) throw new Error(`FAIL ${m}`);
  passed++;
  console.log("ok ", m);
};
const stamp = Date.now() % 100000;
const PASS = "Legio-test-2026";
const d1 = (sql) => JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", "legio", "--local", "--json", "--command", sql], { cwd: new URL("../worker/", import.meta.url).pathname, encoding: "utf8" }))[0].results;

async function phone(theme, email, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: opts.w ?? 390, height: opts.h ?? 844 }, deviceScaleFactor: 2, isMobile: !opts.desk, hasTouch: !opts.desk, userAgent: opts.ua });
  await ctx.addInitScript((t) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.theme", t);
    localStorage.setItem("legio.iconTip", "1");
  }, theme);
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => {
    errors.push(`real Firebase request blocked: ${r.request().url().slice(0, 80)}`);
    return r.abort();
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${theme}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && !/WebSocket|ERR_INTERNET_DISCONNECTED|Failed to fetch|net::/.test(m.text()) && errors.push(`${theme}: ${m.text()}`));
  page.ctx = ctx;
  page.theme = theme;
  page.email = email;
  page.shot = async (n, sel) => {
    if (sel) await page.locator(sel).first().evaluate((e) => e.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(350);
    await page.screenshot({ path: `${OUT}${n}.png` });
  };
  return page;
}
async function signUp(p) {
  await p.goto(`${BASE}/?view=about`);
  await p.locator("#settings-account").scrollIntoViewIfNeeded();
  await p.getByRole("radio", { name: "Create account" }).click();
  await p.fill("#account-email", p.email);
  await p.fill("#account-new-password", PASS);
  await p.getByRole("checkbox", { name: /I am 13 or older and I agree/ }).check();
  await p.getByRole("button", { name: "Create my account" }).click();
  await p.waitForSelector("text=Saved to your account", { timeout: 20000 });
}
async function pickName(p, name) {
  await p.goto(`${BASE}/?view=friends`);
  await p.waitForSelector("#username");
  await p.fill("#username", name);
  await p.getByRole("button", { name: "Save my username" }).click();
  await p.waitForSelector(".fcode__code");
  return (await p.locator(".fcode__code b").textContent()).trim();
}
const noOverflow = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);

const NAME_A = `Marcus_${stamp}`;
const NAME_B = `Nana_${stamp}`;
const A = await phone("dark", `dga${stamp}@example.com`);
const B = await phone("light", `dgb${stamp}@example.com`);
try {
  await signUp(A);
  await signUp(B);
  await pickName(A, NAME_A);
  const codeB = await pickName(B, NAME_B);
  await A.fill("#add-friend", codeB);
  await A.getByRole("button", { name: "Send a friend request" }).click();
  await B.goto(`${BASE}/?view=friends`);
  await B.getByRole("button", { name: "Accept" }).first().click();
  await B.waitForSelector(`text=You and ${NAME_A} are friends`);
  ok(true, "A and B are friends");

  // 1. the invite sheet: B is online, so Live is on; pick Daily, 3 days
  await A.goto(`${BASE}/?view=friends`);
  await A.waitForSelector(".frow .btn--sm:has-text('Invite')");
  await A.locator(".frow", { hasText: NAME_B }).getByRole("button", { name: /^Invite/ }).click();
  await A.waitForSelector(".mode-pick");
  ok(await A.getByRole("radio", { name: /Live/ }).getAttribute("aria-checked") === "true", "B online: the sheet opens on Live");
  await A.getByRole("radio", { name: /Daily/ }).click();
  ok(await A.getByRole("radio", { name: "3 days" }).getAttribute("aria-checked") === "true", "Daily: 3 days a move by default");
  await A.shot("1-invite-sheet-daily");
  ok(await noOverflow(A), "invite sheet: no overflow at 390");
  await A.getByRole("button", { name: /Send invite/ }).click();
  await A.waitForSelector(".push-ask", { timeout: 8000 });
  await A.shot("2-push-sheet");
  ok(true, "our notification sheet comes after the first Daily invite (before any browser prompt)");
  await A.getByRole("button", { name: "Not now" }).click();
  ok(!(await A.locator(".push-ask").count()), "Not now closes it");
  ok((await A.evaluate(() => localStorage.getItem("legio.pushAsked"))) === "1", "it is asked once (legio.pushAsked)");
  await A.waitForSelector("#daily-games");
  await A.shot("3-friends-invite-sent", "#daily-games");
  ok(await A.locator("#daily-games", { hasText: "You invited" }).count(), "A's Daily list shows the sent invite");

  // 2. B: the incoming sheet (live, B has the app open) → Accept → the game
  await B.waitForSelector(".invite-modal:has-text('invites you to a Daily game')", { timeout: 10000 });
  await B.shot("4-incoming-sheet");
  await B.locator(".invite-modal").getByRole("button", { name: "Accept" }).click();
  await B.waitForSelector(".daily-game .board");
  ok(new URL(B.url()).searchParams.get("view") === "daily", "B lands on the game (?view=daily&game=…)");
  if (await B.locator(".push-ask").count()) await B.getByRole("button", { name: "Not now" }).click();
  const gid = new URL(B.url()).searchParams.get("game");
  const row = d1(`SELECT white_id, black_id FROM daily_games WHERE id = '${gid}'`)[0];
  const bId = d1(`SELECT user_id FROM profiles WHERE username = '${NAME_B}'`)[0].user_id;
  const W = row.white_id === bId ? B : A;
  const K = W === A ? B : A;
  ok(true, `colours drawn: White is ${W === A ? "A" : "B"}`);

  // 3. White moves: the move waits for Send move
  await W.goto(`${BASE}/?view=daily&game=${gid}`);
  await W.waitForSelector(".daily-game .board--interactive");
  await W.locator('[data-sq="e2"]').click();
  await W.locator('[data-sq="e4"]').click();
  await W.waitForSelector("text=Send it?");
  ok(d1(`SELECT plies FROM daily_games WHERE id = '${gid}'`)[0].plies === 0, "before Send move nothing went to the server");
  await W.shot("5-board-your-turn-send");
  await W.getByRole("button", { name: "Take back (not sent yet)" }).click();
  ok((await W.locator('[data-sq="e2"]').getAttribute("data-label")) === "e2 wP", "Take back returns the pawn");
  await W.locator('[data-sq="e2"]').click();
  await W.locator('[data-sq="e4"]').click();
  await W.getByRole("button", { name: /Send move/ }).click();
  await W.waitForSelector(".status:has-text(\"'s move\")");
  ok(d1(`SELECT plies, moves FROM daily_games WHERE id = '${gid}'`)[0].moves === "e2e4", "Send move: e2e4 is on the server");
  await W.shot("6-board-waiting");

  // 4. Black sees it (live nudge), Home shows the badge and the list
  await K.goto(`${BASE}/`);
  await K.waitForSelector(".move-badge", { timeout: 10000 });
  ok((await K.locator(".move-badge").textContent()).trim() === "Your move: 1", "Home: \"Your move: 1\" on the Legion card");
  ok(await K.locator(".legion-card .drow--mine").count(), "Home: the Daily row, your move");
  await K.shot("7-home-legion-badge", ".legion-card");
  // the badge is a one-line pill, also at 360
  const pill = async () => K.locator(".move-badge").evaluate((e) => ({ h: e.getBoundingClientRect().height, w: e.getBoundingClientRect().width }));
  ok((await pill()).h < 30, `the badge is one line at 390 (${JSON.stringify(await pill())})`);
  await K.setViewportSize({ width: 360, height: 780 });
  await K.waitForTimeout(300);
  ok((await pill()).h < 30 && (await noOverflow(K)), `the badge is one line at 360, no overflow (${JSON.stringify(await pill())})`);
  await K.shot("7b-home-legion-badge-360", ".legion-card");
  await K.setViewportSize({ width: 390, height: 844 });
  await K.getByRole("button", { name: /Daily games · 1 to play/ }).click();
  await K.waitForSelector("#daily-games .drow--mine");
  await K.locator("#daily-games .drow--mine").click();
  await K.waitForSelector(".daily-game .board--interactive");
  ok(await K.locator(".status:has-text('Your move')").count(), "Black: Your move");

  // 5. time running out: under 12 h it turns red
  d1(`UPDATE daily_games SET move_deadline = ${Date.now() + 5 * 3600_000 + 120_000} WHERE id = '${gid}'`);
  await K.reload();
  await K.waitForSelector(".late-note");
  ok(/5 hours left on this move/.test(await K.locator(".late-note").textContent()), "late: \"5 hours left on this move.\"");
  await K.shot("8-board-late");
  // Black plays by drag-free taps and sends
  await K.locator('[data-sq="e7"]').click();
  await K.locator('[data-sq="e5"]').click();
  await K.getByRole("button", { name: /Send move/ }).click();
  await K.waitForSelector(".status:has-text(\"'s move\")");
  ok(!(await K.locator(".late-note").count()), "after the move the clock resets (no red)");

  // 6. the pair limit in the sheet
  await A.goto(`${BASE}/?view=friends`);
  await A.locator(".frow", { hasText: NAME_B }).getByRole("button", { name: /^Invite/ }).click();
  await A.getByRole("radio", { name: /Daily/ }).click();
  await A.waitForSelector(".limit-note");
  ok(/already have a Daily game/.test(await A.locator(".limit-note").textContent()), "pair limit shown before sending");
  ok(await A.getByRole("button", { name: /Send invite/ }).isDisabled(), "Send is off on a limit");
  await A.shot("9-limit-pair");
  await A.getByRole("button", { name: "Close" }).click();
  // the games limit: 5 active games (seeded rows with other players)
  const aId = d1(`SELECT user_id FROM profiles WHERE username = '${NAME_A}'`)[0].user_id;
  const now = Date.now();
  for (let i = 0; i < 4; i++)
    d1(`INSERT INTO daily_games (id, white_id, black_id, start_fen, fen, turn, days, move_deadline, status, created_at, updated_at) VALUES ('seed-${stamp}-${i}', '${aId}', 'nobody-${i}', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'b', 3, ${now + 86400_000 * 2}, 'active', ${now}, ${now})`);
  await A.reload();
  await A.locator(".frow", { hasText: NAME_B }).getByRole("button", { name: /^Invite/ }).click();
  await A.getByRole("radio", { name: /Daily/ }).click();
  await A.waitForSelector(".limit-note");
  ok((await A.locator(".limit-note b").textContent()) === "You have 5 games going. Finish one to start another.", "games limit: \"You have 5 games going. Finish one to start another.\"");
  await A.shot("10-limit-games");
  await A.getByRole("button", { name: "Close" }).click();
  d1(`DELETE FROM daily_games WHERE id LIKE 'seed-${stamp}-%'`);

  // 7. draw offer and accept
  await W.goto(`${BASE}/?view=daily&game=${gid}`);
  await W.waitForSelector(".daily-game .board--interactive");
  await W.getByRole("button", { name: /Offer a draw/ }).click();
  await W.waitForSelector("text=You offered a draw");
  await K.goto(`${BASE}/?view=daily&game=${gid}`);
  await K.waitForSelector(".offer");
  await K.locator(".offer").getByRole("button", { name: "Accept" }).click();
  await K.waitForSelector(".status--end:has-text('Draw agreed')");
  ok(d1(`SELECT status, reason FROM daily_games WHERE id = '${gid}'`)[0].reason === "agreement", "draw agreed on the server");
  await K.shot("11-board-draw-agreed");
  // the Daily rematch from the ended screen: an invite with colours swapped; the friend sees "wants a rematch"
  await K.getByRole("button", { name: /^Rematch/ }).click();
  await K.waitForSelector(".verdict--ok:has-text('Rematch sent')");
  ok(true, "Daily rematch sent from the ended game");
  await K.shot("11b-daily-rematch-sent");
  await W.goto(`${BASE}/?view=friends`);
  await W.waitForSelector(".invite-modal:has-text('wants a rematch'), #daily-games:has-text('Rematch')", { timeout: 10000 });
  ok(await W.locator("#daily-games", { hasText: "Rematch" }).count(), "the friend's list shows the rematch invite");
  await W.shot("11c-daily-rematch-received", "#daily-games");
  if (await W.locator(".invite-modal").count()) await W.getByRole("button", { name: "Not now" }).click();
  // decline it so the pair is free again for the checks below
  await W.locator("#daily-games .frow", { hasText: "Rematch" }).getByRole("button", { name: "Decline" }).click();

  // 8. offline: the strip, Friends and Legion calm, Play still works
  await A.ctx.setOffline(true);
  await A.goto(`${BASE}/`).catch(() => undefined);
  await A.evaluate(() => window.dispatchEvent(new Event("offline")));
  await A.waitForSelector(".offline-strip");
  ok((await A.locator(".offline-strip").textContent()).includes("Offline: bots, Battle, puzzles and the March still work."), "offline strip text");
  ok(await A.locator(".legion-card .need-net").count(), "Home: the Legion card says it needs the internet");
  await A.shot("12-offline-home");
  await A.locator(".tabbar").getByRole("button", { name: "Play" }).click();
  await A.waitForSelector(".board");
  ok(true, "offline: Play opens its board");
  await A.goto(`${BASE}/?view=friends`).catch(() => undefined);
  await A.evaluate(() => window.dispatchEvent(new Event("offline")));
  await A.waitForSelector(".need-net--page");
  await A.shot("13-offline-friends");
  ok(await noOverflow(A), "offline Friends: no overflow");
  await A.ctx.setOffline(false);

  // 9. iPhone (not installed to the Home Screen): Settings › Notifications explains Add to Home Screen
  const I = await phone("dark", `dgi${stamp}@example.com`, { ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" });
  await signUp(I);
  await pickName(I, `Ios_${stamp}`);
  await I.goto(`${BASE}/?view=about`);
  await I.waitForSelector("#settings-notifications");
  ok(/Add to Home Screen/.test(await I.locator("#settings-notifications + p").textContent()), "iPhone in Safari: the Add to Home Screen hint instead of a switch");
  await I.shot("15-ios-settings-hint", "#settings-notifications");
  await I.ctx.close();

  // 10. 360 px and desktop
  await A.setViewportSize({ width: 360, height: 780 });
  await A.goto(`${BASE}/?view=friends`);
  await A.waitForSelector("#daily-games");
  ok(await noOverflow(A), "Friends with Daily games at 360: no overflow");
  await A.shot("14-friends-daily-360", "#daily-games");
  await A.goto(`${BASE}/?view=daily&game=${gid}`);
  await A.waitForSelector(".daily-game .board");
  ok(await noOverflow(A), "the Daily game at 360: no overflow");
  await A.shot("16-board-ended-360");
  await A.setViewportSize({ width: 1440, height: 900 });
  await A.goto(`${BASE}/?view=friends`);
  await A.waitForSelector("#daily-games");
  ok(await noOverflow(A), "desktop 1440: Friends, no overflow");
  await A.shot("17-desktop-friends");
  await A.goto(`${BASE}/?view=daily&game=${gid}`);
  await A.waitForSelector(".daily-game .board");
  await A.shot("18-desktop-board");
  console.log(`Daily e2e: ${passed} checks passed`);
} finally {
  if (errors.length) console.log("console/page errors:\n" + errors.join("\n"));
  await browser.close();
}
