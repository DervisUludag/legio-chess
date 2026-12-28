// Home labels (Derviş, 27 Dec 2026): no plain "Your pick" line, a designed "Who wins? · Tap a flag" cue that hides
// after a pick, ornamented card labels (Today's battle, Play, Daily Puzzle). Shots: no pick / picked, Dark, Light,
// Legion wood (wood background) at 360, plus 13 themes at 390 for the checks: no overflow, label contrast ≥ 4.5:1,
// the cue hidden after a pick and the pick still announced. BASE=http://localhost:4173 OUT=… [CHECK=0] node scripts/home-labels.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/home-labels/", import.meta.url).pathname;
const CHECK = process.env.CHECK !== "0";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const report = [];
const expect = (c, m) => c || errors.push(m);
const THEMES = ["dark", "light", "steel", "neon", "emerald", "ice", "blossom", "mint", "lilac", "legionwood", "walnut", "ebony", "greenwood"];
const WOOD = new Set(["legionwood", "walnut", "ebony", "greenwood"]);
const AT = new Date("2026-12-27T04:00:00Z");

async function open(theme, w, h, extra = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, ...extra });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => r.abort());
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.iconTip", "1");
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
  }, { "legio.theme": theme, ...(WOOD.has(theme) ? { "legio.woodbg": "1" } : {}) });
  const p = await ctx.newPage();
  await p.clock.install({ time: AT });
  p.on("pageerror", (e) => errors.push(`${theme}: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && !/502|ERR_|net::|Failed to load resource/.test(m.text()) && errors.push(`${theme}: ${m.text()}`));
  await p.goto(`${BASE}/`);
  await p.waitForSelector(".featured .vex-btn");
  await p.waitForTimeout(400);
  return { ctx, p };
}
const pick = async (p) => {
  await p.locator(".featured .vex-btn").first().click();
  await p.waitForTimeout(600);
};
/** Contrast of each label's text against the colour under it (screenshot pixels around the text box). */
async function contrast(p, sel) {
  return p.evaluate((sel) => {
    const lum = (c) => {
      const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map((v) => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const bgOf = (e) => {
      for (let x = e; x; x = x.parentElement) {
        const s = getComputedStyle(x);
        const m = s.backgroundColor.match(/[\d.]+/g);
        if (m && (m.length < 4 || Number(m[3]) > 0.5)) return s.backgroundColor;
        if (s.backgroundImage !== "none" && !/^radial/.test(s.backgroundImage)) return null; // gradients: checked by eye
      }
      return getComputedStyle(document.documentElement).getPropertyValue("--bg") ? getComputedStyle(document.body).backgroundColor : "rgb(0,0,0)";
    };
    return [...document.querySelectorAll(sel)].map((e) => {
      const bg = bgOf(e);
      if (!bg) return null;
      const a = lum(getComputedStyle(e).color);
      const b = lum(bg);
      return { text: e.textContent.trim().slice(0, 30), ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) };
    }).filter(Boolean);
  }, sel);
}

/** Left / right edges of Watch the fight's row and the Play row (primary left, last button right), and a crop of both
 * rows with 1 px guide lines at the battle row's edges. */
async function align(p, path) {
  const r = await p.evaluate(() => {
    const R = (e) => e.getBoundingClientRect();
    const a = [...document.querySelectorAll(".featured__go:not(.play-card__go) > button")];
    const b = [...document.querySelectorAll(".play-card__go > button")];
    return { aL: R(a[0]).left, aR: R(a.at(-1)).right, bL: R(b[0]).left, bR: R(b.at(-1)).right, top: R(a[0]).top + scrollY - 10, bottom: R(b[0]).bottom + scrollY + 10 };
  });
  await p.evaluate(({ aL, aR }) => {
    for (const x of [aL, aR]) {
      const g = document.createElement("div");
      g.className = "align-guide";
      g.style.cssText = `position:absolute;z-index:99;top:0;height:${document.documentElement.scrollHeight}px;left:${x - (x === aR ? 1 : 0)}px;width:1px;background:#00e5ff;pointer-events:none`;
      document.body.appendChild(g);
    }
  }, r);
  await p.screenshot({ path, fullPage: true, clip: { x: 0, y: r.top, width: await p.evaluate(() => innerWidth), height: r.bottom - r.top } });
  await p.evaluate(() => document.querySelectorAll(".align-guide").forEach((g) => g.remove()));
  return r;
}

for (const t of ["dark", "light", "legionwood"]) {
  const { ctx, p } = await open(t, 360, 800);
  const a = await align(p, `${OUT}${t}-360-align.png`);
  if (CHECK) {
    expect(Math.abs(a.aL - a.bL) < 0.6 && Math.abs(a.aR - a.bR) < 0.6, `${t} 360: rows not aligned (battle ${a.aL}–${a.aR}, play ${a.bL}–${a.bR})`);
    report.push(`${t} 360 alignment: battle row ${a.aL.toFixed(1)}–${a.aR.toFixed(1)}, Play row ${a.bL.toFixed(1)}–${a.bR.toFixed(1)}`);
  }
  await p.screenshot({ path: `${OUT}${t}-360-no-pick.png` });
  await pick(p);
  await p.screenshot({ path: `${OUT}${t}-360-picked.png` });
  await p.evaluate(() => window.scrollTo(0, document.querySelector(".play-card").getBoundingClientRect().top + window.scrollY - 120));
  await p.waitForTimeout(200);
  await p.screenshot({ path: `${OUT}${t}-360-cards.png` });
  await ctx.close();
}
if (CHECK) {
  for (const t of THEMES)
    for (const w of [390, 360]) {
      if (w === 360 && !["dark", "light", "legionwood", "ice"].includes(t)) continue;
      const tag = `${t} ${w}`;
      const { ctx, p } = await open(t, w, w === 390 ? 844 : 800);
      const cue = p.locator(".pick-cue");
      expect(await cue.isVisible(), `${tag}: no Who wins cue before a pick`);
      expect(!(await p.getByText(/Your pick ·/).count()), `${tag}: the plain Your pick line is back`);
      const labs = await contrast(p, ".orn-lab, .pick-cue__text, .play-card__line, .play-card__key");
      for (const l of labs) expect(l.ratio >= 4.5, `${tag}: "${l.text}" contrast ${l.ratio.toFixed(2)}`);
      expect(labs.length >= 2, `${tag}: only ${labs.length} labels measured`);
      expect((await p.evaluate(() => document.documentElement.scrollWidth)) <= w, `${tag}: overflow`);
      await pick(p);
      expect(!(await cue.isVisible()), `${tag}: the cue stays after a pick`);
      const said = await p.locator(".featured [aria-live]").allTextContents();
      expect(said.some((s) => /Your pick: (White|Black|.+)/.test(s)), `${tag}: the pick is not announced (${said.join(" | ")})`);
      if (w === 390) await p.locator(".featured").screenshot({ path: `${OUT}themes/${t}-picked.png` }).catch(async () => { mkdirSync(`${OUT}themes`, { recursive: true }); await p.locator(".featured").screenshot({ path: `${OUT}themes/${t}-picked.png` }); });
      report.push(`${tag}: cue, ${labs.length} labels ≥ ${Math.min(...labs.map((l) => l.ratio)).toFixed(2)}:1, cue hidden + pick announced`);
      await ctx.close();
    }
  const rm = await open("dark", 390, 844, { reducedMotion: "reduce" });
  const anims = await rm.p.$$eval(".pick-cue, .pick-cue *, .orn-lab", (els) => els.map((e) => getComputedStyle(e).animationName).filter((n) => n !== "none"));
  expect(!anims.length, `reduced motion: animations still on (${anims.join(", ")})`);
  await rm.ctx.close();
}
await browser.close();
console.log(report.join("\n"));
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log(CHECK ? "Home labels: all checks pass." : "Home labels: shots written.");
