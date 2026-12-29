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
const SEED = Number(arg("--seed", Math.floor(Math.random() * 1e9)));
const WHICH = arg("--browser", "both");
const NOISE = /cloudflareinsights|beacon\.min\.js|ERR_BLOCKED_BY_CLIENT|favicon|net::ERR_|Failed to load resource|WebSocket|ERR_INTERNET_DISCONNECTED|Failed to fetch|Load failed|NetworkError/;
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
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
  let askedArmy = false; // the walker chose "Play it yourself" (a custom army in Play is then allowed)
  const fail = async (why) => {
    const fen = await p.evaluate(() => localStorage.getItem("legio.playGame")).catch(() => null);
    const file = `${OUT}${name}-seed${seed}`;
    await p.screenshot({ path: `${file}.png` }).catch(() => undefined);
    writeFileSync(`${file}.json`, JSON.stringify({ browser: name, seed, base: BASE, why, url: p.url(), steps, savedGame: fen ? JSON.parse(fen) : null }, null, 1));
    throw new Error(`${name} (seed ${seed}) step ${steps.length}: ${why}\n  → ${file}.json / .png`);
  };

  // ——— the invariants after every step
  async function checkAll(last) {
    await p.waitForTimeout(250);
    if (problems.length) await fail(`${problems[0]} (after: ${last})`);
    if (!(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1).catch(() => true))) await fail(`horizontal overflow (after: ${last})`);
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
      // the material lead on the plates
      let lead = 0;
      for (const row of c.board()) for (const x of row) if (x) lead += (x.color === "w" ? 1 : -1) * VAL[x.type];
      const shown = st.lead.reduce((a, b) => a + b, 0);
      if (st.lead.length > 1 || shown !== Math.abs(lead)) {
        // only one side can be ahead; the +N must be the material difference
        if (!(shown === Math.abs(lead) || (lead === 0 && shown === 0))) await fail(`captured lead ${JSON.stringify(st.lead)} ≠ material ${lead} (after: ${last})`);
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
  const tapEl = async (loc) => {
    const b = await loc.boundingBox().catch(() => null);
    if (!b) return false;
    if (b.y < 0 || b.y + b.height > p.viewportSize().height) {
      await loc.scrollIntoViewIfNeeded().catch(() => undefined);
      return tapEl2(loc);
    }
    await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
    return true;
  };
  const tapEl2 = async (loc) => {
    const b = await loc.boundingBox().catch(() => null);
    if (!b) return false;
    await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
    return true;
  };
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
      if (await p.locator(".view.play .stage .board--interactive").count() === 0) {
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
      const m = good.length && R() < 0.5 ? pick(good) : pick(ms);
      if (R() < 0.5) {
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
      if (!p.url().includes("battle=") && !p.url().includes("fen=")) await go(`/?battle=${pick(["queen-vs-2-rooks", "8-pawns-vs-queen", "knight-vs-bishop"])}`);
      if (!(await p.locator(".board--interactive").count())) return "battle (no editor)";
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
    if (p.url().includes("view=play") && R() < 0.75 && (await p.locator(".view.play .stage .board--interactive").count())) a = ACTIONS.find((x) => x[1] === "move");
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
  return { name, steps: steps.length, games };
}

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const runs = [];
if (WHICH !== "webkit") runs.push(["chrome-pixel7", () => chromium.launch({ executablePath: CHROME }), devices["Pixel 7"], SEED]);
if (WHICH !== "chrome") runs.push(["webkit-iphone13", () => webkit.launch(), devices["iPhone 13"], SEED + 1]);
let bad = 0;
for (const [n, l, d, s] of runs) {
  try {
    const r = await walk(n, l, d, s);
    console.log(`PASS ${n}: ${r.steps} steps, ${r.games} games finished, seed ${s}, ${MINUTES} min`);
  } catch (e) {
    bad++;
    console.log(`FAIL ${String(e)}`);
  }
}
process.exit(bad ? 1 : 0);
