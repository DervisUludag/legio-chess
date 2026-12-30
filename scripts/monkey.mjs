// npm run test:monkey — a seeded random user (CC / Derviş, 28 Dec 2026). For N minutes it behaves like a chess
// player on BASE: tabs, the drawer, random settings (theme, pieces, move-by, coach, ladder), real legal moves in
// Play vs the bots by tap and by drag, undo, finished games and new ones, Battle edits and fights, Learn, offline
// for a moment, a reload in the middle of a game, back and forward. After every step it checks:
//   no page error or console error (minus third-party noise), no horizontal overflow;
//   Play: the board on screen = the saved game (piece by piece from the moves), White/Black to move as the game says,
//         the captured-pieces lead = the material on the board, Play never starts from a Battle army unless asked;
//   the ladder moves up after a counted win; an edit in Battle keeps the page still.
// On a failure it writes the seed, the steps, a screenshot and the FEN to OUT, and exits 1. The bots' own moves are
// random, so a replay with the same --seed takes the same actions but may meet other replies.
//   node scripts/monkey.mjs [--minutes 20] [--seed 123] [--browser chrome|webkit|both]
//   BASE=https://legiochess.com: guest only (nothing is written to the server).
import { mkdirSync, writeFileSync } from "node:fs";
import { Chess } from "chess.js";
import { chromium, devices, webkit } from "playwright-core";

const BASE = (process.env.BASE ?? "http://localhost:4173").replace(/\/$/, "");
const OUT = process.env.OUT ?? new URL("../screenshots/monkey/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const arg = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const MINUTES = Number(arg("--minutes", process.env.MINUTES ?? 20));
const SEED = Number(arg("--seed", process.env.SEED ?? Math.floor(Math.random() * 1e9)));
const WHICH = arg("--browser", "both");
const NOISE = /cloudflareinsights|beacon\.min\.js|ERR_BLOCKED_BY_CLIENT|favicon|net::ERR_|Failed to load resource|WebSocket|ERR_INTERNET_DISCONNECTED|Failed to fetch|Load failed|NetworkError/;
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
// a game in progress in Play (the board is interactive before the start too: the setup screen)
const IN_GAME = ".view.play .toolbar--icons";
const STANDARD = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR";

/** mulberry32: a small seeded random. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function walk(name, launch, device, seed) {
  const R = rng(seed);
  const pick = (arr) => arr[Math.floor(R() * arr.length)];
  const browser = await launch();
  const ctx = await browser.newContext({ ...device, serviceWorkers: "block" });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname) && !BASE.includes("localhost"), (r) => r.continue());
  await ctx.addInitScript(() => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.iconTip", "1");
  });
  const p = await ctx.newPage();
  // a step that can't find what it wants moves on quickly (it is skipped, not failed)
  p.setDefaultTimeout(6000);
  const problems = [];
  p.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && !NOISE.test(m.text()) && problems.push(`console error: ${m.text().slice(0, 200)}`));
  const steps = [];
  const overflows = [];
  let askedArmy = false; // the walker chose "Play it yourself" (a custom army in Play is then allowed)
  const fail = async (why) => {
    const fen = await p.evaluate(() => localStorage.getItem("legio.playGame")).catch(() => null);
    const file = `${OUT}${name}-seed${seed}`;
    await p.screenshot({ path: `${file}.png` }).catch(() => undefined);
    writeFileSync(`${file}.json`, JSON.stringify({ browser: name, seed, base: BASE, why, url: p.url(), overflows, steps, savedGame: fen ? JSON.parse(fen) : null }, null, 1));
    throw new Error(`${name} (seed ${seed}) step ${steps.length}: ${why}\n  → ${file}.json / .png`);
  };

  // ——— the invariants after every step
  async function checkAll(last) {
    await p.waitForTimeout(250);
    if (problems.length) await fail(`${problems[0]} (after: ${last})`);
    // horizontal overflow: name the elements past the right edge; one that lasts (not a sliding toast) fails
    const overflow = () =>
      p
        .evaluate(() => {
          if (document.documentElement.scrollWidth <= innerWidth + 1) return null;
          const bad = [...document.querySelectorAll("body *")].filter((e) => {
            const r = e.getBoundingClientRect();
            return r.width > 0 && r.right > innerWidth + 1;
          });
          // the outermost ones only
          const top = bad.filter((e) => !bad.includes(e.parentElement)).slice(0, 5);
          return { sw: document.documentElement.scrollWidth, w: innerWidth, els: top.map((e) => `${e.tagName.toLowerCase()}.${String(e.className).trim().replace(/\s+/g, ".").slice(0, 60)} (right ${Math.round(e.getBoundingClientRect().right)})`) };
        })
        .catch(() => null);
    const o1 = await overflow();
    if (o1) {
      await p.screenshot({ path: `${OUT}${name}-seed${seed}-overflow-${steps.length}.png` }).catch(() => undefined);
      await p.waitForTimeout(900);
      const o2 = await overflow();
      overflows.push({ step: steps.length, after: last, url: p.url(), first: o1, later: o2 });
      if (o2) await fail(`horizontal overflow ${o2.sw} > ${o2.w}: ${o2.els.join(", ")} (after: ${last})`);
    }
    // Play: the board on screen is the saved game
    const st = await p
      .evaluate(() => {
        const stage = document.querySelector(".view.play .stage .board");
        if (!stage || document.querySelector(".drag-ghost") || !new URLSearchParams(location.search).get("view")?.includes("play")) return null;
        const pieces = {};
        for (const e of stage.querySelectorAll("[data-sq]")) {
          const l = e.getAttribute("data-label").split(" ");
          if (l[1]) pieces[l[0]] = l[1];
        }
        const lead = [...document.querySelectorAll(".view.play .stage .caps__lead")].map((e) => Number(e.textContent.slice(1)));
        return { pieces, lead, saved: localStorage.getItem("legio.playGame"), status: document.querySelector(".view.play .status")?.textContent ?? "" };
      })
      .catch(() => null);
    if (st?.saved) {
      const g = JSON.parse(st.saved);
      const c = new Chess(g.startFen);
      for (const u of g.uci) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      const want = {};
      for (const row of c.board()) for (const x of row) if (x) want[x.square] = `${x.color}${x.type.toUpperCase()}`;
      // a move may be on its way to the save (the engine's reply): give it a moment once
      const same = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
      if (!same(st.pieces, want)) {
        await p.waitForTimeout(1200);
        const again = await p.evaluate(() => {
          const pieces = {};
          for (const e of document.querySelectorAll(".view.play .stage .board [data-sq]")) {
            const l = e.getAttribute("data-label").split(" ");
            if (l[1]) pieces[l[0]] = l[1];
          }
          return { pieces, saved: localStorage.getItem("legio.playGame") };
        });
        const g2 = JSON.parse(again.saved ?? "null");
        if (g2) {
          const c2 = new Chess(g2.startFen);
          for (const u of g2.uci) c2.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
          const w2 = {};
          for (const row of c2.board()) for (const x of row) if (x) w2[x.square] = `${x.color}${x.type.toUpperCase()}`;
          if (!same(again.pieces, w2)) await fail(`the board on screen differs from the game (${c2.fen()}) (after: ${last})`);
        }
      }
      // the material lead on the plates: only one side can be ahead, by the material difference (the plates render
      // a move a moment before its save: on a mismatch read both again once)
      const leadCheck = (leads, savedJson) => {
        const gg = JSON.parse(savedJson);
        const cc = new Chess(gg.startFen);
        for (const u of gg.uci) cc.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
        let lead = 0;
        for (const row of cc.board()) for (const x of row) if (x) lead += (x.color === "w" ? 1 : -1) * VAL[x.type];
        const shown = leads.reduce((a, b) => a + b, 0);
        return { good: leads.length <= 1 && shown === Math.abs(lead), lead };
      };
      if (!leadCheck(st.lead, st.saved).good) {
        await p.waitForTimeout(1200);
        const again = await p.evaluate(() => ({ lead: [...document.querySelectorAll(".view.play .stage .caps__lead")].map((e) => Number(e.textContent.slice(1))), saved: localStorage.getItem("legio.playGame") }));
        if (again.saved) {
          const r2 = leadCheck(again.lead, again.saved);
          if (!r2.good) await fail(`captured lead ${JSON.stringify(again.lead)} ≠ material ${r2.lead} (after: ${last})`);
        }
      }
      // the side to move in the words
      if (!g.outcome && !c.isGameOver() && g.mode === "engine") {
        const mine = c.turn() === g.side;
        if (mine && /is thinking/.test(st.status) && !(await p.waitForFunction(() => !/is thinking/.test(document.querySelector(".view.play .status")?.textContent ?? ""), null, { timeout: 15000 }).then(() => true, () => false)))
          await fail(`your move, but the status says the bot is thinking (after: ${last})`);
      }
      // Play from a Battle army only when asked
      if (g.uci.length === 0 && g.startFen.split(" ")[0] !== STANDARD && !askedArmy && g.startFrom === "battle") await fail(`Play started from a Battle army without being asked (after: ${last})`);
    }
  }

  // ——— the actions
  const go = async (path) => {
    await p.goto(BASE + path, { waitUntil: "domcontentloaded" });
    await p.waitForTimeout(400);
  };
  // a finger tap on the element's centre; first brought into view, to the middle when something (a sticky plate,
  // the tab bar, a toast) covers that point
  const tapEl = async (loc) => {
    const el = loc.first();
    if (!(await el.count())) return false;
    const covered = () =>
      el.evaluate((e) => {
        const r = e.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        if (y < 0 || y > innerHeight || x < 0 || x > innerWidth) return true;
        const hit = document.elementFromPoint(x, y);
        return !(hit && (hit === e || e.contains(hit)));
      }).catch(() => true);
    // like a player: scroll until the button is clear of the sticky board / fixed bars (a few tries)
    for (let i = 0; i < 4 && (await covered()); i++) {
      await el
        .evaluate((e, first) => {
          if (first) return e.scrollIntoView({ block: "center" });
          const r = e.getBoundingClientRect();
          let c = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)));
          while (c && c !== document.body && !/sticky|fixed/.test(getComputedStyle(c).position)) c = c.parentElement;
          if (!c || c === document.body) return e.scrollIntoView({ block: "center" });
          const k = c.getBoundingClientRect();
          if (k.top + k.height / 2 < r.top + r.height / 2) scrollBy(0, r.top - (k.bottom + 12));
          else scrollBy(0, r.bottom - (k.top - 12));
        }, i === 0)
        .catch(() => undefined);
      await p.waitForTimeout(350);
    }
    if (await covered()) stats.coveredTaps++;
    const b = await el.boundingBox().catch(() => null);
    if (!b) return false;
    await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
    return true;
  };
  const tapEl2 = tapEl;
  const dragSq = async (a, b) => {
    const A = await p.locator(`.view.play .stage [data-sq="${a}"]`).boundingBox();
    const B = await p.locator(`.view.play .stage [data-sq="${b}"]`).boundingBox();
    if (!A || !B) return;
    // a mouse drag (pointer events; WebKit's touch emulation has no touch moves): the same path as a finger
    await p.mouse.move(A.x + A.width / 2, A.y + A.height / 2);
    await p.mouse.down();
    for (let i = 1; i <= 6; i++) await p.mouse.move(A.x + A.width / 2 + ((B.x - A.x) * i) / 6, A.y + A.height / 2 + ((B.y - A.y) * i) / 6);
    await p.mouse.up();
  };
  const ACTIONS = [
    [10, "tab", async () => {
      const t = pick(["Home", "Battle", "Play", "Learn"]);
      const bar = p.locator(".tabbar");
      if (await bar.count()) await tapEl(bar.getByRole("button", { name: t }));
      else await go(t === "Home" ? "/" : t === "Play" ? "/?view=play" : t === "Battle" ? "/?battle=queen-vs-2-rooks" : "/?view=learn");
      if (t === "Play") askedArmy = false;
      return `tab ${t}`;
    }],
    [4, "drawer", async () => {
      const m = p.locator(".menu-btn");
      if (!(await m.count())) return "drawer (none on desktop)";
      await tapEl(m);
      await p.waitForTimeout(350);
      await p.keyboard.press("Escape");
      return "drawer open/close";
    }],
    [5, "setting", async () => {
      await go("/?view=about");
      const groups = ["Piece set", "Move by", "Coach", "Scoring"];
      const g = pick(groups);
      const radios = p.getByRole("radiogroup", { name: g }).getByRole("radio");
      const n = await radios.count();
      if (!n) return `setting ${g} (not shown)`;
      const k = Math.floor(R() * n);
      await radios.nth(k).scrollIntoViewIfNeeded();
      await radios.nth(k).click();
      if (R() < 0.4) {
        const themes = p.locator(".themes:not(.themes--2) [role=radio]");
        const t = await themes.count();
        if (t) await themes.nth(Math.floor(R() * t)).click();
      }
      return `setting ${g} #${k}`;
    }],
    [3, "ladder", async () => {
      const on = R() < 0.7;
      await p.evaluate((v) => localStorage.setItem("legio.ladderOn", v ? "1" : "0"), on);
      return `ladder ${on ? "on" : "off"}`;
    }],
    [30, "move", async () => {
      if (!p.url().includes("view=play")) {
        await go("/?view=play");
        askedArmy = false;
      }
      const startBtn = p.getByRole("button", { name: /Start the game|Play a friend · same phone/ });
      if (await p.locator(IN_GAME).count() === 0) {
        const n = await startBtn.count();
        if (n) {
          const before = JSON.parse((await p.evaluate(() => localStorage.getItem("legio.ladder"))) ?? "null");
          await startBtn.nth(R() < 0.85 ? 0 : n - 1).click();
          await p.waitForTimeout(500);
          ladderBefore = before?.step ?? 0;
          return "start a game";
        }
        const again = p.getByRole("button", { name: /^New game/ });
        if (await again.count()) {
          await again.first().click();
          return "new game";
        }
        return "play (nothing to start)";
      }
      const saved = JSON.parse((await p.evaluate(() => localStorage.getItem("legio.playGame"))) ?? "null");
      if (!saved || saved.outcome) {
        const again = p.getByRole("button", { name: /^New game/ });
        if (await again.count()) await again.first().click();
        return "new game (over)";
      }
      const c = new Chess(saved.startFen);
      for (const u of saved.uci) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      if (c.isGameOver()) return "game over";
      if (saved.mode === "engine" && c.turn() !== saved.side) return "wait for the bot";
      const ms = c.moves({ verbose: true });
      // mostly a capture or a check when there is one (a bit like a player), else any legal move
      const good = ms.filter((m) => m.captured || m.san.includes("+"));
      const m = good.length && R() < 0.7 ? pick(good) : pick(ms);
      const by = (await p.evaluate(() => localStorage.getItem("legio.moveBy"))) ?? "both";
      if (by === "tap" || (by !== "drag" && R() < 0.5)) {
        await tapEl(p.locator(`.view.play .stage [data-sq="${m.from}"]`));
        await tapEl(p.locator(`.view.play .stage [data-sq="${m.to}"]`));
        return `tap ${m.from}${m.to}`;
      }
      await dragSq(m.from, m.to);
      return `drag ${m.from}${m.to}`;
    }],
    [4, "undo", async () => {
      if (!p.url().includes("view=play")) return "undo (not on Play)";
      const u = p.locator(".view.play .toolbar .ibtn").first();
      if ((await u.count()) && (await u.isEnabled())) await tapEl(u);
      return "undo";
    }],
    [6, "battle", async () => {
      // the Battle screen itself (the address carries the army on Play too)
      if (!(await p.locator(".view.builder").count())) await go(`/?battle=${pick(["queen-vs-2-rooks", "8-pawns-vs-queen", "knight-vs-bishop"])}`);
      if (!(await p.locator(".view.builder .board--interactive").count())) return "battle (no editor)";
      if (await p.locator(".modal").count()) return "battle (a sheet is open)";
      await p.locator(".edit-hint").evaluate((e) => e.scrollIntoView({ block: "start" })).catch(() => undefined);
      await p.waitForTimeout(250);
      const y0 = await p.evaluate(() => scrollY);
      const sqs = await p.$$eval(".board [data-sq]", (els) => els.map((e) => e.getAttribute("data-sq")));
      // the first touch may place the board once; measure after it
      await tapEl2(p.locator(`.board [data-sq="${pick(sqs)}"]`));
      await p.waitForTimeout(250);
      const y1 = await p.evaluate(() => scrollY);
      for (let i = 0; i < 3; i++) {
        const r = R();
        if (r < 0.5) await tapEl2(p.locator(`.board [data-sq="${pick(sqs)}"]`));
        else if (r < 0.75) await tapEl2(p.locator(".edit-acts .ibtn").first());
        else await tapEl2(p.locator(".edit-acts .ibtn").nth(2));
        await p.waitForTimeout(200);
      }
      const y2 = await p.evaluate(() => scrollY);
      if (Math.abs(y2 - y1) > 2) await fail(`an edit in Battle moved the page (${y1} → ${y2}, start ${y0})`);
      if (R() < 0.25) {
        const play = p.getByRole("button", { name: "Play it yourself" });
        if ((await play.count()) && (await play.isEnabled())) {
          await play.click();
          askedArmy = true;
          // a game in Play: the app asks "Start a new game?" (test:all, 30 Dec 2026: left open, the next Battle edit
          // was measured under the sheet); answer it like a player would
          const ask = p.getByRole("alertdialog", { name: "Start a new game?" });
          if (await ask.isVisible({ timeout: 800 }).catch(() => false)) {
            const fresh = R() < 0.5;
            await tapEl(ask.getByRole("button", { name: fresh ? "Start a new game" : "Keep my game" }));
            if (!fresh) askedArmy = false;
            return `battle edits, then Play it yourself (${fresh ? "a new game" : "kept the game"})`;
          }
          return "battle edits, then Play it yourself";
        }
      }
      if (R() < 0.2) {
        const w = p.getByRole("button", { name: /Watch the fight|Run the fight/ });
        if ((await w.count()) && (await w.first().isEnabled())) {
          await w.first().click();
          await p.waitForTimeout(1500);
          const skip = p.getByRole("button", { name: "Show the final result" }).first();
          if (await skip.isVisible().catch(() => false)) await skip.click().catch(() => undefined);
          return "battle edits, then the fight";
        }
      }
      return "battle edits";
    }],
    [5, "learn", async () => {
      await go(`/?view=learn&sec=${pick(["march", "puzzles", "lessons"])}`);
      const btns = p.locator(".view.learn button:visible");
      const n = await btns.count();
      if (n) await btns.nth(Math.floor(R() * n)).click({ timeout: 3000 }).catch(() => undefined);
      return "learn";
    }],
    [2, "offline", async () => {
      await ctx.setOffline(true);
      await p.evaluate(() => window.dispatchEvent(new Event("offline")));
      await p.waitForTimeout(400);
      const strip = await p.locator(".offline-strip").count();
      await ctx.setOffline(false);
      await p.evaluate(() => window.dispatchEvent(new Event("online")));
      if (!strip) await fail("offline: no offline strip");
      return "offline a moment";
    }],
    [3, "reload", async () => {
      await p.reload({ waitUntil: "domcontentloaded" });
      await p.waitForTimeout(600);
      return "reload";
    }],
    [3, "history", async () => {
      if (R() < 0.5) await p.goBack({ waitUntil: "domcontentloaded" }).catch(() => undefined);
      else await p.goForward({ waitUntil: "domcontentloaded" }).catch(() => undefined);
      await p.waitForTimeout(400);
      return "back/forward";
    }],
  ];
  // ——— a whole game to the end: vs Tiro (ladder off or on at Tiro) or a friend on the same phone. A greedy player
  // (mate in one, then material, checks, no hanging pieces) so games end; some games end by resign or a draw offer;
  // tabs are switched in the middle; after the end: the result line is checked, then New game (a rematch), Change
  // settings or nothing.
  const savedGame = async () => JSON.parse((await p.evaluate(() => localStorage.getItem("legio.playGame"))) ?? "null");
  const replay = (g) => {
    const c = new Chess(g.startFen);
    for (const u of g.uci) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    return c;
  };
  const choose = (c) => {
    const ms = c.moves({ verbose: true });
    if (R() < 0.08) return pick(ms);
    let best = null;
    let bestScore = -1e9;
    for (const m of ms) {
      c.move(m);
      let s = R() * 2;
      if (c.isCheckmate()) s += 1000;
      else if (c.isDraw()) s -= 60;
      else {
        s += (VAL[m.captured] ?? 0) * 10 + (m.promotion ? 80 : 0) + (c.inCheck() ? 3 : 0);
        if (c.moves({ verbose: true }).some((r) => r.to === m.to)) s -= VAL[m.promotion ?? m.piece] * 10;
      }
      c.undo();
      if (s > bestScore) {
        bestScore = s;
        best = m;
      }
    }
    return best;
  };
  const stats = { games: 0, mate: 0, stalemate: 0, draw: 0, resign: 0, agreed: 0, rematch: 0, tabSwitch: 0, ladderUp: 0, missedTaps: 0, coveredTaps: 0, coachOffer: null };
  const shot = new Set();
  const tabTo = async (t) => {
    const bar = p.locator(".tabbar");
    if (await bar.count()) await tapEl(bar.getByRole("button", { name: t }));
    else await go(t === "Home" ? "/" : t === "Play" ? "/?view=play" : "/?view=learn");
    await p.waitForTimeout(400);
  };
  const openMore = async () => {
    const d = p.locator("#play-more");
    if (!(await d.evaluate((e) => e.open).catch(() => false))) await tapEl(p.locator(".view.play .toolbar").getByRole("button", { name: /More: moves, draw, resign/ }));
    await p.waitForTimeout(250);
  };
  async function fullGame() {
    const friend = R() < 0.2;
    const ladder = !friend && R() < 0.3;
    // the opponent: Tiro, by hand or as the ladder's first step
    await p.evaluate((on) => {
      localStorage.setItem("legio.ladderOn", on ? "1" : "0");
      localStorage.setItem("legio.step", "0");
      if (on) localStorage.setItem("legio.ladder", JSON.stringify({ step: 0, best: 0, streak: 0, at: 0 }));
    }, ladder);
    await go("/?view=play");
    askedArmy = false;
    // a running game: end it from More › New game (two taps); a finished one: Change settings
    let g = await savedGame();
    if (await p.locator(IN_GAME).count()) {
      await openMore();
      const ng = p.locator("#play-more").getByRole("button", { name: /^New game$|^Tap again: end this game$/ });
      await tapEl(ng);
      if (await p.locator("#play-more").getByRole("button", { name: "Tap again: end this game" }).count()) await tapEl(p.locator("#play-more").getByRole("button", { name: "Tap again: end this game" }));
      await p.waitForTimeout(300);
    }
    const change = p.getByRole("button", { name: "Change settings" });
    if (await change.count()) await tapEl(change);
    await p.waitForSelector(".pm-start", { timeout: 6000 });
    // after a "Play it yourself" game the setup keeps "Start from: This battle": a full game is normal chess
    const normal = p.getByRole("radiogroup", { name: "Start from" }).getByRole("radio", { name: "Normal chess" });
    if ((await normal.count()) && (await normal.getAttribute("aria-checked")) !== "true") {
      await normal.evaluate((e) => {
        for (let d = e.closest("details"); d; d = d.parentElement?.closest("details")) d.open = true;
      });
      await tapEl(normal);
      steps.push("start from: Normal chess");
    }
    if (friend) await tapEl(p.getByRole("button", { name: /Play a friend · same phone/ }));
    else {
      const opp = (await p.locator(".opp-row").textContent()) ?? "";
      if (!/Tiro/.test(opp)) await fail(`the opponent should be Tiro: "${opp.slice(0, 60)}"`);
      await tapEl(p.locator(".pm-start"));
    }
    await p.waitForSelector(IN_GAME, { timeout: 8000 });
    await p.waitForFunction(() => localStorage.getItem("legio.playGame"), null, { timeout: 5000 }).catch(() => undefined);
    // how this game ends unless the board ends it first
    const plan = R();
    const giveUpAt = 10 + Math.floor(R() * 50);
    const planned = plan < 0.12 ? "resign" : plan < 0.24 ? "offer" : "play";
    const cap = 220;
    let offered = false;
    let kind = null;
    for (let n = 0; n < 600; n++) {
      g = await savedGame();
      if (!g) await fail("a game in Play has no save");
      const c = replay(g);
      if (g.outcome || c.isGameOver()) break;
      const plies = g.uci.length;
      if (!friend && c.turn() !== g.side) {
        // the bot's turn
        const moved = await p.waitForFunction((k) => (JSON.parse(localStorage.getItem("legio.playGame") ?? "null")?.uci.length ?? 0) > k, plies, { timeout: 20000 }).then(() => true, () => false);
        if (!moved) await fail(`Tiro did not reply within 20 s (ply ${plies}, ${c.fen()})`);
        continue;
      }
      // a tab switch in the middle of the game: the game must come back the same
      if (plies > 4 && R() < 0.04) {
        await tabTo(pick(["Home", "Learn", "Battle"]));
        await checkAll("a tab away mid-game");
        await tabTo("Play");
        const back = await savedGame();
        if (!back || back.uci.join() !== g.uci.join() || back.startFen !== g.startFen) await fail(`after a tab switch the game changed (${g.uci.length} → ${back?.uci.length} plies)`);
        if (!(await p.locator(IN_GAME).count())) await fail("after a tab switch Play shows no game");
        stats.tabSwitch++;
        steps.push("tab away and back mid-game");
        await checkAll("tab back to Play");
      }
      const moveNo = Math.floor(plies / 2);
      const wantsEnd = (planned !== "play" && moveNo >= giveUpAt) || plies >= cap;
      if (wantsEnd && (planned === "offer" || (plies >= cap && !offered)) && !offered) {
        offered = true;
        await openMore();
        await tapEl(p.locator("#play-more").getByRole("button", { name: /^Offer a draw/ }));
        steps.push(`offer a draw at move ${moveNo}`);
        if (friend) {
          await p.waitForSelector(".offer[role=alertdialog]");
          await tapEl(p.locator(".offer").getByRole("button", { name: "Accept" }));
        } else {
          await p.waitForFunction(() => /Draw agreed|declines the draw/.test(document.querySelector(".view.play")?.textContent ?? ""), null, { timeout: 10000 }).catch(() => undefined);
        }
        await p.waitForTimeout(300);
        const after = await savedGame();
        if (after?.outcome) {
          kind = "agreed";
          break;
        }
        continue;
      }
      if (wantsEnd && (planned === "resign" || plies >= cap)) {
        await openMore();
        await tapEl(p.locator("#play-more").getByRole("button", { name: /^Resign/ }));
        await tapEl(p.locator("#play-more").getByRole("button", { name: "Tap again to resign" }));
        await p.waitForTimeout(300);
        if (!(await savedGame())?.outcome) await fail(`Resign, Tap again to resign: the game did not end (move ${moveNo})`);
        kind = "resign";
        steps.push(`resign at move ${moveNo}`);
        break;
      }
      const m = choose(c);
      // the Move by setting: tap only, drag only (a tap on a target doesn't move, by design) or both
      const by = (await p.evaluate(() => localStorage.getItem("legio.moveBy"))) ?? "both";
      const useTap = by === "tap" || (by !== "drag" && R() < 0.6);
      const tapMove = async () => {
        if (!(await p.locator(`.view.play .stage [data-sq="${m.from}"].sq--selected`).count())) await tapEl(p.locator(`.view.play .stage [data-sq="${m.from}"]`));
        await tapEl(p.locator(`.view.play .stage [data-sq="${m.to}"]`));
      };
      const PIECE = { q: "Queen", r: "Rook", b: "Bishop", n: "Knight" };
      const grown = (k) => (JSON.parse(localStorage.getItem("legio.playGame") ?? "null")?.uci.length ?? 0) > k;
      // one try: the move, then the picker for a promotion; true when the save has the move
      const attempt = async () => {
        if (useTap) await tapMove();
        else await dragSq(m.from, m.to);
        if (m.promotion) {
          const box = p.locator(".promo-pick-box");
          // the picker, or (a missed tap / drag) nothing
          if (!(await box.waitFor({ timeout: 2500 }).then(() => true, () => false))) return false;
          await tapEl(box.locator(`.promo-choice[aria-label="${PIECE[m.promotion]}"]`));
        }
        return p.waitForFunction(grown, plies, { timeout: 5000 }).then(() => true, () => false);
      };
      steps.push(`game move ${m.san}`);
      // a drag can end a pixel off and WebKit's emulated touch sometimes drops a tap: one more try the same way
      if (!(await attempt()) && !(await attempt())) {
        // a picker left open by a promotion that never got its piece is a finding of its own
        const open = await p.locator(".promo-pick-box").count();
        await fail(`the legal move ${m.san} (${m.from}${m.to}, by ${useTap ? "tap" : "drag"}, Move by "${by}") was not taken twice${open ? " (the promotion picker is open)" : ""} (${c.fen()})`);
      }
      if (n % 6 === 0) await checkAll(`game move ${m.san}`);
    }
    // the end: what the board or the buttons say must match the game
    await p.waitForTimeout(500);
    g = await savedGame();
    const c = replay(g);
    if (!kind) kind = c.isCheckmate() ? "mate" : c.isStalemate() ? "stalemate" : c.isGameOver() ? "draw" : g.outcome ? (/agreed/.test(g.outcome.text) ? "agreed" : "resign") : null;
    if (!kind) await fail("the game loop ended without an ending");
    const status = (await p.locator(".view.play .status").first().textContent().catch(() => "")) ?? "";
    const mover = c.turn();
    const want = {
      mate: friend ? /Checkmate\. .+ wins!/ : mover === g.side ? /Checkmate\. Tiro wins\./ : /Checkmate\. You win!/,
      stalemate: /Draw: stalemate/,
      draw: /Draw: (threefold repetition|insufficient material|50-move rule|fifty|repetition)/i,
      resign: friend ? /resigned\. .+ wins\./ : /You resigned\. Tiro wins\./,
      agreed: /Draw agreed\./,
    }[kind];
    if (!want.test(status)) await fail(`ending "${kind}": the status says "${status}"`);
    stats[kind]++;
    stats.games++;
    lastOutcome = `${g.startFen}|${g.uci.join(" ")}`;
    steps.push(`game over: ${kind} after ${g.uci.length} plies (${friend ? "friend" : ladder ? "ladder" : "Tiro"})`);
    if (!shot.has(kind)) {
      shot.add(kind);
      await p.screenshot({ path: `${OUT}${name}-end-${kind}.png` }).catch(() => undefined);
    }
    await checkAll(`game over: ${kind}`);
    // the ladder after a win at Tiro
    const won = kind === "mate" && mover !== g.side;
    if (ladder && won && g.startFrom !== "standard") await fail(`a "ladder" full game was not normal chess (startFrom ${g.startFrom})`);
    if (ladder && won) {
      const L = JSON.parse((await p.evaluate(() => localStorage.getItem("legio.ladder"))) ?? "null");
      if (L?.step !== 1) await fail(`a ladder win over Tiro: the ladder is at step ${L?.step}, not 1 (Miles)`);
      if (!(await p.getByRole("button", { name: /New game · vs Miles/ }).count())) await fail("a ladder win over Tiro: no \"New game · vs Miles\"");
      stats.ladderUp++;
    }
    // the one-time "Want a coach?" sheet comes 1.2 s after the first finished game: a player answers it
    if (!friend) {
      const offer = p.getByRole("button", { name: "No thanks" });
      if (await offer.waitFor({ timeout: 2000 }).then(() => true, () => false)) {
        const ans = pick(["Yes, quietly", "Yes, chatty", "No thanks"]);
        await tapEl(p.getByRole("button", { name: ans }));
        await p.waitForTimeout(400);
        stats.coachOffer = ans;
        steps.push(`coach offer: ${ans}`);
      }
    }
    // then: a rematch, other settings, or nothing
    const next = R();
    if (next < 0.5) {
      const again = p.locator(".view.play").getByRole("button", { name: /^New game/ }).first();
      await again.evaluate((e) => e.scrollIntoView({ block: "center" }));
      await p.waitForTimeout(300);
      await tapEl(again);
      if (!(await p.waitForSelector(IN_GAME, { timeout: 3000 }).then(() => true, () => false))) {
        // the tap missed (a toast or the Coach offer over it?): note it with a screenshot, then a plain click
        stats.missedTaps++;
        await p.screenshot({ path: `${OUT}${name}-seed${seed}-missed-newgame-${stats.missedTaps}.png` }).catch(() => undefined);
        await again.click({ timeout: 4000 }).catch(() => undefined);
        await p.waitForSelector(IN_GAME, { timeout: 4000 }).catch(() => undefined);
      }
      await p.waitForTimeout(400);
      const fresh = await savedGame();
      if (!fresh || fresh.outcome || (fresh.uci.length > 1)) await fail(`New game after the end did not start a fresh game (${fresh?.uci.length} plies, outcome ${JSON.stringify(fresh?.outcome)})`);
      stats.rematch++;
      steps.push("new game (rematch)");
    } else if (next < 0.75) {
      await tapEl(p.getByRole("button", { name: "Change settings" }));
      steps.push("change settings");
    }
    return `full game: ${kind}`;
  }
  ACTIONS.push([14, "full game", fullGame]);
  const total = ACTIONS.reduce((n, a) => n + a[0], 0);
  let ladderBefore = 0;

  await go("/");
  const end = Date.now() + MINUTES * 60_000;
  let games = 0;
  let lastOutcome = null;
  while (Date.now() < end) {
    let r = R() * total;
    let a = ACTIONS.find((x) => (r -= x[0]) < 0) ?? ACTIONS[0];
    // in a game, a player mostly keeps playing (so games get finished)
    if (p.url().includes("view=play") && R() < 0.75 && (await p.locator(IN_GAME).count())) a = ACTIONS.find((x) => x[1] === "move");
    let what;
    try {
      what = await a[2]();
    } catch (e) {
      if (/step \d+:/.test(String(e))) throw e;
      what = `${a[1]} (skipped: ${String(e).split("\n")[0].slice(0, 80)})`;
    }
    steps.push(what);
    await checkAll(what);
    // the ladder after a counted win
    const sg = JSON.parse((await p.evaluate(() => localStorage.getItem("legio.playGame")).catch(() => null)) ?? "null");
    // a finished game: resigned / agreed (outcome) or over on the board (mate, stalemate, …)
    const overOnBoard = (() => {
      if (!sg) return false;
      const c = new Chess(sg.startFen);
      for (const u of sg.uci) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      return c.isGameOver();
    })();
    const endKey = sg && (sg.outcome || overOnBoard) ? `${sg.startFen}|${sg.uci.join(" ")}` : null;
    if (endKey && endKey !== lastOutcome) {
      lastOutcome = endKey;
      games++;
      if (sg.ladderGame && sg.outcome?.winner === sg.side) {
        const now = JSON.parse((await p.evaluate(() => localStorage.getItem("legio.ladder"))) ?? "null");
        if (now && now.step < ladderBefore && now.step !== 13) await fail(`a ladder win moved the ladder down (${ladderBefore} → ${now.step})`);
      }
    }
  }
  await browser.close();
  const skipped = steps.filter((x) => x.startsWith("full game (skipped")).length;
  const sum = { browser: name, seed, minutes: MINUTES, base: BASE, steps: steps.length, gamesFinished: games + stats.games, otherGames: games, fullGames: stats, fullGamesSkipped: skipped, transientOverflows: overflows };
  writeFileSync(`${OUT}${name}-seed${seed}-summary.json`, JSON.stringify({ ...sum, log: steps }, null, 1));
  return sum;
}

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const runs = [];
if (WHICH !== "webkit") runs.push(["chrome-pixel7", () => chromium.launch({ executablePath: CHROME }), devices["Pixel 7"], SEED]);
if (WHICH !== "chrome") runs.push(["webkit-iphone13", () => webkit.launch(), devices["iPhone 13"], SEED]);
let bad = 0;
for (const [n, l, d, s] of runs) {
  try {
    const r = await walk(n, l, d, s);
    const f = r.fullGames;
    console.log(`PASS ${n}: ${r.steps} steps, ${r.gamesFinished} games finished (played to the end: ${f.games} = mate ${f.mate}, stalemate ${f.stalemate}, draw ${f.draw}, resign ${f.resign}, agreed ${f.agreed}; rematches ${f.rematch}, tab switches ${f.tabSwitch}, ladder up ${f.ladderUp}; missed New game taps ${f.missedTaps}; taps still covered after scrolling ${f.coveredTaps}; coach offer answered: ${f.coachOffer}; other ${r.otherGames}; brief overflows ${r.transientOverflows.length}; full-game steps skipped ${r.fullGamesSkipped}), seed ${s}, ${MINUTES} min`);
  } catch (e) {
    bad++;
    console.log(`FAIL ${String(e)}`);
  }
}
process.exit(bad ? 1 : 0);
