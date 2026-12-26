// Two phones, one game by link: A (Dark) creates the link, B (Light) opens it, Fool's mate, B reloads
// in between (reconnect). Needs `npm run rooms` (:8787) and `npm run preview -- --port 4173`.
// Output: screenshots/online/*.png
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = new URL("../screenshots/online/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const phone = async (theme) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript((t) => localStorage.setItem("legio.theme", t), theme);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${theme}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${theme}: ${m.text()}`));
  page.sq = (s) => page.locator(`button.sq[aria-label^="${s}"]`).first();
  page.shot = (n) => page.screenshot({ path: `${OUT}${n}.png` });
  page.move = async (a, b) => { await page.sq(a).click(); await page.sq(b).click(); };
  return page;
};
const A = await phone("dark");
const B = await phone("light");

await A.goto(`${BASE}/?view=play`);
await A.locator("details.sheet > summary").first().click();
await A.getByRole("radio", { name: /A friend online/ }).click();
await A.getByRole("radio", { name: "White", exact: true }).click();
await A.shot("01-play-online-setup");
await A.getByRole("button", { name: /Create a game link/ }).click();
await A.waitForSelector(".invite");
await A.waitForFunction(() => document.querySelector(".status")?.textContent?.includes("Waiting for your friend"));
await A.shot("02-waiting-for-friend");
const link = await A.locator(".invite input").inputValue();
console.log("link", link);
await B.goto(link.replace(/^https?:\/\/[^/]+/, BASE));
await B.waitForFunction(() => document.querySelector(".status")?.textContent?.includes("White is thinking"));
await A.waitForFunction(() => document.querySelector(".status")?.textContent?.includes("Your move"));
await B.shot("03-friend-joined");
await A.move("f2", "f3");
await B.waitForFunction(() => document.querySelector(".status")?.textContent?.includes("Your move"));
await B.move("e7", "e5");
await A.waitForFunction(() => document.querySelector(".status")?.textContent?.includes("Your move"));
await A.move("g2", "g4");
// B drops and comes back: same seat, same position
await B.reload();
await B.waitForFunction(() => document.querySelector(".status")?.textContent?.includes("Your move (Black)"));
await B.shot("04-friend-after-reload");
await B.move("d8", "h4");
await A.waitForFunction(() => document.querySelector(".status")?.textContent?.includes("Checkmate"));
await B.waitForFunction(() => document.querySelector(".status")?.textContent?.includes("You win"));
await A.evaluate(() => window.scrollTo(0, 0));
await A.shot("05-white-lost");
await B.shot("06-black-won");
const a = await A.locator(".status").textContent();
const b = await B.locator(".status").textContent();
console.log("A:", a, "| B:", b);
await browser.close();
console.log(errors.length ? `console errors:\n${errors.join("\n")}` : "no console errors");
