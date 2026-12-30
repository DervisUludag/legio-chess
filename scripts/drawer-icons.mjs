// Drawer icons (Astra, design-lab/astra-drawer-icons; Derviş approved 27 Dec 2026): every drawer row has a 24 px
// aria-hidden icon left of its label, the active row's icon takes the gold row's ink, the account footer has its
// icons (account, sign in / sign out). 13 themes at 390 (signed out), Dark and Legion wood at 360, signed in for
// Dark, Light and Walnut; the Icon guide lists the drawer icons under Navigation. Auth emulator stack (see
// drawer-shots.mjs), real Firebase blocked.   BASE=http://localhost:4173 OUT=… node scripts/drawer-icons.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/drawer-icons/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const report = [];
const expect = (c, m) => c || errors.push(m);
const stamp = Date.now() % 100000;
const THEMES = ["dark", "light", "steel", "neon", "emerald", "ice", "blossom", "mint", "lilac", "legionwood", "walnut", "ebony", "greenwood"];

async function open(theme, w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => (errors.push("real Firebase request"), r.abort()));
  await ctx.addInitScript((t) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.theme", t);
    localStorage.setItem("legio.iconTip", "1");
  }, theme);
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${theme}: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && !/400 \(Bad Request\)|WebSocket/.test(m.text()) && errors.push(`${theme}: ${m.text()}`));
  return { ctx, p };
}
const menu = async (p) => {
  await p.getByRole("button", { name: "Menu" }).click();
  await p.waitForSelector(".drawer--open");
  await p.waitForTimeout(350);
};
/** Every row and account control: icon present, 24 px, hidden from AT, left of the text; active icon = row ink. */
async function rows(p, w, tag) {
  const r = await p.evaluate(() => {
    const rowsEls = [...document.querySelectorAll(".drawer__list > button, .drawer__list > a, .drawer__soon")];
    // (the "Signed in as" line carries the player's avatar instead of an icon since 28 Dec 2026: checked below)
    const acct = [...document.querySelectorAll(".drawer__account--out, .drawer__acct-acts .btn")];
    return [...rowsEls, ...acct].map((e) => {
      const ico = e.querySelector(".ico");
      const svg = ico?.querySelector("svg");
      const text = e.querySelector(".drawer__label, b, span:not(.ico):not(.dot)") ?? e;
      const ir = svg?.getBoundingClientRect();
      return {
        label: e.textContent.trim().replace(/\s+/g, " "),
        has: !!svg,
        size: ir ? [Math.round(ir.width), Math.round(ir.height)] : null,
        hidden: ico?.getAttribute("aria-hidden") === "true",
        left: ir ? ir.right <= text.getBoundingClientRect().left + 1 : false,
        h: e.getBoundingClientRect().height,
        on: e.classList.contains("drawer__tab--on"),
        same: svg ? getComputedStyle(svg).color === getComputedStyle(e).color : false,
      };
    });
  });
  const av = await p.evaluate(() => {
    const row = document.querySelector(".drawer__acct-name");
    if (!row) return null;
    const a = row.querySelector(".drawer__avatar")?.getBoundingClientRect();
    const t = row.querySelector(":scope > span:last-child")?.getBoundingClientRect();
    return { left: Boolean(a && t && a.right <= t.left + 1), size: a ? Math.round(a.width) : 0 };
  });
  if (av) expect(av.left && av.size >= 44, `${tag}: the account line's avatar button is not left of the label or under 44 px (${JSON.stringify(av)})`);
  for (const x of r) {
    expect(x.has && x.hidden, `${tag}: "${x.label}" has no aria-hidden icon`);
    expect(x.size?.[0] === 24 && x.size?.[1] === 24, `${tag}: "${x.label}" icon ${x.size}`);
    expect(x.left, `${tag}: "${x.label}" icon not left of the label`);
    if (x.on) expect(x.same, `${tag}: active "${x.label}" icon not in the gold row's ink`);
  }
  const items = r.map((x) => x.label);
  for (const gone of ["Themes", "Pieces", "Icon guide"]) expect(!items.some((t) => t.startsWith(gone)), `${tag}: "${gone}" is in the drawer`);
  expect((await p.evaluate(() => document.documentElement.scrollWidth)) <= w, `${tag}: page overflows`);
  const cut = await p.$$eval(".drawer__panel *", (els) => els.filter((e) => e.children.length === 0 && !e.closest(".sr-only") && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== "visible").map((e) => `${e.className || e.tagName}:${e.textContent}`));
  expect(!cut.length, `${tag}: cut labels ${cut.join(", ")}`);
  return r.length;
}
const shotDrawer = async (p, path) => p.locator(".drawer__panel").screenshot({ path });

// 13 themes, signed out, 390
for (const t of THEMES) {
  const { ctx, p } = await open(t, 390, 844);
  await p.goto(`${BASE}/`);
  await menu(p);
  await p.waitForSelector("button.drawer__account--out");
  const n = await rows(p, 390, `${t}-390`);
  await shotDrawer(p, `${OUT}${t}-390-signed-out.png`);
  report.push(`${t} 390: ${n} rows with icons, Home row active`);
  await ctx.close();
}
// 360 (Dark, Legion wood; the Battle row active)
for (const t of ["dark", "legionwood"]) {
  const { ctx, p } = await open(t, 360, 800);
  await p.goto(`${BASE}/?view=build`);
  await menu(p);
  await rows(p, 360, `${t}-360`);
  await p.screenshot({ path: `${OUT}${t}-360-battle-active.png` });
  await ctx.close();
}
report.push("360 (Dark, Legion wood, Battle active): icons OK, no overflow, nothing cut");
// signed in: Dark, Light, Walnut
for (const t of ["dark", "light", "walnut"]) {
  const { ctx, p } = await open(t, 390, 844);
  await p.goto(`${BASE}/`);
  await menu(p);
  await p.locator("button.drawer__account--out").click();
  await p.waitForSelector("#account-password");
  await p.getByRole("radio", { name: "Create account" }).click();
  await p.fill("#account-email", `icons-${t}-${stamp}@example.com`);
  await p.fill("#account-new-password", "Legio-test-2026");
  await p.getByRole("checkbox", { name: /I am 13 or older/ }).check();
  await p.getByRole("button", { name: "Create my account" }).click();
  await p.waitForSelector("text=Saved to your account", { timeout: 20000 });
  await p.getByRole("button", { name: /Choose a username|Friends/ }).first().waitFor().catch(() => {});
  await p.goto(`${BASE}/?view=friends`);
  await p.fill("#username", `Icons_${Date.now().toString(36).slice(-4)}_${t}`.slice(0, 20)).catch(() => errors.push(`${t}: no username field`));
  await p.getByRole("button", { name: "Save my username" }).click().catch(() => {});
  await p.waitForSelector(".fcode__code").catch(() => {});
  await p.waitForTimeout(1200);
  await menu(p);
  await p.waitForSelector(".drawer__account .drawer__acct-name");
  const n = await rows(p, 390, `${t}-signed-in`);
  await shotDrawer(p, `${OUT}${t}-390-signed-in.png`);
  report.push(`${t} signed in: ${n} rows + account icons`);
  await ctx.close();
}
// the Icon guide: drawer icons under Navigation
{
  const { ctx, p } = await open("dark", 390, 844);
  await p.goto(`${BASE}/?view=icons`);
  await p.waitForSelector(".icon-guide");
  const nav = await p.evaluate(() => {
    const h = [...document.querySelectorAll(".icon-guide h2, .icon-guide h3")].find((e) => /Navigation/.test(e.textContent));
    const sec = h?.closest("section") ?? h?.parentElement;
    return sec ? sec.textContent : "";
  });
  for (const w of ["Signifer", "Puzzles", "Friends", "Settings", "Credits", "YouTube", "TikTok", "Coming soon", "Sign in", "Sign out"])
    expect(new RegExp(w, "i").test(nav), `Icon guide Navigation lacks ${w}`);
  await p.evaluate(() => [...document.querySelectorAll(".icon-guide h2, .icon-guide h3")].find((e) => /Navigation/.test(e.textContent))?.scrollIntoView());
  await p.screenshot({ path: `${OUT}icon-guide-navigation.png`, fullPage: false });
  report.push("Icon guide: the drawer icons are listed under Navigation");
  await ctx.close();
}

await browser.close();
console.log(report.join("\n"));
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Drawer icons: all checks pass.");
