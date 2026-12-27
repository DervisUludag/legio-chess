// Email + password sign-in end to end on the local Firebase Auth emulator and the local Worker + D1 (Derviş: the
// email link opens in Safari from an iOS home-screen app, so the app needs a password path that stays inside it).
// Per theme: create account (short password refused, terms required) → saving → username → sign out → wrong
// password (generic error) → sign in → forgot password (reset email requested) → an email-link account adds a
// password and signs in with it → creating an account with a used email explains what to do; plus 360 px.
// Needs: npx firebase-tools emulators:start --only auth --project demo-legio, npm run rooms:auth,
// npm run build:emulator && npm run preview:emulator (dist-emulator/). Real Firebase hosts are blocked.
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const EMU = "http://127.0.0.1:9099";
const OUT = process.env.OUT ?? new URL("../screenshots/password/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const ok = (c, m) => {
  if (!c) throw new Error(`FAIL ${m}`);
  console.log("ok ", m);
};
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const PW = "Legio-test-2026";
const stamp = Date.now() % 100000;

async function phone(theme, width = 390) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => {
    errors.push(`real Firebase request blocked: ${r.request().url().slice(0, 80)}`);
    return r.abort();
  });
  await ctx.addInitScript((t) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.theme", t);
    localStorage.setItem("legio.iconTip", "1");
  }, theme);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${theme}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && !/WebSocket|400 \(Bad Request\)/.test(m.text()) && errors.push(`${theme}: ${m.text()}`));
  page.shot = async (n, sel = "#settings-account") => {
    if (sel === '[role="alert"]') await page.locator(sel).first().evaluate((e) => e.scrollIntoView({ block: "center" }));
    else {
      await page.locator(sel).first().evaluate((e) => e.scrollIntoView({ block: "start" }));
      await page.evaluate(() => window.scrollBy(0, -60));
    }
    await page.waitForTimeout(250);
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    if (w > width) errors.push(`${theme} ${n}: page ${w} px wide at ${width}`);
    await page.screenshot({ path: `${OUT}${theme}-${width === 360 ? "360-" : ""}${n}.png` });
  };
  return { ctx, page };
}
const settings = async (p) => {
  await p.goto(`${BASE}/?view=about`);
  await p.locator("#settings-account").scrollIntoViewIfNeeded();
  await p.locator("#account-email").or(p.getByText("Signed in as")).first().waitFor({ timeout: 15000 });
};
const signOut = async (p) => {
  await settings(p);
  await p.getByRole("button", { name: "Sign out" }).click();
  await p.waitForSelector("#account-password");
};
const oob = async (email, type) => {
  const { oobCodes } = await (await fetch(`${EMU}/emulator/v1/projects/demo-legio/oobCodes`)).json();
  return oobCodes.filter((x) => x.email === email && x.requestType === type).pop();
};

for (const theme of ["dark", "light"]) {
  const email = `pw-${theme}-${stamp}@example.com`;
  const { ctx, page: p } = await phone(theme);
  // 1. the sign-in card: password first, the link second
  await settings(p);
  ok(await p.locator("#account-password").isVisible(), `${theme}: password sign-in is the first path`);
  ok(await p.getByRole("button", { name: "Email me a sign-in link instead" }).isVisible(), `${theme}: the email link is offered instead`);
  ok((await p.getAttribute("#account-password", "autocomplete")) === "current-password", `${theme}: autocomplete current-password`);
  await p.shot("sign-in");
  // 2. create account: short password refused, terms required
  await p.getByRole("radio", { name: "Create account" }).click();
  await p.fill("#account-email", email);
  await p.fill("#account-new-password", "short");
  ok((await p.getAttribute("#account-new-password", "autocomplete")) === "new-password", `${theme}: autocomplete new-password`);
  const create = p.getByRole("button", { name: "Create my account" });
  ok(await create.isDisabled(), `${theme}: a 5-character password is refused`);
  await p.getByRole("button", { name: "Show password" }).click();
  ok((await p.getAttribute("#account-new-password", "type")) === "text", `${theme}: show password`);
  await p.shot("create-short");
  await p.fill("#account-new-password", PW);
  ok(await create.isDisabled(), `${theme}: the terms checkbox is required`);
  await p.getByRole("checkbox", { name: /I am 13 or older and I agree/ }).check();
  await p.getByRole("button", { name: "Hide password" }).click();
  await p.shot("create-account");
  await create.click();
  await p.waitForSelector("text=Saved to your account", { timeout: 20000 });
  ok(true, `${theme}: account created, registered and saving (the Worker accepted a "password" token)`);
  // 3. username
  await p.goto(`${BASE}/?view=friends`);
  await p.fill("#username", `Pw_${theme}_${stamp}`);
  await p.getByRole("button", { name: "Save my username" }).click();
  await p.waitForSelector(".fcode__code");
  ok(true, `${theme}: username saved`);
  // 4. sign out, wrong password (generic), right password
  await signOut(p);
  await p.fill("#account-email", email);
  await p.fill("#account-password", "Wrong-pass-1");
  await p.getByRole("button", { name: "Sign in", exact: true }).click();
  await p.waitForSelector("text=Wrong email or password.");
  ok(true, `${theme}: wrong password → "Wrong email or password."`);
  await p.shot("error-wrong");
  // the same words for an address with no account
  await p.fill("#account-email", `nobody-${stamp}@example.com`);
  await p.getByRole("button", { name: "Sign in", exact: true }).click();
  await p.waitForSelector("text=Wrong email or password.");
  ok(true, `${theme}: unknown email → the same generic words`);
  await p.fill("#account-email", email);
  await p.fill("#account-password", PW);
  await p.getByRole("button", { name: "Sign in", exact: true }).click();
  await p.waitForSelector("text=Signed in as", { timeout: 15000 });
  ok(true, `${theme}: signed in with the password`);
  // 5. forgot password
  await signOut(p);
  await p.getByRole("button", { name: "Forgot your password?" }).click();
  await p.fill("#account-email", email);
  await p.getByRole("button", { name: "Email me a reset link" }).click();
  await p.waitForSelector("text=a reset link is on its way");
  ok(Boolean(await oob(email, "PASSWORD_RESET")), `${theme}: reset email requested from Firebase`);
  await p.shot("forgot");
  await ctx.close();

  // 6. an email-link account sets a password, then signs in with it
  const linkEmail = `link-${theme}-${stamp}@example.com`;
  const q = (await phone(theme)).page;
  await settings(q);
  await q.getByRole("button", { name: "Email me a sign-in link instead" }).click();
  await q.fill("#account-email", linkEmail);
  await q.getByRole("checkbox", { name: /I am 13 or older and I agree/ }).check();
  await q.getByRole("button", { name: "Email me a sign-in link" }).click();
  await q.waitForSelector("text=Check your inbox");
  const c = await oob(linkEmail, "EMAIL_SIGNIN");
  await q.goto(`${BASE}/?signin=1&mode=signIn&oobCode=${c.oobCode}&apiKey=fake-api-key&lang=en`);
  await q.waitForSelector("text=Saved to your account", { timeout: 20000 });
  await q.locator(".set-pw summary").click();
  await q.fill("#set-password", PW);
  await q.getByRole("button", { name: "Save the password" }).click();
  await q.waitForSelector("text=Password saved.");
  ok(true, `${theme}: an email-link account set a password`);
  await q.shot("set-password", ".set-pw");
  await signOut(q);
  await q.fill("#account-email", linkEmail);
  await q.fill("#account-password", PW);
  await q.getByRole("button", { name: "Sign in", exact: true }).click();
  await q.waitForSelector("text=Signed in as", { timeout: 15000 });
  ok(true, `${theme}: the link account signs in with its new password`);
  // 7. creating an account with an email that already has one: explain the way in
  await signOut(q);
  await q.getByRole("radio", { name: "Create account" }).click();
  await q.fill("#account-email", linkEmail);
  await q.fill("#account-new-password", "Another-pass-9");
  await q.getByRole("checkbox", { name: /I am 13 or older and I agree/ }).check();
  await q.getByRole("button", { name: "Create my account" }).click();
  await q.waitForSelector("text=This email already has an account.");
  ok(true, `${theme}: email already in use → sign in or link once, then set a password`);
  await q.shot("error-in-use", '[role="alert"]');
  await q.context().close();

  // 8. 360 px: sign-in and create account fit
  const n = (await phone(theme, 360)).page;
  await settings(n);
  await n.shot("sign-in");
  await n.getByRole("radio", { name: "Create account" }).click();
  await n.shot("create-account");
  await n.context().close();
}
await browser.close();
if (errors.length) throw new Error(`problems:\n${errors.join("\n")}`);
console.log("Password e2e: all passed · no console errors · no overflow");
