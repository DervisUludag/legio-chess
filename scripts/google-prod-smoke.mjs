// Read-only check of "Continue with Google" on the live site (npm run test:google-prod), after the deploy and after
// the console steps in docs/GOOGLE_SIGNIN.md. Nobody signs in and nothing is written to our server: it stops on
// Google's own sign-in page.
//   1. Firebase's sign-in helper is served from our domain: /__/auth/handler, /__/auth/handler.js and
//      /__/auth/iframe answer 200 from Firebase (the Pages Function proxy); /__/anything-else is 404
//   2. Settings (Chrome Pixel 7, 360): "Continue with Google" with the four-colour G; a tap opens a popup that goes
//      through https://legiochess.com/__/auth/handler to accounts.google.com with redirect_uri
//      https://legiochess.com/__/auth/handler, and Google shows its sign-in page, not an error (redirect_uri_mismatch,
//      the provider switched off, an unauthorized domain); the popup is closed
//   3. The same on an iPhone (WebKit iPhone 13, 390): by redirect, the page itself goes to Google; then back
//   4. No page errors; the app's own message area shows no sign-in error
//   BASE=https://legiochess.com OUT=… node scripts/google-prod-smoke.mjs [--proxy-only]
import { mkdirSync } from "node:fs";
import { chromium, devices, webkit } from "playwright-core";

const BASE = (process.env.BASE ?? "https://legiochess.com").replace(/\/$/, "");
const OUT = process.env.OUT ?? new URL("../screenshots/google-prod/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const HANDLER = `${BASE}/__/auth/handler`;
const rows = [];
const check = (c, what) => rows.push([c ? "ok" : "FAIL", what]);
const GOOGLE_ERROR = /redirect_uri_mismatch|invalid_request|Error 400|Error 403|access_denied|provider is disabled|OPERATION_NOT_ALLOWED|unauthorized-domain|not authorized|disallowed_useragent/i;

// 1. the proxy
for (const [path, type] of [
  ["/__/auth/handler", /text\/html/],
  ["/__/auth/handler.js", /javascript/],
  ["/__/auth/iframe", /text\/html/],
]) {
  const r = await fetch(`${BASE}${path}`, { redirect: "manual" }).catch(() => null);
  const body = r ? await r.text() : "";
  check(r?.status === 200 && type.test(r.headers.get("content-type") ?? "") && !/<div id="root">/.test(body), `${path}: 200 ${r?.headers.get("content-type") ?? "no answer"} from Firebase, not the app page`);
}
{
  const r = await fetch(`${BASE}/__/not-a-thing`, { redirect: "manual" }).catch(() => null);
  check(r?.status === 404, `/__/not-a-thing: ${r?.status} (only /__/auth/* is proxied)`);
}

async function tryGoogle(browser, device, w, tag, redirect) {
  const ctx = await browser.newContext({ ...device, viewport: { width: w, height: w === 390 ? 844 : 740 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => {
    if (window.top !== window || location.pathname.startsWith("/__/")) return;
    try {
      localStorage.setItem("legio.iconTip", "1");
      localStorage.setItem("legio.coachOffered", "1");
    } catch {}
  });
  const errors = [];
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(`${BASE}/?view=about`);
  const btn = p.locator("#sign-in .gbtn");
  await btn.waitFor({ timeout: 30000 });
  await btn.evaluate((e) => e.scrollIntoView({ block: "center" }));
  check((await btn.innerText()).trim() === "Continue with Google" && (await btn.locator("svg.gbtn__g path").count()) >= 4, `${tag}: Settings shows "Continue with Google" with the G mark`);
  await p.screenshot({ path: `${OUT}${tag}-1-settings.png` });
  let g = p;
  const seen = [];
  if (redirect) {
    p.on("framenavigated", (f) => f === p.mainFrame() && seen.push(f.url()));
    await btn.click();
    await p.waitForURL(/accounts\.google\.com/, { timeout: 30000 }).catch(() => undefined);
  } else {
    const pop = p.waitForEvent("popup", { timeout: 15000 }).catch(() => null);
    await btn.click();
    g = await pop;
    if (g) {
      g.on("framenavigated", (f) => f === g.mainFrame() && seen.push(f.url()));
      await g.waitForURL(/accounts\.google\.com/, { timeout: 30000 }).catch(() => undefined);
    }
  }
  if (!g) {
    check(false, `${tag}: a tap opens Google's sign-in (no popup; app says: ${(await p.locator("#sign-in [role=alert]").innerText().catch(() => "nothing"))})`);
  } else {
    await g.waitForTimeout(2500);
    const url = g.url();
    const text = await g.locator("body").innerText().catch(() => "");
    const ru = url.match(/[?&]redirect_uri=([^&]+)/);
    check(seen.some((u) => u.startsWith(HANDLER)) || /legiochess\.com%2F__%2Fauth%2Fhandler/.test(url), `${tag}: it goes through ${HANDLER} (${redirect ? "redirect" : "popup"})`);
    check(/^https:\/\/accounts\.google\.com\//.test(url) && ru && decodeURIComponent(ru[1]) === HANDLER, `${tag}: Google's page, redirect_uri = ${ru ? decodeURIComponent(ru[1]) : "none"}`);
    check(!GOOGLE_ERROR.test(text), `${tag}: Google shows its sign-in page, not an error${GOOGLE_ERROR.test(text) ? `: ${text.match(GOOGLE_ERROR)[0]}` : ""}`);
    await g.screenshot({ path: `${OUT}${tag}-2-google.png` });
    if (redirect) {
      await p.goto(`${BASE}/?view=about`);
      await btn.waitFor({ timeout: 30000 });
    } else await g.close();
    await p.waitForTimeout(1000);
    const said = await p.locator("#sign-in [role=alert]").innerText().catch(() => "");
    check(!said, `${tag}: back in the app, no sign-in error${said ? `: ${said}` : ""}`);
  }
  check(!errors.length, `${tag}: no page errors${errors.length ? `: ${errors.join("; ")}` : ""}`);
  await ctx.close();
}

if (!process.argv.includes("--proxy-only")) {
  const c = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });
  await tryGoogle(c, devices["Pixel 7"], 360, "chrome-360", false);
  await c.close();
  const s = await webkit.launch();
  await tryGoogle(s, devices["iPhone 13"], 390, "webkit-390", true);
  await s.close();
}
for (const [r, w] of rows) console.log(r === "ok" ? "ok " : "FAIL", w);
const bad = rows.filter(([r]) => r !== "ok").length;
console.log(bad ? `Google prod smoke: ${bad} of ${rows.length} failed` : `Google prod smoke: all ${rows.length} checks passed; shots in ${OUT}`);
process.exit(bad ? 1 : 0);
