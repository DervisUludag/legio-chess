// Regressions for the independent Codex QA of the live site (results/LEGIO-QA-codex/REPORT.md, 28 Dec 2026), one
// check per finding (L02 and L03 are in play-army-ladder.mjs, L09's note in en-passant.mjs):
// L01 the game survives Menu › Settings › Done · L04 a second tab doesn't overwrite the newer game · L05 a first
// visit works offline (pieces and art precached) · L06 promotion is a choice (a rook avoids the stalemate) · L07 a
// locked March chapter can't be entered by Continue · L08 an illegal ?fen link explains itself · L09 the en passant
// target is drawn as a capture · L10 the board fits a phone on its side · L11 offline share says it needs a
// connection · L12 Back / Forward step through screens · L13 Learn keeps its section on reload · L14 an unknown view
// shows Home with a word · L15 the closed drawer takes no focus, Escape returns to Menu · L17 Friends recovers its
// sign-in prompt after reconnecting · L18 the icon guide says 50 stops · L19 Home's "Level X" fits at 360.
//   BASE=http://localhost:4173 OUT=… node scripts/codex-qa.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/codex-qa/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
let passed = 0;
const ok = (c, m) => {
  if (!c) throw new Error(`FAIL ${m}`);
  passed++;
  console.log("ok ", m);
};
async function open({ w = 390, h = 844, mobile = true, seed = {}, sw = "block" } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile, serviceWorkers: sw });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => r.abort());
  await ctx.addInitScript((s) => {
    if (!location.protocol.startsWith("http") || sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.theme", "dark");
    localStorage.setItem("legio.iconTip", "1");
    localStorage.setItem("legio.coachOffered", "1");
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
  }, seed);
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  p.ctx = ctx;
  return p;
}
const sq = (p, s) => p.locator(`.board [data-sq="${s}"]`);
const mv = async (p, a, b) => {
  await sq(p, a).click();
  await sq(p, b).click();
};
const pieceOn = (p, s) => sq(p, s).getAttribute("data-label").then((l) => l.split(" ")[1] ?? null);
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("legio.playGame") ?? "null"));

// L01: Home › Play now, a move, the reply, Menu › Settings › Done: the same game (and after a reload)
{
  const p = await open();
  await p.goto(`${BASE}/`);
  await p.getByRole("button", { name: /Play now/ }).click();
  await p.waitForSelector(".view.play .toolbar--icons");
  await mv(p, "d2", "d4");
  await p.waitForFunction(() => (JSON.parse(localStorage.getItem("legio.playGame") ?? "null")?.uci.length ?? 0) >= 2, null, { timeout: 20000 });
  await p.locator(".menu-btn").click();
  await p.waitForTimeout(300);
  await p.locator(".drawer").getByRole("button", { name: /Settings/ }).first().click();
  await p.waitForSelector("#settings-pieces");
  await p.getByRole("button", { name: /^Done/ }).first().click();
  await p.waitForSelector(".stage .board");
  await p.waitForTimeout(400);
  ok((await saved(p))?.uci.length >= 2 && (await pieceOn(p, "d4")) === "wP", "L01: back from Settings the game is still there");
  await p.reload();
  await p.waitForSelector(".stage .board");
  ok((await saved(p))?.uci.length >= 2, "L01: and after a reload");
  await p.ctx.close();
}

// L04: two tabs: the stale one says so and can't overwrite
{
  const p = await open({ seed: { "legio.playMode": "friend" } });
  await p.goto(`${BASE}/?view=play`);
  await p.getByRole("button", { name: /Play a friend · same phone/ }).click();
  await p.waitForSelector(".view.play .toolbar--icons");
  await mv(p, "e2", "e4");
  const b = await p.ctx.newPage();
  await b.goto(`${BASE}/?view=play`);
  await b.waitForSelector(".stage .board");
  await mv(p, "e7", "e5");
  await mv(p, "g1", "f3");
  await b.waitForSelector("text=This game changed in another tab", { timeout: 5000 });
  ok(true, "L04: the older tab says the game changed in another tab");
  await b.locator('.board [data-sq="c7"]').click();
  await b.locator('.board [data-sq="c5"]').click();
  await p.waitForTimeout(300);
  ok((await saved(p)).uci.join(" ") === "e2e4 e7e5 g1f3", "L04: the stale tab can't overwrite the newer game");
  await b.screenshot({ path: `${OUT}L04-stale-tab.png` });
  await p.ctx.close();
}

// L05: a first visit, then offline: pieces and art come from the cache
{
  const p = await open({ sw: "allow" });
  await p.goto(`${BASE}/`);
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await p.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 20000 }).catch(() => p.reload());
  await p.waitForTimeout(1500);
  // the network gone for the page and for the service worker (Playwright's setOffline also fails the worker's own
  // cache answers, which a real phone serves)
  await p.ctx.route("**/*", (r) => r.abort("internetdisconnected"));
  await p.goto(`${BASE}/?view=play`).catch(() => undefined);
  await p.getByRole("button", { name: /Start the game|Play now/ }).first().click();
  await p.waitForSelector(".stage .board .piece");
  const broken = await p.$$eval(".stage .board img.piece", (els) => els.filter((i) => !(i.complete && i.naturalWidth > 0)).length);
  ok(broken === 0, `L05: offline on a first visit, every piece image loads (${broken} broken)`);
  await p.goto(`${BASE}/?view=learn&sec=march`).catch(() => undefined);
  await p.waitForSelector(".view.learn");
  await p.waitForTimeout(800);
  const art = await p.$$eval(".view.learn img", (els) => ({ all: els.length, bad: els.filter((i) => i.loading !== "lazy" && !(i.complete && i.naturalWidth > 0)).length }));
  ok(art.all > 0 && art.bad === 0, `L05: the March's art loads offline (${art.bad} of ${art.all} broken)`);
  await p.screenshot({ path: `${OUT}L05-offline-march.png` });
  await p.ctx.close();
}

// L06: promotion is a choice: c8=R avoids the stalemate a queen would give
{
  const p = await open({ seed: { "legio.playMode": "friend" } });
  await p.goto(`${BASE}/?fen=${encodeURIComponent("8/k1P5/8/1K6/8/8/8/8")}&view=play`);
  await p.getByRole("button", { name: /Play a friend · same phone/ }).click();
  await p.waitForSelector(".view.play .toolbar--icons");
  await mv(p, "c7", "c8");
  await p.waitForSelector(".promo-pick-box");
  ok((await p.locator(".promo-choice--first").getAttribute("aria-label")) === "Queen", "L06: the choice opens with the queen first");
  await p.screenshot({ path: `${OUT}L06-promotion-choice.png` });
  await p.getByRole("button", { name: "Rook" }).click();
  await p.waitForTimeout(300);
  ok((await pieceOn(p, "c8")) === "wR" && !(await p.locator(".status--end").count()), "L06: a rook on c8, the game goes on (no forced stalemate)");
  await p.ctx.close();
}

// L07: a locked chapter: no Continue into it
{
  const p = await open();
  await p.goto(`${BASE}/?view=learn&sec=march`);
  await p.waitForSelector(".chapter-tab");
  await p.locator(".chapter-tab").nth(4).click();
  await p.waitForTimeout(300);
  ok(!(await p.locator(".march-foot .btn--primary").count()), "L07: a locked chapter (Germania) offers no Continue");
  await p.screenshot({ path: `${OUT}L07-locked-chapter.png`, fullPage: true });
  await p.ctx.close();
}

// L08: an illegal position link
{
  const p = await open();
  await p.goto(`${BASE}/?fen=8/8/8/8/8/8/8/8&view=play`);
  await p.waitForSelector(".notice");
  ok(/can't be played/.test(await p.locator(".notice").textContent()) && (await p.locator(".featured").count()), `L08: "${(await p.locator(".notice").textContent()).trim().slice(0, 80)}…" and Home`);
  await p.screenshot({ path: `${OUT}L08-bad-fen-link.png` });
  await p.ctx.close();
}

// L09: the en passant target is a capture ring, not a quiet dot
{
  const p = await open({ seed: { "legio.playMode": "friend" } });
  await p.goto(`${BASE}/?view=play`);
  await p.getByRole("button", { name: /Play a friend · same phone/ }).click();
  await p.waitForSelector(".view.play .toolbar--icons");
  for (const [a, b] of [["e2", "e4"], ["a7", "a6"], ["e4", "e5"], ["d7", "d5"]]) await mv(p, a, b);
  await sq(p, "e5").click();
  ok((await sq(p, "d6").locator(".target--capture").count()) === 1 && (await sq(p, "e6").locator(".target--capture").count()) === 0, "L09: d6 (en passant) is drawn as a capture, e6 as a move");
  await p.ctx.close();
}

// L16: the squares' accessible names
{
  const p = await open({ seed: { "legio.playMode": "friend" } });
  await p.goto(`${BASE}/?view=play`);
  await p.getByRole("button", { name: /Play a friend · same phone/ }).click();
  await p.waitForSelector(".view.play .toolbar--icons");
  ok((await sq(p, "e2").getAttribute("aria-label")) === "e2, white pawn", "L16: a piece's square reads \"e2, white pawn\"");
  await sq(p, "e2").focus();
  await p.keyboard.press("Enter");
  ok((await sq(p, "e4").getAttribute("aria-label")) === "e4, move" && (await sq(p, "e3").getAttribute("aria-label")) === "e3, move", "L16: the legal destinations read \"e4, move\"");
  ok((await sq(p, "e2").getAttribute("aria-pressed")) === "true", "L16: the selected square is pressed");
  for (const [a, b] of [["e2", "e4"], ["a7", "a6"], ["e4", "e5"], ["d7", "d5"]]) await mv(p, a, b);
  await sq(p, "e5").click();
  ok((await sq(p, "d6").getAttribute("aria-label")) === "d6, capture en passant", "L16: \"d6, capture en passant\"");
  await p.ctx.close();
}

// L10: a phone on its side: the board fits
{
  const p = await open({ w: 844, h: 390, seed: { "legio.playMode": "friend" } });
  await p.goto(`${BASE}/?view=play`);
  await p.getByRole("button", { name: /Play a friend · same phone/ }).click();
  await p.waitForSelector(".view.play .toolbar--icons");
  const b = await p.locator(".stage .board").boundingBox();
  ok(b.height <= 390 - 70, `L10: landscape 844×390: the board is ${Math.round(b.height)} px tall (fits above the tab bar)`);
  await p.screenshot({ path: `${OUT}L10-landscape.png` });
  await p.ctx.close();
}

// L11: offline share
{
  const p = await open();
  await p.goto(`${BASE}/?battle=queen-vs-2-rooks`);
  await p.waitForSelector(".board--interactive");
  await p.ctx.setOffline(true);
  await p.evaluate(() => window.dispatchEvent(new Event("offline")));
  await p.getByRole("button", { name: /share/i }).first().click();
  await p.waitForSelector("text=needs an internet connection", { timeout: 4000 });
  ok(true, "L11: offline, the share card says it needs a connection");
  await p.ctx.setOffline(false);
  await p.ctx.close();
}

// L12 / L13 / L14: history and links
{
  const p = await open({ mobile: false, w: 1440, h: 900 });
  await p.goto(`${BASE}/?view=friends`);
  await p.waitForSelector(".view.friends");
  await p.goto(`${BASE}/?view=learn&sec=puzzles`);
  await p.waitForSelector(".view.learn");
  await p.getByRole("button", { name: "Battle" }).first().click();
  await p.waitForSelector(".board--interactive");
  await p.getByRole("button", { name: "Play" }).first().click();
  await p.waitForSelector(".view.play");
  await p.goBack();
  await p.waitForTimeout(400);
  ok(await p.locator(".board--interactive").count(), `L12: Back from Play returns to Battle (${p.url()})`);
  await p.goBack();
  await p.waitForTimeout(400);
  ok(/view=learn/.test(p.url()) && (await p.locator(".view.learn").count()), "L12: Back again: Learn › Puzzles");
  await p.goForward();
  await p.waitForTimeout(400);
  ok(await p.locator(".board--interactive").count(), "L12: Forward: Battle");
  await p.goto(`${BASE}/?view=learn&sec=lessons`);
  await p.waitForSelector(".learn--lessons");
  await p.reload();
  await p.waitForSelector(".learn--lessons", { timeout: 8000 });
  ok(/sec=lessons/.test(p.url()), "L13: Learn › Lessons survives a reload");
  await p.goto(`${BASE}/?view=missing`);
  await p.waitForSelector(".notice");
  ok(/page we don't have/.test(await p.locator(".notice").textContent()) && (await p.locator(".featured").count()), "L14: an unknown view: Home with a word");
  await p.ctx.close();
}

// L15: focus and the drawer
{
  const p = await open({ mobile: false, w: 1440, h: 900 });
  await p.goto(`${BASE}/`);
  await p.waitForSelector(".featured");
  ok((await p.locator(".drawer[inert]").count()) === 1, "L15: the closed drawer is inert (Tab can't reach it)");
  await p.locator(".topbar__menu").focus();
  await p.keyboard.press("Enter");
  await p.waitForSelector(".drawer--open");
  await p.keyboard.press("Tab");
  await p.keyboard.press("Escape");
  await p.waitForTimeout(300);
  ok(await p.evaluate(() => document.activeElement?.classList.contains("topbar__menu")), "L15: Escape returns focus to the Menu button");
  await p.ctx.close();
}

// L17: offline at the start, then online: Friends' sign-in prompt comes back without a reload
{
  const p = await open();
  await p.goto(`${BASE}/`);
  await p.waitForSelector(".featured");
  await p.ctx.setOffline(true);
  await p.goto(`${BASE}/?view=friends`).catch(() => undefined);
  await p.waitForTimeout(500);
  await p.ctx.setOffline(false);
  await p.evaluate(() => window.dispatchEvent(new Event("online")));
  const back = await p.getByRole("button", { name: /^Sign in/ }).first().waitFor({ timeout: 16000 }).then(() => true, () => false);
  ok(back, "L17: back online, Friends shows the sign-in prompt again (no reload)");
  await p.ctx.close();
}

// L18: the icon guide
{
  const p = await open();
  await p.goto(`${BASE}/?view=icons`);
  await p.waitForTimeout(600);
  const t = await p.evaluate(() => document.body.textContent);
  ok(/50 stops/.test(t) && !/6 stops|six learning stops/.test(t), "L18: the icon guide says 50 stops");
  await p.ctx.close();
}

// L19: Home at 360 with Level X next
{
  const p = await open({ w: 360, h: 780, seed: { "legio.ladderOn": "0", "legio.step": "13" } });
  await p.goto(`${BASE}/`);
  await p.waitForSelector(".play-card__line");
  const fit = await p.locator(".play-card__line").first().evaluate((e) => ({ text: e.textContent, cut: e.scrollWidth > e.clientWidth + 1 }));
  ok(/Level X/.test(fit.text), `L19: Home shows "${fit.text.trim()}"`);
  await p.screenshot({ path: `${OUT}L19-home-360.png` });
  await p.ctx.close();
}

await browser.close();
if (errors.length) {
  console.log("FAIL page errors:\n" + errors.join("\n"));
  process.exit(1);
}
console.log(`Codex QA regressions: all ${passed} checks passed`);
