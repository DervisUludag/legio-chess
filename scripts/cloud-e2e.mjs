// "Save my progress" end to end against the local Firebase Auth emulator and the local Worker + D1:
// A signs in by email link (same device), B signs in with the same email on another "device" (link
// opened without the stored email → asks for it), progress merges both ways, B deletes the account.
// Needs: firebase emulators:start --only auth --project demo-legio (port 9099), npm run rooms:auth,
// and a build made with the emulator config: npm run build:emulator && npm run preview:emulator (dist-emulator/).
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const EMU = "http://127.0.0.1:9099";
const OUT = new URL("../screenshots/cloud/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const ok = (c, m) => {
  if (!c) throw new Error(`FAIL ${m}`);
  console.log("ok ", m);
};
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const email = `legio${Date.now()}@example.com`;
const phone = async (theme, progress) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(
    ([t, p]) => {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("legio.theme", t);
      for (const [k, v] of Object.entries(p)) localStorage.setItem(k, v);
    },
    [theme, progress],
  );
  // a test must never reach the real Firebase project: anything but the local emulator fails the run
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => {
    errors.push(`real Firebase request blocked: ${r.request().url().slice(0, 80)} (build with npm run build:emulator, serve with npm run preview:emulator)`);
    return r.abort();
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${theme}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${theme}: ${m.text()}`));
  page.shot = async (n) => {
    await page.locator("#settings-account").scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, -70));
    await page.screenshot({ path: `${OUT}${n}.png` });
  };
  return page;
};
const lastLink = async () => {
  const { oobCodes } = await (await fetch(`${EMU}/emulator/v1/projects/demo-legio/oobCodes`)).json();
  const c = oobCodes.filter((x) => x.email === email && x.requestType === "EMAIL_SIGNIN").pop();
  return `${BASE}/?signin=1&mode=signIn&oobCode=${c.oobCode}&apiKey=fake-api-key&lang=en`;
};
const ls = (page, k) => page.evaluate((k) => localStorage.getItem(k), k);

// A: XP 150, stitches for stop I
const A = await phone("dark", { "legio.xp": "150", "legio.stitches": JSON.stringify({ moves: ["N", "R", "B"] }) });
await A.goto(`${BASE}/?view=about`);
await A.locator("#settings-account").scrollIntoViewIfNeeded();
await A.shot("01-signed-out");
await A.getByRole("button", { name: "Email me a sign-in link instead" }).click();
await A.fill("#account-email", email);
await A.getByRole("checkbox", { name: /I am 13 or older and I agree/ }).check();
await A.getByRole("button", { name: "Email me a sign-in link" }).click();
await A.waitForSelector("text=Check your inbox");
await A.shot("02-link-sent");
await A.goto(await lastLink());
await A.waitForSelector("text=Signed in as");
await A.waitForSelector("text=Saved to your account");
await A.shot("03-signed-in");
ok(true, "A signed in on the same device");

// B: another device, XP 60, other stitches and a lamp; opens a link without the stored email
const B = await phone("light", {
  "legio.xp": "60",
  "legio.stitches": JSON.stringify({ moves: ["Q"], castling: ["short"] }),
  "legio.lamps": JSON.stringify({ days: { "2026-12-20": "gold" }, best: 0, extras: [] }),
});
await B.goto(`${BASE}/?view=about`);
await B.getByRole("button", { name: "Email me a sign-in link instead" }).click();
await B.fill("#account-email", email);
await B.getByRole("checkbox", { name: /I am 13 or older and I agree/ }).check();
await B.getByRole("button", { name: "Email me a sign-in link" }).click();
await B.waitForSelector("text=Check your inbox");
await B.evaluate(() => localStorage.removeItem("legio.signinEmail")); // as if opened on another device
await B.goto(await lastLink());
await B.waitForSelector("text=Type the same email address");
await B.shot("04-asks-for-email");
await B.fill("#account-email", email);
await B.getByRole("button", { name: "Finish signing in" }).click();
await B.waitForSelector("text=Saved to your account");
await B.waitForTimeout(800);
ok((await ls(B, "legio.xp")) === "150", "B got the higher XP (150)");
const bs = JSON.parse(await ls(B, "legio.stitches"));
ok(bs.moves.length === 4 && bs.castling[0] === "short", "B has the union of stitches");
await B.shot("05-other-device-merged");

// A reloads: pulls B's stitches and lamp
await A.reload();
await A.waitForSelector("text=Saved to your account");
await A.waitForTimeout(500);
const as = JSON.parse(await ls(A, "legio.stitches"));
const al = JSON.parse(await ls(A, "legio.lamps"));
ok(as.moves.length === 4 && as.castling?.[0] === "short" && al.days["2026-12-20"] === "gold", "A got B's stitches and lamp");

// B deletes the account (two taps)
await B.getByRole("button", { name: "Delete my account" }).click();
await B.getByRole("button", { name: /Tap again/ }).click();
await B.waitForSelector("text=Your account and its saved progress are deleted");
await B.shot("06-deleted");
ok((await ls(B, "legio.xp")) === "150", "B keeps its device copy after deleting");
const users = await (await fetch(`${EMU}/identitytoolkit.googleapis.com/v1/projects/demo-legio/accounts:query`, { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer owner" }, body: JSON.stringify({ expression: [{ email }] }) })).json();
ok(!users.userInfo?.length, "Firebase user deleted");

await browser.close();
if (errors.length) throw new Error(`console errors:\n${errors.join("\n")}`);
console.log("no console errors · all passed");
