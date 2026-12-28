// Phone pixel check (desktop layout, 28 Dec 2026): the same phone screens from two builds at 360 and 390, Dark / Light /
// Legion wood, reduced motion and a fixed clock, full-page shots side by side for a pixel diff (scripts/phone-pixels.py).
// BEFORE = a build of the commit before the change, AFTER = this build; SELF=1 shoots BEFORE twice (the noise floor:
// a few screens differ between two runs of the same build).
//   BEFORE=http://localhost:4177 AFTER=http://localhost:4173 OUT=… node scripts/phone-pixels.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";
const OUT = process.env.OUT; mkdirSync(OUT, { recursive: true });
const BEFORE = process.env.BEFORE ?? "http://localhost:4177";
const AFTER = process.env.AFTER ?? "http://localhost:4173";
const BASES = process.env.SELF ? { before: BEFORE, after: BEFORE } : { before: BEFORE, after: AFTER };
const b = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const SCREENS = [["home", "/"], ["battle", "/?view=build"], ["play", "/?view=play"], ["game", "/?view=play", async (p) => { await p.locator(".pm-start").click(); await p.waitForTimeout(800); }], ["march", "/?view=learn&sec=march"], ["puzzles", "/?view=learn&sec=puzzles"], ["lessons", "/?view=learn&sec=lessons"], ["settings", "/?view=about"], ["drawer", "/", async (p) => { await p.locator(".menu-btn").click(); await p.waitForTimeout(500); }]];
for (const [w, h] of [[360, 800], [390, 844]]) for (const theme of ["dark", "light", "legionwood"]) for (const [tag, base] of Object.entries(BASES)) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => r.abort());
  await ctx.addInitScript((t) => { if (sessionStorage.getItem("s")) return; sessionStorage.setItem("s", "1"); localStorage.setItem("legio.iconTip", "1"); localStorage.setItem("legio.theme", t); if (t === "legionwood") localStorage.setItem("legio.woodbg", "1"); }, theme);
  const p = await ctx.newPage();
  await p.clock.install({ time: new Date("2026-12-28T04:00:00Z") });
  for (const [n, url, act] of SCREENS) {
    await p.goto(base + url); await p.waitForTimeout(900);
    if (act) await act(p);
    await p.screenshot({ path: `${OUT}${tag}-${n}-${theme}-${w}.png`, fullPage: true, animations: "disabled" });
  }
  await ctx.close();
}
await b.close();
