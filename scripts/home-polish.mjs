// Home polish (Derviş, 27 Dec 2026): Edit armies is a quill button beside Watch the fight; the countdown is a
// medallion at the top right of Today's battle (hourglass, time, a ring of the day gone; "Short today" on a video
// day). 13 themes (wood with the wood background) at 390 on a normal day, and a video day with a long title
// ("Queen vs Knight + Bishop + 3 Pawns") at 360 and 390: the medallion never touches the title or the banners,
// nothing overflows, the quill is ≥ 44 px and opens the editor.   BASE=http://localhost:4173 OUT=… node scripts/home-polish.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/home-polish/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const report = [];
const expect = (c, m) => c || errors.push(m);
const THEMES = ["dark", "light", "steel", "neon", "emerald", "ice", "blossom", "mint", "lilac", "legionwood", "walnut", "ebony", "greenwood"];
const WOOD = new Set(["legionwood", "walnut", "ebony", "greenwood"]);
const NORMAL = new Date("2026-12-27T04:00:00Z"); // 20 h left in the UTC day
const VIDEO = new Date("2026-12-30T02:00:00Z"); // CHS-015 went out 29 Dec 12:00 Phoenix (19:00 UTC): 17 h left

async function open(theme, w, h, at, extra = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, ...extra });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => r.abort());
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.iconTip", "1");
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
  }, { "legio.theme": theme, ...(WOOD.has(theme) ? { "legio.woodbg": "1" } : {}) });
  const p = await ctx.newPage();
  await p.clock.install({ time: at });
  p.on("pageerror", (e) => errors.push(`${theme}: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && !/502|ERR_|net::|Failed to load resource/.test(m.text()) && errors.push(`${theme}: ${m.text()}`));
  await p.goto(`${BASE}/`);
  await p.waitForSelector(".next-badge");
  await p.waitForTimeout(300);
  return { ctx, p };
}
const overlap = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
async function checks(p, w, tag) {
  const r = await p.evaluate(() => {
    const R = (e) => e.getBoundingClientRect().toJSON();
    const badge = document.querySelector(".next-badge");
    return {
      badge: R(badge),
      title: R(document.querySelector("#featured-title")),
      titleText: document.querySelector("#featured-title").textContent,
      vex: [...document.querySelectorAll(".featured .vex, .featured .vex-btn")].map(R),
      card: R(document.querySelector(".featured")),
      name: badge.getAttribute("aria-label"),
      label: badge.textContent,
      edit: (() => { const b = document.querySelector(".featured__go .ibtn"); return { ...R(b), name: b.getAttribute("aria-label") }; })(),
      go: R(document.querySelector(".featured__go .btn--primary")),
      oldLink: [...document.querySelectorAll(".featured button")].some((b) => b.textContent.trim() === "Edit armies"),
      oldLine: /New battle in/.test(document.querySelector(".featured").textContent),
      wide: document.documentElement.scrollWidth,
      gap: document.querySelector(".play-card").getBoundingClientRect().top - document.querySelector(".featured").getBoundingClientRect().bottom,
    };
  });
  expect(!overlap(r.badge, r.title), `${tag}: medallion touches the title`);
  expect(r.vex.every((v) => !overlap(r.badge, v)), `${tag}: medallion touches a banner`);
  expect(r.badge.right <= r.card.right + 0.5, `${tag}: medallion leaves the card`);
  expect(r.wide <= w, `${tag}: page ${r.wide} px wide`);
  expect(r.edit.width >= 44 && r.edit.height >= 44 && r.edit.name === "Edit armies", `${tag}: quill ${r.edit.width}×${r.edit.height} "${r.edit.name}"`);
  expect(Math.abs(r.edit.top - r.go.top) < 6, `${tag}: quill not beside Watch the fight`);
  expect(!r.oldLink && !r.oldLine, `${tag}: old link or countdown line still there`);
  return r;
}
const shotCard = async (p, path) => {
  const box = await p.evaluate(() => {
    const f = document.querySelector(".featured").getBoundingClientRect();
    const c = document.querySelector(".play-card").getBoundingClientRect();
    return { x: 0, y: f.top + window.scrollY - 8, width: document.documentElement.clientWidth, height: c.bottom - f.top + 16 };
  });
  await p.screenshot({ path, clip: box, fullPage: true });
};

for (const t of THEMES) {
  const { ctx, p } = await open(t, 390, 844, NORMAL);
  const r = await checks(p, 390, `${t} 390`);
  expect(r.name === "New battle in 20 hours" && /New in/.test(r.label), `${t}: badge "${r.name}" / "${r.label}"`);
  await shotCard(p, `${OUT}${t}-390.png`);
  if (t === "dark" || t === "legionwood") await p.screenshot({ path: `${OUT}${t}-390-home.png` });
  report.push(`${t} 390: medallion "${r.name}", clear of title and banners, gap to the Play card ${Math.round(r.gap)} px`);
  await ctx.close();
}
for (const t of ["dark", "legionwood", "light", "walnut"])
  for (const [w, h] of [[390, 844], [360, 800]]) {
    const { ctx, p } = await open(t, w, h, VIDEO);
    const r = await checks(p, w, `${t} ${w} video`);
    expect(/Short today/.test(r.label) && /^Short today, \d+ hours left$/.test(r.name), `${t} ${w} video: badge "${r.name}" / "${r.label}"`);
    expect(/Queen vs Knight/.test(r.titleText), `${t} ${w} video: not the long title (${r.titleText})`);
    await shotCard(p, `${OUT}${t}-${w}-video-long-title.png`);
    report.push(`${t} ${w} video day: "${r.titleText.trim()}" wraps beside "${r.name}"`);
    await ctx.close();
  }
// the quill opens the editor with today's battle; reduced motion keeps the hourglass still
{
  const { ctx, p } = await open("dark", 390, 844, NORMAL);
  const title = (await p.locator("#featured-title").textContent()).trim();
  await p.getByRole("button", { name: "Edit armies" }).click();
  await p.waitForSelector(".quick-bar");
  expect((await p.evaluate(() => new URL(location.href).searchParams.get("view"))) === "build" || (await p.locator(".builder, .view.build, .edit-go").count()), "quill: the editor did not open");
  report.push(`quill → the editor with "${title}"`);
  await ctx.close();
  const rm = await open("dark", 390, 844, NORMAL, { reducedMotion: "reduce" });
  expect((await rm.p.locator(".next-badge__disc .ico").evaluate((e) => getComputedStyle(e).animationName)) === "none", "reduced motion: the hourglass still turns");
  const anim = await open("dark", 390, 844, NORMAL);
  expect((await anim.p.locator(".next-badge__disc .ico").evaluate((e) => getComputedStyle(e).animationName)) === "sand-turn", "the hourglass has no turn");
  report.push("hourglass turns once a minute; still under reduced motion");
  await rm.ctx.close();
  await anim.ctx.close();
}

await browser.close();
console.log(report.join("\n"));
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Home polish: all checks pass.");
