// Promotion by touch (found by test:monkey, 29 Dec 2026): on a phone the click that follows the tap on the promotion
// square landed on the picker's backdrop, which had just opened under the finger, and cancelled it at once: the pawn
// could not promote by tap. Checks with real touch taps (Chrome Pixel 7, WebKit iPhone 13), a friend game on this
// phone from d7: tap d7, tap d8 → the picker stays open → Knight → d8 is a white knight; Undo; a press on the
// backdrop still cancels (no move); a drag to d8 → the picker → Queen.   BASE=… OUT=… node scripts/promo-tap.mjs
import { mkdirSync } from "node:fs";
import { chromium, devices, webkit } from "playwright-core";

const BASE = (process.env.BASE ?? "http://localhost:4173").replace(/\/$/, "");
const OUT = process.env.OUT ?? new URL("../screenshots/promo-tap/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const FEN = "8/3P2pk/8/8/8/8/1K6/8 w - - 0 1";
let passed = 0;
const ok = (c, m) => {
  if (!c) throw new Error(`FAIL ${m}`);
  passed++;
  console.log("ok ", m);
};

async function run(name, launch, device) {
  const browser = await launch();
  const ctx = await browser.newContext({ ...device, serviceWorkers: "block" });
  await ctx.addInitScript((f) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.iconTip", "1");
    localStorage.setItem(
      "legio.playGame",
      JSON.stringify({ v: 1, mode: "friend", startFen: f, startFrom: "standard", nameW: "White", nameB: "Black", side: "w", odds: "none", exactDepth: 0, gameStep: 0, ladderGame: false, uci: [], evals: {}, outcome: null, undos: 0, paid: false, ladderLine: "", hint: null, evalText: "", flipped: false }),
    );
  }, FEN);
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(`${BASE}/?view=play`);
  await p.waitForSelector(".view.play .toolbar--icons");
  const centre = async (sel) => {
    const b = await p.locator(sel).first().boundingBox();
    return [b.x + b.width / 2, b.y + b.height / 2];
  };
  const tapAt = async (sel) => p.touchscreen.tap(...(await centre(sel)));
  const sq = (s) => `.view.play .stage [data-sq="${s}"]`;
  const uci = () => p.evaluate(() => JSON.parse(localStorage.getItem("legio.playGame") ?? "null")?.uci ?? []);

  // 1. tap, tap: the picker stays
  await tapAt(sq("d7"));
  await tapAt(sq("d8"));
  await p.waitForTimeout(500);
  ok((await p.locator(".promo-pick-box").count()) === 1, `${name}: tap d7, tap d8 → the picker stays open`);
  await p.screenshot({ path: `${OUT}${name}-1-picker.png` });
  await tapAt('.promo-choice[aria-label="Knight"]');
  await p.waitForTimeout(400);
  ok((await uci()).join() === "d7d8n", `${name}: Knight → the move d7d8n`);
  ok((await p.locator(sq("d8")).getAttribute("data-label")) === "d8 wN", `${name}: d8 is a white knight`);
  // 2. undo, then a press on the backdrop cancels
  await tapAt('.view.play .toolbar [aria-label="Take back the last move"]');
  await p.waitForTimeout(400);
  ok((await uci()).length === 0, `${name}: Undo takes it back`);
  await tapAt(sq("d7"));
  await tapAt(sq("d8"));
  await p.waitForSelector(".promo-pick-box");
  const box = await p.locator(".promo-pick-box").boundingBox();
  // a point on the backdrop, below the box
  await p.touchscreen.tap(box.x + box.width / 2, Math.min(box.y + box.height + 60, p.viewportSize().height - 10));
  await p.waitForTimeout(400);
  ok((await p.locator(".promo-pick-box").count()) === 0 && (await uci()).length === 0, `${name}: a tap on the backdrop still cancels (no move)`);
  // 3. a drag to d8 (pointer events) → the picker → Queen
  const [ax, ay] = await centre(sq("d7"));
  const [bx, by] = await centre(sq("d8"));
  await p.mouse.move(ax, ay);
  await p.mouse.down();
  for (let i = 1; i <= 6; i++) await p.mouse.move(ax + ((bx - ax) * i) / 6, ay + ((by - ay) * i) / 6);
  await p.mouse.up();
  await p.waitForTimeout(500);
  ok((await p.locator(".promo-pick-box").count()) === 1, `${name}: a drag to d8 → the picker`);
  await tapAt('.promo-choice[aria-label="Queen"]');
  await p.waitForTimeout(400);
  ok((await uci()).join() === "d7d8q", `${name}: Queen → d7d8q`);
  await p.screenshot({ path: `${OUT}${name}-3-queen.png` });
  if (errors.length) throw new Error(`page errors: ${errors.join("; ")}`);
  await browser.close();
}

await run("chrome", () => chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" }), devices["Pixel 7"]);
await run("webkit", () => webkit.launch(), devices["iPhone 13"]);
console.log(`Promotion by tap: all ${passed} checks passed`);
