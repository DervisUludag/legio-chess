// Phone-size screenshots of the main screens (and an end-to-end smoke test of the engine flows).
// Needs a running preview server: npm run build && npm run preview -- --port 4173
// Uses the locally installed Google Chrome through playwright-core. Output: screenshots/*.png
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = new URL("../screenshots/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
const shot = (name, fullPage = false) => page.screenshot({ path: `${OUT}${name}.png`, fullPage });
const sq = (s) => page.locator(`button.sq[aria-label^="${s}"]`).first();

// 1. Home
await page.goto(`${BASE}/`);
await page.waitForSelector(".daily");
await shot("01-home");

// 2. Army builder with a preset from the videos
await page.goto(`${BASE}/?battle=queen-vs-3-minors`);
await page.waitForSelector(".palette");
await shot("02-army-builder");

// 3. Simulation: 2 fast games
await page.goto(`${BASE}/?battle=queen-vs-3-minors&view=sim`);
await page.getByRole("button", { name: "2", exact: true }).click();
await page.getByRole("button", { name: /^Fast/ }).click();
await page.getByRole("button", { name: "Start the simulation" }).click();
await page.waitForSelector(".status", { timeout: 20000 });
await page.waitForTimeout(4000);
await shot("03a-simulation-live");
await page.waitForSelector(".verdict", { timeout: 300000 });
await page.evaluate(() => window.scrollTo(0, 0));
await shot("03-simulation-result");

// 4. Share card from the result
await page.getByRole("button", { name: "Share the result" }).click();
await page.waitForSelector(".card-preview", { timeout: 20000 });
await page.waitForTimeout(500);
await shot("04-share-card");
await page.getByRole("button", { name: "Close" }).click();

// 5. Play normal chess vs Stockfish
await page.goto(`${BASE}/?view=play`);
await page.getByRole("button", { name: "Start the game" }).click();
await sq("e2").click();
await sq("e4").click();
await page.waitForFunction(() => document.querySelectorAll(".moves li").length >= 1 && document.querySelector(".moves li")?.textContent?.trim().split(/\s+/).length === 2, null, { timeout: 30000 });
await sq("g1").click();
await page.waitForTimeout(300);
await shot("05-play-vs-engine");

// 6. Learn: tactics puzzle
await page.goto(`${BASE}/`);
await page.getByRole("button", { name: /Learn/ }).first().click();
await page.getByRole("button", { name: /Tactics/ }).click();
await sq("b5").click();
await sq("c7").click();
await page.waitForSelector(".verdict--ok", { timeout: 5000 });
await shot("06-learn-tactics");

await browser.close();
console.log(errors.length ? `console errors:\n${errors.join("\n")}` : "no console errors");
