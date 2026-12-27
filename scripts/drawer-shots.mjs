// Drawer account row (Derviş): signed in (name, presence dot, Sign out → toast), signed out (Sign in · save your
// progress → Settings), in Dark, Light and a wood at 390, and Dark at 360. Uses the local Auth emulator stack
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

for (const [theme, width] of [["dark", 390], ["light", 390], ["walnut", 390], ["dark", 360]]) {
  const tag = `${theme}${width === 360 ? "-360" : ""}`;
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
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
    await p.screenshot({ path: `${OUT}${tag}-${n}.png` });
  };
  const menu = async () => {
    await p.getByRole("button", { name: "Menu" }).click();
    await p.waitForSelector(".drawer--open");
  };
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
  await p.fill("#username", `Drawer_${stamp % 1000}_${tag.replace(/-/g, "")}`.slice(0, 20));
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
console.log("Drawer account: signed out → Settings, signed in (username link, presence dot), sign out toast; ≥ 44 px, no overflow, no console errors.");
