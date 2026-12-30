// Drawer account row (Derviş): signed in (name, presence dot, Sign out → toast), signed out (Sign in · save your
// progress → Settings), as the drawer's footer below the last item; Themes, Pieces and Icon guide are not in the
// drawer (Settings has them). Dark and Light at 360 and 390, and a short 360 × 568 screen (the footer scrolls). Uses the local Auth emulator stack
// (npm run build:emulator && npm run preview:emulator, npm run rooms:auth, the Auth emulator). Real Firebase blocked.
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/drawer/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const expect = (c, m) => c || errors.push(m);
const stamp = Date.now() % 100000;

for (const [theme, width, height] of [["dark", 360, 800], ["light", 360, 800], ["dark", 390, 844], ["light", 390, 844], ["dark", 360, 568]]) {
  const tag = `${theme}-${width}${height < 700 ? "-short" : ""}`;
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => (errors.push("real Firebase request"), r.abort()));
  await ctx.addInitScript((t) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.theme", t);
    localStorage.setItem("legio.iconTip", "1");
  }, theme);
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${tag}: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && !/400 \(Bad Request\)|WebSocket/.test(m.text()) && errors.push(`${tag}: ${m.text()}`));
  const shot = async (n) => {
    await p.waitForTimeout(350);
    const w = await p.evaluate(() => document.documentElement.scrollWidth);
    if (w > width) errors.push(`${tag} ${n}: page ${w} px wide`);
    const small = await p.$$eval(".drawer__account button, .drawer__account .btn", (els) => els.filter((e) => e.getBoundingClientRect().height < 44).length);
    if (small) errors.push(`${tag} ${n}: ${small} account targets under 44 px`);
    if (await p.locator(".drawer--open").count()) {
      // phones: the Menu sheet's tiles (name + a dim line) and rows
      const items = await p.$$eval(".drawer__tiles > button, .drawer__list > button, .drawer__list > a", (els) => els.map((e) => (e.querySelector(":scope > span:not(.ico):not(.tab-badge)")?.textContent ?? e.textContent).trim()));
      for (const gone of ["Themes", "Pieces", "Icon guide"]) expect(!items.some((t) => t.startsWith(gone)), `${tag} ${n}: "${gone}" is still in the drawer`);
      expect(items.includes("Settings"), `${tag} ${n}: no Settings item`);
      // the footer starts below the list's last item (no overlap with the shorts links)
      const gap = await p.evaluate(() => {
        const last = [...document.querySelectorAll(".drawer__list > *")].pop().getBoundingClientRect();
        const foot = document.querySelector(".drawer__foot").getBoundingClientRect();
        return foot.top - last.bottom;
      });
      expect(gap >= 0, `${tag} ${n}: the account footer overlaps the list by ${-gap} px`);
    }
    await p.screenshot({ path: `${OUT}${tag}-${n}.png` });
    // the bottom of the drawer (scrolled, on short screens the footer is below the fold)
    if (await p.locator(".drawer--open").count()) {
      const scrolls = await p.evaluate(() => {
        const d = document.querySelector(".drawer__panel");
        d.scrollTop = d.scrollHeight;
        return d.scrollHeight > d.clientHeight;
      });
      if (scrolls) {
        await p.waitForTimeout(150);
        await p.screenshot({ path: `${OUT}${tag}-${n}-bottom.png` });
      }
      await p.evaluate(() => (document.querySelector(".drawer__panel").scrollTop = 0));
    }
  };
  const menu = async () => {
    await p.getByRole("button", { name: "Menu" }).click();
    await p.waitForSelector(".drawer--open");
  };
  // the Icon guide is still reachable from Settings
  await p.goto(`${BASE}/?view=about`);
  await p.getByRole("button", { name: /Icon guide/ }).click();
  await p.waitForSelector(".icon-guide").catch(() => errors.push(`${tag}: Settings does not open the Icon guide`));
  // signed out
  await p.goto(`${BASE}/`);
  await menu();
  await p.waitForSelector("button.drawer__account--out");
  expect(!(await p.getByText("Save my progress").count()), `${tag}: the old drawer item is still there`);
  await shot("signed-out");
  await p.locator("button.drawer__account--out").click();
  await p.waitForSelector("#account-password");
  expect(true, "");
  // sign up with a password, pick a username
  await p.getByRole("radio", { name: "Create account" }).click();
  await p.fill("#account-email", `drawer-${tag}-${stamp}@example.com`);
  await p.fill("#account-new-password", "Legio-test-2026");
  await p.getByRole("checkbox", { name: /I am 13 or older/ }).check();
  await p.getByRole("button", { name: "Create my account" }).click();
  await p.waitForSelector("text=Saved to your account", { timeout: 20000 });
  await menu();
  await p.waitForSelector(".drawer__account");
  expect(/Choose a username/.test(await p.locator(".drawer__account").textContent()), `${tag}: no username yet → link`);
  await shot("signed-in-no-username");
  await p.getByRole("button", { name: "Choose a username" }).click();
  await p.fill("#username", `Drawer_${Date.now().toString(36).slice(-4)}_${tag.replace(/-/g, "")}`.slice(0, 20));
  await p.getByRole("button", { name: "Save my username" }).click();
  await p.waitForSelector(".fcode__code");
  await p.waitForTimeout(1200); // the presence hub connects
  await menu();
  await p.waitForSelector(".drawer__account .dot--on", { timeout: 10000 }).catch(() => errors.push(`${tag}: no presence dot`));
  await shot("signed-in");
  await p.locator(".drawer__account").getByRole("button", { name: "Sign out" }).click();
  await p.waitForSelector("text=Signed out · your progress stays on this device");
  await shot("signed-out-toast");
  await ctx.close();
}
await browser.close();
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Drawer: footer account row below the list, no Themes / Pieces / Icon guide items, Icon guide from Settings; account: signed out → Settings, signed in (username link, presence dot), sign out toast; ≥ 44 px, no overflow, no console errors.");
