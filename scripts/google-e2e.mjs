// "Continue with Google" in the app, end to end on the Auth emulator (its fake Google sign-in page stands in for
// Google). Chrome Pixel 7 at 360 goes by popup; WebKit iPhone 13 at 390 by redirect, as Safari and iPhone home-screen
// apps do (cloud.ts redirectOnly). For each:
//   1. Settings, signed out: "Continue with Google" (Google's button: the G mark, the words) → a new account → the
//      terms step, signed in as that Google email → Continue → signed in
//   2. a guest (Random Daily sheet, which also shows the Google button) links a new Google account in Settings: the
//      same name, a member now (users.guest 0), still searching
//   3. a guest picks the Google account from 1: the question first ("already has a Legio account", the email, the
//      guest name); "Stay a guest" changes nothing; asked again, "Sign in to that account" signs in to it and the
//      guest is gone from D1
//   4. Friends signed out: the sign-in card has the Google button
//   5. a member with email + password: "Add Google sign-in" in Settings; a Google account that already has its own
//      Legio account is refused (no merge); a new one is added, and signing in with it opens the same account
// Shots at 360 and 390. Needs: the auth emulator (9099), npm run rooms:auth (8787), the emulator build on 4173; it
// builds and serves the same-origin build on 4174 itself (and stops it).
//   OUT=… node scripts/google-e2e.mjs
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { chromium, devices, webkit } from "playwright-core";

const BASE = (process.env.BASE ?? "http://localhost:4173").replace(/\/$/, "");
const SAME = "http://localhost:4174";
const ROOT = new URL("..", import.meta.url).pathname;
const OUT = process.env.OUT ?? new URL("../screenshots/google/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const d1 = (sql) => JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", "legio", "--local", "--json", "--command", sql], { cwd: new URL("../worker/", import.meta.url).pathname, encoding: "utf8" }))[0].results;
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const stamp = Date.now().toString(36).slice(-5);
let passed = 0;
const errors = [];
const ok = (c, m) => {
  if (!c) throw new Error(`FAIL ${m}`);
  passed++;
  console.log("ok ", m);
};

async function phone(browser, device, w, tag) {
  const ctx = await browser.newContext({ ...device, viewport: { width: w, height: w === 390 ? 844 : 740 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => {
    if (window.top !== window || location.port !== "4173") return;
    try {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("legio.iconTip", "1");
      localStorage.setItem("legio.coachOffered", "1");
      localStorage.setItem("legio.pushAsked", "1");
    } catch {}
  });
  // the emulator's sign-in page loads its look from public CDNs: not needed; real Firebase never
  await ctx.route((u) => /(^|\.)(unpkg\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname), (r) => r.abort());
  await ctx.route((u) => /(^|\.)(identitytoolkit\.googleapis\.com|securetoken\.googleapis\.com|firebaseapp\.com|accounts\.google\.com)$/.test(u.hostname), (r) => (errors.push(`${tag}: real Firebase/Google request ${r.request().url()}`), r.abort()));
  const ip = `198.51.100.${Math.floor(Math.random() * 250) + 1}-${Math.random().toString(36).slice(2, 8)}`;
  await ctx.route("**/api/**", (r) => r.continue({ headers: { ...r.request().headers(), "cf-connecting-ip": ip } }));
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${tag}: ${e.message}`));
  p.shot = (n) => p.waitForTimeout(400).then(() => p.screenshot({ path: `${OUT}${tag}-${n}.png` }));
  return { ctx, p };
}

/** The emulator's stand-in for Google's account chooser: an account made earlier, or a new one. */
async function chooseAccount(w, acct) {
  await w.waitForSelector("#add-account-button", { timeout: 20000 });
  const reuse = w.locator("li.js-reuse-account", { hasText: acct.email });
  if (await reuse.count()) await reuse.first().click();
  else {
    await w.click("#add-account-button");
    await w.fill("#email-input", acct.email);
    await w.fill("#display-name-input", acct.name);
    await w.click("#sign-in");
  }
}
/** Taps "Continue with Google" in `scope` and picks `acct`, by popup (Chrome) or redirect (iPhone). */
async function google(p, scope, acct, redirect) {
  const btn = scope.locator(".gbtn");
  ok((await btn.innerText()).trim() === "Continue with Google" && (await btn.locator("svg.gbtn__g path").count()) >= 4, `the button says "Continue with Google" with the four-colour G`);
  if (redirect) {
    await btn.click();
    await p.waitForURL(/\/emulator\/auth\/handler/, { timeout: 20000 });
    await chooseAccount(p, acct);
    await p.waitForURL((u) => !u.pathname.startsWith("/emulator/"), { timeout: 20000 });
  } else {
    const [w] = await Promise.all([p.waitForEvent("popup"), btn.click()]);
    await chooseAccount(w, acct);
    await w.waitForEvent("close", { timeout: 20000 }).catch(() => undefined);
  }
}
const signedInAs = (p, email) => p.waitForFunction((e) => [...document.querySelectorAll(".account")].some((x) => x.textContent.includes(`Signed in as ${e}`)), email, { timeout: 20000 });

async function becomeGuest(p, tag, BASE) {
  await p.goto(`${BASE}/?view=friends`);
  await p.getByRole("button", { name: /Find a Daily opponent/ }).click({ timeout: 20000 });
  const sheet = p.getByRole("dialog", { name: "Random Daily opponent" });
  await sheet.waitFor();
  ok((await sheet.locator(".gbtn").count()) === 1, `${tag}: the guest sheet offers "Continue with Google" too`);
  await sheet.getByRole("checkbox").check();
  await p.shot("2-guest-sheet");
  await sheet.getByRole("button", { name: /Play as a guest · find an opponent/ }).click();
  await p.getByRole("heading", { name: "Looking for your opponent" }).waitFor({ timeout: 20000 }).catch(async (e) => {
    await p.shot("FAIL-looking");
    console.log("page:", (await p.locator("main").innerText().catch(() => "")).slice(0, 400), d1("SELECT user_id, rated, days, ended FROM daily_seeks"));
    throw e;
  });
  await p.goto(`${BASE}/?view=about`);
  await p.waitForFunction(() => /Playing as a guest: Legionary_/.test(document.querySelector("#guest-account")?.textContent ?? ""), null, { timeout: 15000 });
  return (await p.locator("#guest-account b").first().innerText()).trim();
}

async function run(name, launch, device, w, redirect) {
  const BASE = redirect ? SAME : BASE_POPUP;
  const browser = await launch();
  const tag = `${name}-${w}`;
  const acct1 = { email: `g1${name}${stamp}@example.com`, name: `Google One ${name}` };
  const acct2 = { email: `g2${name}${stamp}@example.com`, name: `Google Two ${name}` };

  // 1. a new Google account from Settings
  {
    const { ctx, p } = await phone(browser, device, w, `${tag}-1`);
    await p.goto(`${BASE}/?view=about`);
    const box = p.locator("#sign-in");
    await box.locator(".gbtn").waitFor({ timeout: 20000 });
    await box.locator(".gbtn").evaluate((e) => e.scrollIntoView({ block: "center" }));
    await p.shot("1-settings");
    await google(p, box, acct1, redirect);
    await p.locator("#terms-step").waitFor({ timeout: 20000 });
    ok((await p.locator("#terms-step").innerText()).includes(`Signed in as ${acct1.email}`), `${tag}: a new Google account lands on the terms step, signed in as its email (${redirect ? "redirect" : "popup"})`);
    await p.shot("1-terms");
    await p.locator("#terms-step").getByRole("checkbox").check();
    await p.locator("#terms-step").getByRole("button", { name: "Continue" }).click();
    await signedInAs(p, acct1.email);
    ok(true, `${tag}: after the terms step, signed in`);
    await ctx.close();
  }

  // 2. a guest links a new Google account: same name, a member, still searching
  {
    const { ctx, p } = await phone(browser, device, w, `${tag}-2`);
    const gname = await becomeGuest(p, tag, BASE);
    ok(/^Legionary_[A-Z0-9]{4}$/.test(gname), `${tag}: a guest (${gname})`);
    await p.locator("#sign-in .gbtn").evaluate((e) => e.scrollIntoView({ block: "center" }));
    await p.shot("2-guest-settings");
    await google(p, p.locator("#sign-in"), acct2, redirect);
    await signedInAs(p, acct2.email);
    // users.guest flips on the first call with the new token (the profile refresh just after the link)
    let row;
    for (let i = 0; i < 10; i++) {
      row = d1(`SELECT u.guest, (SELECT COUNT(*) FROM daily_seeks s WHERE s.user_id = u.id AND s.ended = 0) AS seeking FROM profiles p JOIN users u ON u.id = p.user_id WHERE p.username = ${q(gname)}`)[0];
      if (row?.guest === 0) break;
      await p.waitForTimeout(500);
    }
    if (row?.guest !== 0 || row?.seeking !== 1) console.log("row:", JSON.stringify(row));
    ok(row && row.guest === 0 && row.seeking === 1, `${tag}: the guest linked Google: same name ${gname}, a member now, still searching`);
    await p.shot("2-linked");
    // its search would pair with the next guest at once
    d1("DELETE FROM daily_seeks");
    await ctx.close();
  }

  // 3. a guest picks the existing Google account: asked first, never merged
  {
    const { ctx, p } = await phone(browser, device, w, `${tag}-3`);
    const gname = await becomeGuest(p, tag, BASE);
    await google(p, p.locator("#sign-in"), acct1, redirect);
    const dlg = p.getByRole("alertdialog", { name: "This Google account already has a Legio account" });
    await dlg.waitFor({ timeout: 20000 });
    const said = await dlg.innerText();
    if (!said.includes(gname)) console.log("question:", said);
    ok(said.includes(acct1.email) && said.includes(gname) && /can't be moved/.test(said), `${tag}: the question names the Google email and the guest (${gname}), says games can't be moved`);
    await p.shot("3-question");
    await dlg.getByRole("button", { name: "Stay a guest" }).click();
    await p.waitForSelector("#guest-account");
    ok(d1(`SELECT COUNT(*) AS n FROM profiles WHERE username = ${q(gname)}`)[0].n === 1, `${tag}: "Stay a guest" changes nothing`);
    await google(p, p.locator("#sign-in"), acct1, redirect);
    await dlg.waitFor({ timeout: 20000 });
    await dlg.getByRole("button", { name: "Sign in to that account" }).click();
    await signedInAs(p, acct1.email);
    ok(d1(`SELECT COUNT(*) AS n FROM profiles WHERE username = ${q(gname)}`)[0].n === 0, `${tag}: "Sign in to that account": signed in as ${acct1.email}, the guest is gone`);
    await p.shot("3-switched");
    // tidy: delete the Google account (Settings › Delete, twice)
    await p.getByRole("button", { name: "Delete my account" }).click();
    await p.getByRole("button", { name: "Tap again: delete my account" }).click();
    await p.getByText("Your account and its saved progress are deleted.").waitFor({ timeout: 20000 });
    await ctx.close();
  }

  // 4. Friends, signed out: the sign-in card
  {
    const { ctx, p } = await phone(browser, device, w, `${tag}-4`);
    await p.goto(`${BASE}/?view=friends`);
    const card = p.locator(".panel", { hasText: "Sign in to add friends" });
    await card.locator(".gbtn").waitFor({ timeout: 20000 });
    await card.scrollIntoViewIfNeeded();
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), `${tag}: Friends' sign-in card has the Google button, no horizontal overflow`);
    await p.shot("4-friends");
    await ctx.close();
  }

  // 5. a member with email + password adds Google in Settings: the same account either way; never another
  //    Legio account's Google
  {
    const { ctx, p } = await phone(browser, device, w, `${tag}-5`);
    const mail = `pw${name}${stamp}@example.com`;
    await p.goto(`${BASE}/?view=about`);
    await p.locator("#sign-in").getByRole("radio", { name: "Create account" }).click({ timeout: 20000 });
    await p.fill("#account-email", mail);
    await p.fill("#account-new-password", "Legio-test-2026");
    await p.locator("#sign-in").getByRole("checkbox").check();
    await p.getByRole("button", { name: "Create my account" }).click();
    await signedInAs(p, mail);
    const add = p.locator("#link-google");
    await add.locator(".gbtn").waitFor({ timeout: 20000 });
    await add.evaluate((e) => e.scrollIntoView({ block: "center" }));
    ok(/Add Google sign-in/.test(await add.innerText()), `${tag}: a password member sees "Add Google sign-in" in Settings`);
    await p.shot("5-add-google");
    // acct2 already belongs to the guest of 2: refused, nothing merged
    await google(p, add, acct2, redirect);
    await p.getByText("This Google account already has its own Legio account.").waitFor({ timeout: 20000 }).catch(async (e) => {
      await p.shot("FAIL-taken");
      console.log("page:", p.url(), (await p.locator(".account").first().innerText().catch(() => "")).slice(0, 500));
      throw e;
    });
    ok(await add.locator(".gbtn").count(), `${tag}: a Google account with its own Legio account can't be added (no merge)`);
    await p.shot("5-taken");
    const acct3 = { email: `g3${name}${stamp}@example.com`, name: `Google Three ${name}` };
    await google(p, p.locator("#link-google"), acct3, redirect);
    await p.getByText("Google sign-in is on for this account.").waitFor({ timeout: 20000 });
    ok(true, `${tag}: Google added (${redirect ? "redirect" : "popup"}): "Google sign-in is on for this account."`);
    await p.shot("5-added");
    await p.getByRole("button", { name: "Sign out" }).click();
    await google(p, p.locator("#sign-in"), acct3, redirect);
    await signedInAs(p, mail);
    ok(true, `${tag}: signing in with that Google account opens the same account (${mail})`);
    await p.getByRole("button", { name: "Delete my account" }).click();
    await p.getByRole("button", { name: "Tap again: delete my account" }).click();
    await p.getByText("Your account and its saved progress are deleted.").waitFor({ timeout: 20000 });
    await ctx.close();
  }
  await browser.close();
}

const BASE_POPUP = BASE;
d1("DELETE FROM daily_seeks");
execFileSync("npm", ["run", "-s", "build:emulator-same"], { cwd: ROOT, stdio: "ignore" });
const up = () => fetch(SAME).then((r) => r.ok, () => false);
let preview = null;
if (!(await up())) {
  preview = spawn("npx", ["vite", "preview", "--port", "4174", "--strictPort", "--outDir", "dist-emulator-same", "--bypass-lock"], { cwd: ROOT, stdio: "ignore", detached: true });
  for (let i = 0; i < 60 && !(await up()); i++) await new Promise((r) => setTimeout(r, 500));
}
preview?.unref();
const stopPreview = () => {
  if (preview) {
    try {
      process.kill(-preview.pid);
    } catch {}
    preview = null;
  }
};
process.on("exit", stopPreview);
await run("chrome", () => chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" }), devices["Pixel 7"], 360, false);
await run("webkit", () => webkit.launch(), devices["iPhone 13"], 390, true);
d1("DELETE FROM daily_seeks");
if (errors.length) {
  console.log(`FAIL page errors: ${errors.join("; ")}`);
  process.exit(1);
}
console.log(`Google sign-in e2e: all ${passed} checks passed`);
process.exit(0);
