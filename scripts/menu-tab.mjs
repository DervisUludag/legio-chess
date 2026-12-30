// The phone's 5th tab, ☰ Menu (design pack 1, version A, Derviş 30 Dec 2026): the Menu sheet rises from the tab bar,
// the tab bar stays visible with Menu lit, and the header has no floating ☰ button any more. Checks in Chrome (Pixel 7)
// and WebKit (iPhone 13) at 320, 360 and 390 wide:
//   - fit: five tabs ≥ 44 px, no label cut, no horizontal overflow; the header starts at the left edge; no ☰ at the top
//   - the sheet: one tap opens it (aria-expanded, Menu lit, the page keeps aria-current, focus inside, "Menu" dialog),
//     it sits above the tab bar, which still takes taps
//   - every place is reachable from it: the rank row (XP guide), Friends, Puzzles, Signifer's March, Settings,
//     Credits, Sign in, and the two channel links (new tab); each closes the sheet, and one Back returns to Home
//   - closing: Escape (focus back on Menu), Back (stays on the screen, one more Back leaves it), the scrim, ✕, the Menu
//     tab again, another tab (that tab opens)
//   - the Daily badge (signed in on the emulators, the list's yourMove count set in the response): "2" on Menu and on
//     the Friends tile, read as "Menu, 2 Daily games waiting for your move"; "9+" from 10
// Needs the emulator build on 4173; the badge part also needs the auth emulator (9099) and npm run rooms:auth (8787),
// and runs only against localhost (it signs up): BASE=https://legiochess.com runs the rest, read-only.
//   BASE=… OUT=… node scripts/menu-tab.mjs
import { mkdirSync } from "node:fs";
import { chromium, devices, webkit } from "playwright-core";

const BASE = (process.env.BASE ?? "http://localhost:4173").replace(/\/$/, "");
const OUT = process.env.OUT ?? new URL("../screenshots/menu-tab/", import.meta.url).pathname;
const TAG = process.env.TAG ?? "";
const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(BASE);
mkdirSync(OUT, { recursive: true });
let passed = 0;
const failures = [];
const ok = (c, m) => {
  if (!c) failures.push(m);
  else passed++;
  console.log(c ? "ok  " : "FAIL", m);
};
const stamp = Date.now() % 100000;

async function ctxFor(browser, device, w) {
  const ctx = await browser.newContext({ ...device, viewport: { width: w, height: w === 390 ? 844 : 740 }, serviceWorkers: "block" });
  // the top page only, and never throwing: it also runs in the Firebase iframe (aborted by the route below), where
  // storage is denied ("Failed to read the 'sessionStorage' property … Access is denied" on prod, CC 30 Dec 2026)
  await ctx.addInitScript(() => {
    if (window !== window.top) return;
    try {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("legio.iconTip", "1");
      localStorage.setItem("legio.coachOffered", "1");
    } catch {
      /* storage blocked: the test still runs, with the first-run tips */
    }
  });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => r.abort());
  return ctx;
}
const menu = (p) => p.locator(".tabbar").getByRole("button", { name: /^Menu/ });
const isOpen = (p) => p.evaluate(() => document.querySelector(".drawer")?.classList.contains("drawer--open") ?? false);
const tapEl = async (p, loc) => {
  const b = await loc.boundingBox();
  await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
};
async function openMenu(p) {
  await tapEl(p, menu(p));
  await p.waitForTimeout(450);
}

async function run(name, launch, device) {
  const browser = await launch();
  for (const w of [320, 360, 390]) {
    const tag = `${name} ${w}`;
    const ctx = await ctxFor(browser, device, w);
    const p = await ctx.newPage();
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(`${BASE}/`);
    await p.waitForSelector(".view.home");
    await p.waitForTimeout(600);

    // fit
    const fit = await p.evaluate(() => {
      const items = [...document.querySelectorAll(".tabbar .tabbar__item")];
      const r = items.map((e) => e.getBoundingClientRect());
      const cut = items.filter((e) => {
        const b = e.querySelector("b");
        return b && b.scrollWidth > b.clientWidth + 1;
      }).length;
      const logo = document.querySelector(".masthead .scutum, .masthead .logo")?.getBoundingClientRect();
      const top = document.elementFromPoint(30, 40);
      return {
        n: items.length,
        labels: items.map((e) => e.querySelector("b")?.textContent).join(","),
        minW: Math.min(...r.map((x) => x.width)),
        minH: Math.min(...r.map((x) => x.height)),
        cut,
        over: document.documentElement.scrollWidth > innerWidth + 1,
        logoLeft: logo ? logo.left : -1,
        floating: [...document.querySelectorAll("button")].some((b) => /^Menu/.test(b.getAttribute("aria-label") ?? "") && !b.closest(".tabbar") && b.offsetParent),
        topHit: top ? top.className : "",
      };
    });
    ok(fit.n === 5 && fit.labels === "Home,Battle,Play,Learn,Menu", `${tag}: five tabs (${fit.labels})`);
    ok(fit.minW >= 44 && fit.minH >= 44 && fit.cut === 0, `${tag}: every tab ≥ 44 px (${Math.round(fit.minW)}×${Math.round(fit.minH)}), no label cut`);
    ok(!fit.over, `${tag}: no horizontal overflow`);
    ok(!fit.floating && fit.logoLeft >= 0 && fit.logoLeft <= 28, `${tag}: no floating ☰ in the header; the logo starts at the left edge (${Math.round(fit.logoLeft)} px)`);
    await p.screenshot({ path: `${OUT}${TAG}${name}-${w}-home.png` });

    // open
    await openMenu(p);
    const st = await p.evaluate(() => {
      const m = [...document.querySelectorAll(".tabbar .tabbar__item")];
      const panel = document.getElementById("drawer").getBoundingClientRect();
      const bar = document.querySelector(".tabbar").getBoundingClientRect();
      const home = m[0].getBoundingClientRect();
      const hit = document.elementFromPoint(home.left + home.width / 2, home.top + home.height / 2);
      return {
        expanded: m[4].getAttribute("aria-expanded"),
        lit: m[4].classList.contains("tabbar__item--on") && !m[0].classList.contains("tabbar__item--on"),
        current: m[0].getAttribute("aria-current"),
        focusIn: document.getElementById("drawer").contains(document.activeElement),
        bottom: panel.bottom,
        barTop: bar.top,
        barTaps: Boolean(hit && m[0].contains(hit)),
        tabRows: document.querySelectorAll("#drawer .drawer__tab").length,
      };
    });
    ok((await isOpen(p)) && st.expanded === "true" && st.lit, `${tag}: one tap on Menu opens the sheet (aria-expanded, Menu lit)`);
    ok(st.current === "page", `${tag}: Home keeps aria-current under the sheet`);
    ok(st.focusIn && (await p.getByRole("dialog", { name: "Menu" }).count()) === 1, `${tag}: focus is in the "Menu" dialog`);
    ok(st.bottom <= st.barTop + 0.5 && st.barTaps, `${tag}: the sheet ends above the tab bar (${Math.round(st.bottom)} ≤ ${Math.round(st.barTop)}) and the bar takes taps`);
    ok(st.tabRows === 0, `${tag}: no Home/Battle/Play/Learn rows in the sheet (the bar has them)`);
    await p.screenshot({ path: `${OUT}${TAG}${name}-${w}-menu.png` });
    // the channel links: a new tab, not this one
    const links = await p.evaluate(() => [...document.querySelectorAll("#drawer a")].map((a) => `${a.target}|${/^https:/.test(a.href)}`));
    ok(links.length >= 1 && links.every((l) => l === "_blank|true"), `${tag}: the channel links open in a new tab (${links.length})`);

    // every place, then one Back to Home
    const PLACES = [
      ["the rank row", (d) => d.locator(".drawer__rank"), ".view.xp-guide", /view=xp/],
      ["Friends", (d) => d.getByRole("button", { name: /^Friends/ }), ".view.friends", /view=friends/],
      ["Puzzles", (d) => d.getByRole("button", { name: /^Puzzles/ }), ".view.learn--puzzles", /sec=puzzles/],
      ["Signifer's March", (d) => d.getByRole("button", { name: /^Signifer's March/ }), ".view.learn", /sec=march/],
      ["Settings", (d) => d.getByRole("button", { name: /^Settings/ }), ".view.about", /view=about/],
      ["Credits", (d) => d.getByRole("button", { name: /^Credits/ }), ".view.about", /view=about/],
      ["Sign in", (d) => d.getByRole("button", { name: /^Sign in/ }), ".view.about", /view=about/],
    ];
    if (await isOpen(p)) await p.keyboard.press("Escape");
    await p.waitForTimeout(300);
    for (const [label, find, sel, url] of PLACES) {
      await openMenu(p);
      const d = p.locator("#drawer");
      const item = find(d);
      if (!(await item.count())) {
        ok(false, `${tag}: ${label} is in the sheet`);
        continue;
      }
      await item.first().scrollIntoViewIfNeeded();
      await tapEl(p, item.first());
      await p.waitForTimeout(700);
      const there = (await p.locator(sel).count()) > 0 && url.test(p.url()) && !(await isOpen(p));
      ok(there, `${tag}: ${label} → ${sel} (${p.url().replace(BASE, "")}), sheet closed`);
      await p.goBack();
      await p.waitForTimeout(700);
      ok((await p.locator(".view.home").count()) === 1 && !(await isOpen(p)), `${tag}: one Back from ${label} → Home`);
    }

    // closing
    await openMenu(p);
    await p.keyboard.press("Escape");
    await p.waitForTimeout(400);
    const esc = await p.evaluate(() => ({ focus: document.activeElement?.classList.contains("menu-btn") ?? false, url: location.search }));
    ok(!(await isOpen(p)) && esc.focus, `${tag}: Escape closes it, focus back on Menu`);
    await p.waitForTimeout(300);
    // Back: closes, stays on the screen; the entry it made is gone (one more Back leaves Play for Home)
    await tapEl(p, p.locator(".tabbar").getByRole("button", { name: "Play" }));
    await p.waitForSelector(".view.play");
    await openMenu(p);
    await p.goBack();
    await p.waitForTimeout(600);
    ok(!(await isOpen(p)) && (await p.locator(".view.play").count()) === 1, `${tag}: Back closes the sheet and stays on Play`);
    await p.goBack();
    await p.waitForTimeout(600);
    ok((await p.locator(".view.home").count()) === 1, `${tag}: one more Back → Home (no stuck entry)`);
    // ✕, the scrim, Menu again
    await openMenu(p);
    await tapEl(p, p.getByRole("button", { name: "Close the menu" }));
    await p.waitForTimeout(450);
    ok(!(await isOpen(p)), `${tag}: ✕ closes it`);
    await openMenu(p);
    await p.touchscreen.tap(w / 2, 6);
    await p.waitForTimeout(450);
    const scrimOk = !(await isOpen(p));
    ok(scrimOk || (await p.evaluate(() => document.getElementById("drawer").getBoundingClientRect().top <= 8)), `${tag}: a tap above the sheet (the scrim) closes it${scrimOk ? "" : " (sheet is full height here)"}`);
    if (await isOpen(p)) await p.keyboard.press("Escape");
    await p.waitForTimeout(300);
    await openMenu(p);
    await openMenu(p);
    ok(!(await isOpen(p)) && (await p.locator(".view.home").count()) === 1, `${tag}: the Menu tab again closes it`);
    await openMenu(p);
    await tapEl(p, p.locator(".tabbar").getByRole("button", { name: "Learn" }));
    await p.waitForTimeout(700);
    ok(!(await isOpen(p)) && (await p.locator(".view.learn").count()) === 1, `${tag}: another tab with the sheet open → that tab, sheet closed`);
    await p.goBack();
    await p.waitForTimeout(600);
    ok((await p.locator(".view.home").count()) === 1, `${tag}: Back from it → Home`);
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), `${tag}: no horizontal overflow at the end`);
    if (errors.length) ok(false, `${tag}: page errors ${errors.join("; ")}`);
    await ctx.close();
  }

  // the Daily badge: a signed-in player with a username; the list's count comes from the real response, set to N.
  // It makes an account, so only on the local emulators (never against the live site).
  if (!LOCAL) {
    console.log(`skip ${name}: the badge part (it signs up; local emulators only)`);
    await browser.close();
    return;
  }
  const ctx = await ctxFor(browser, device, 360);
  let n = 2;
  await ctx.route(`${BASE}/api/daily`, async (r) => {
    const res = await r.fetch();
    const body = await res.json().catch(() => ({}));
    await r.fulfill({ response: res, json: { ...body, yourMove: n } });
  });
  const p = await ctx.newPage();
  await p.goto(`${BASE}/?view=about`);
  await p.locator("#settings-account").scrollIntoViewIfNeeded();
  await p.getByRole("radio", { name: "Create account" }).click();
  await p.fill("#account-email", `menu${name}${stamp}@example.com`);
  await p.fill("#account-new-password", "Legio-test-2026");
  await p.getByRole("checkbox", { name: /I am 13 or older and I agree/ }).check();
  await p.getByRole("button", { name: "Create my account" }).click();
  await p.waitForSelector("text=Saved to your account", { timeout: 20000 });
  await p.goto(`${BASE}/?view=friends`);
  await p.waitForSelector("#username");
  await p.fill("#username", `Menu_${name.slice(0, 2)}${stamp}`);
  await p.getByRole("button", { name: "Save my username" }).click();
  await p.waitForSelector(".fcode__code");
  await p.goto(`${BASE}/`);
  await p.waitForSelector(".tabbar .tab-badge", { timeout: 10000 }).catch(() => {});
  const b1 = await p.evaluate(() => ({ t: document.querySelector(".tabbar .tab-badge")?.textContent, label: document.querySelector(".tabbar .menu-btn")?.getAttribute("aria-label") }));
  ok(b1.t === "2" && b1.label === "Menu, 2 Daily games waiting for your move", `${name}: the Menu tab shows "2", read as "${b1.label}"`);
  await p.screenshot({ path: `${OUT}${TAG}${name}-360-badge.png` });
  await openMenu(p);
  const tile = p.locator("#drawer").getByRole("button", { name: "Friends, 2 Daily games waiting for your move" });
  ok((await tile.count()) === 1 && (await tile.locator(".tab-badge").textContent()) === "2", `${name}: the Friends tile shows "2" and "Daily · your move"`);
  await p.screenshot({ path: `${OUT}${TAG}${name}-360-badge-menu.png` });
  await p.keyboard.press("Escape");
  n = 12;
  await p.reload();
  await p.waitForFunction(() => document.querySelector(".tabbar .tab-badge")?.textContent === "9+", null, { timeout: 10000 }).catch(() => {});
  ok((await p.locator(".tabbar .tab-badge").textContent().catch(() => "")) === "9+", `${name}: 12 → "9+"`);
  n = 0;
  await p.reload();
  await p.waitForTimeout(1500);
  ok((await p.locator(".tabbar .tab-badge").count()) === 0 && (await menu(p).getAttribute("aria-label")) === "Menu", `${name}: 0 → no badge, the name is just "Menu"`);
  await ctx.close();
  await browser.close();
}

const which = process.env.WHICH ?? "both";
if (which !== "webkit") await run("chrome", () => chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" }), devices["Pixel 7"]);
if (which !== "chrome") await run("webkit", () => webkit.launch(), devices["iPhone 13"]);
if (failures.length) {
  console.log(`FAIL ${failures.length} of ${passed + failures.length} checks`);
  process.exit(1);
}
console.log(`Menu tab: all ${passed} checks passed`);
