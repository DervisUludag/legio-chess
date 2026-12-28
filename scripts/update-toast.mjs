// "New version available": a page controlled by build A; build B's sw.js appears on the server (its cache name
// changes, as each real build's does); coming back to the tab checks for it, the new worker installs and waits,
// the toast shows (no reload by itself); Reload swaps to B (B's cache present, A's gone) and the Play game is still
// there. Chrome, then WebKit if its service workers run.   DIR=<a built dist copy> PORT=4176 node scripts/update-toast.mjs
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { chromium, webkit } from "playwright-core";

const DIR = process.env.DIR;
const PORT = process.env.PORT ?? "4176";
const OUT = process.env.OUT ?? new URL("../screenshots/update/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const BASE = `http://localhost:${PORT}`;
const errors = [];
const report = [];
const expect = (c, m) => c || errors.push(m);
const swPath = `${DIR}/sw.js`;
const A = readFileSync(swPath, "utf8");
const hashA = A.match(/legio-([a-z0-9]+)/)[1];
const server = spawn("npx", ["vite", "preview", "--port", PORT, "--outDir", DIR, "--bypass-lock", "--strictPort"], { stdio: "ignore" });
await new Promise((r) => setTimeout(r, 2500));

async function run(engine, name) {
  writeFileSync(swPath, A);
  const browser = await engine.launch(name === "chrome" ? { executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" } : {});
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, ...(name === "chrome" ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript(() => {
    sessionStorage.setItem("legio.updateEvery", "1");
    localStorage.setItem("legio.iconTip", "1");
    localStorage.setItem("legio.theme", "dark");
  });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  await p.goto(`${BASE}/?view=play`);
  const sw = await p.waitForFunction(() => navigator.serviceWorker?.controller !== null && navigator.serviceWorker.controller !== undefined, null, { timeout: 15000 }).then(() => true, () => false);
  if (!sw) {
    report.push(`${name}: no service worker control in this engine (skipped)`);
    await browser.close();
    return;
  }
  // a game in progress (the reload must keep it)
  await p.getByRole("button", { name: /Play a friend · same phone/ }).click();
  await p.locator('.board [aria-label^="e2 "]').click();
  await p.locator('.board [aria-label="e4"]').click();
  await p.waitForTimeout(300);
  const reloads = [];
  p.on("framenavigated", (f) => f === p.mainFrame() && reloads.push(Date.now()));
  // build B on the server, then the tab comes back to the screen
  writeFileSync(swPath, A.replace(`legio-${hashA}`, `legio-${hashA}b`));
  await p.evaluate(() => {
    window.dispatchEvent(new Event("focus"));
  });
  const shown = await p.waitForSelector(".update-toast", { timeout: 20000 }).then(() => true, () => false);
  expect(shown, `${name}: no toast after build B`);
  if (!shown) {
    await browser.close();
    return;
  }
  await p.waitForTimeout(1500);
  expect(!reloads.length, `${name}: the page reloaded by itself`);
  expect(/New version available/.test(await p.locator(".update-toast").textContent()) && /Your game is saved/.test(await p.locator(".update-toast").textContent()), `${name}: toast text`);
  await p.screenshot({ path: `${OUT}${name}-toast.png` });
  await p.locator(".update-toast").getByRole("button", { name: "Reload" }).click();
  await p.waitForEvent("load", { timeout: 15000 });
  await p.waitForTimeout(1200);
  const keys = await p.evaluate(() => caches.keys());
  expect(keys.includes(`legio-${hashA}b`) && !keys.includes(`legio-${hashA}`), `${name}: caches after reload ${keys.join(", ")}`);
  expect(!(await p.locator(".update-toast").count()), `${name}: toast still there after the reload`);
  await p.goto(`${BASE}/?view=play`);
  await p.waitForSelector(".status");
  const g = await p.evaluate(() => JSON.parse(localStorage.getItem("legio.playGame") ?? "null"));
  expect(g && g.uci[0] === "e2e4", `${name}: the game was lost (${JSON.stringify(g?.uci)})`);
  await p.screenshot({ path: `${OUT}${name}-after-reload.png` });
  report.push(`${name}: build B found on focus → toast (no auto-reload) → Reload → cache legio-${hashA}b (A's removed), the friend game (e4) still there`);
  await browser.close();
}
await run(chromium, "chrome");
await run(webkit, "webkit").catch((e) => report.push(`webkit: could not run (${e.message.split("\n")[0]})`));
writeFileSync(swPath, A);
server.kill();
console.log(report.join("\n"));
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Update toast: all checks pass.");
