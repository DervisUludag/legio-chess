// Home's Learn and Legion cards in the Play card's layout (Derviş's iPhone screenshot, 28 Dec 2026). Auth emulator
// stack (see drawer-shots.mjs), real Firebase blocked. States: signed out, no friends, friends + the Friends board
// (3-digit weekly XP from real saves, a 20-character username), the Global board (hidden → "Show me" → shown). Checks:
// the Learn card's three parts and the Legion button row in the battle card's column (equal left / right edges), each
// part ≥ 52 px and opening its Learn section; the board table inside the card panel (no cell on or past its edge);
// the scope toggle remembered; labels ≥ 4.5:1; no overflow; 13 themes + wood background at 390, Dark / Light /
// Legion wood at 360.   BASE=http://localhost:4173 OUT=… node scripts/home-cards2.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const AUTH = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-api-key";
const OUT = process.env.OUT ?? new URL("../screenshots/home-cards2/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const report = [];
const expect = (c, m) => c || errors.push(m);
const stamp = Date.now() % 100000;
const PW = "Legio-test-2026";
const THEMES = ["dark", "light", "steel", "neon", "emerald", "ice", "blossom", "mint", "lilac", "legionwood", "walnut", "ebony", "greenwood"];
const WOOD = new Set(["legionwood", "walnut", "ebony", "greenwood"]);

async function account(tag, name) {
  const email = `social-${tag}-${stamp}@example.com`;
  const r = await (await fetch(AUTH, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password: PW, returnSecureToken: true }) })).json();
  const token = r.idToken;
  const api = async (path, body, method) => {
    const res = await fetch(`${BASE}/api/${path}`, { method: method ?? (body ? "POST" : "GET"), headers: { authorization: `Bearer ${token}`, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return res.json().catch(() => ({}));
  };
  await api("me/register", { age: "13+", terms: "2026-12-27" });
  let code = null;
  // a name from an earlier run may be taken (Aurelianus_Maximus + 2 digits has 100 values; test:all, 30 Dec 2026:
  // a friend went missing): keep the length, draw new last characters until the server takes it
  for (let i = 0; name && !code && i < 8; i++) {
    if (i) name = name.slice(0, name.length - 3) + Math.random().toString(36).slice(2, 5).padEnd(3, "x");
    code = (await api("social/username", { name })).friendCode ?? null;
  }
  if (name && !code) throw new Error(`set-up: no username for ${tag}`);
  return { email, token, api, code, name };
}
async function open(theme, w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => (errors.push("real Firebase request"), r.abort()));
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.iconTip", "1");
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
  }, { "legio.theme": theme, ...(WOOD.has(theme) ? { "legio.woodbg": "1" } : {}) });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${theme}: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && !/400 \(Bad Request\)|WebSocket|502/.test(m.text()) && errors.push(`${theme}: ${m.text()}`));
  return { ctx, p };
}
async function signIn(p, a) {
  await p.goto(`${BASE}/?view=about`);
  await p.locator("#account-email").first().waitFor();
  await p.fill("#account-email", a.email);
  await p.fill("#account-password", PW);
  await p.locator("form").getByRole("button", { name: "Sign in" }).click();
  await p.waitForSelector("text=Saved to your account", { timeout: 20000 }).catch(() => errors.push(`sign-in of ${a.email} not confirmed`));
  await p.goto(`${BASE}/`);
  await p.waitForFunction(() => { const c = document.querySelector(".legion-card"); return c && !c.classList.contains("legion-card--busy") && !/Play your friends and climb/.test(c.textContent); }, null, { timeout: 20000 }).catch(() => errors.push(`${a.email}: Home still signed out`));
}
/** Weekly XP the way the app reports it: a first save counts nothing, the next one's gain counts. */
async function weekXp(a, xp) {
  const v = (await a.api("me/progress", { data: { xp: 0 }, version: 0 }, "PUT")).version;
  await a.api("me/progress", { data: { xp }, version: v }, "PUT");
}
const card = (p) => p.locator(".legion-card");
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

async function checks(p, w, tag) {
  await card(p).waitFor();
  await p.waitForFunction(() => !document.querySelector(".legion-card--busy"), null, { timeout: 15000 }).catch(() => errors.push(`${tag}: skeleton never resolved`));
  await p.waitForTimeout(300);
  const r = await p.evaluate(() => {
    const R = (e) => e.getBoundingClientRect();
    const a = [...document.querySelectorAll(".featured .featured__go > button")];
    const legion = [...document.querySelectorAll(".legion-card .featured__go > button")];
    const seg = document.querySelector(".learn-card .seg-go");
    const parts = [...document.querySelectorAll(".learn-card .seg-go__b")].map((e) => R(e));
    const panel = document.querySelector(".legion-card__panel");
    const pr = panel ? R(panel) : null;
    const cells = [...document.querySelectorAll(".legion-table td, .legion-table th, .legion-friend")].filter((e) => R(e).width > 0);
    const outside = pr ? cells.filter((e) => { const c = R(e); return c.left < pr.left - 0.5 || c.right > pr.right + 0.5; }).map((e) => e.textContent) : [];
    const cut = [...document.querySelectorAll(".legion-table__val, .legion-table__rank")].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent);
    return {
      wide: document.documentElement.scrollWidth,
      aL: R(a[0]).left, aR: R(a.at(-1)).right,
      bL: legion.length ? R(legion[0]).left : null, bR: legion.length ? R(legion.at(-1)).right : null,
      sL: seg ? R(seg).left : null, sR: seg ? R(seg).right : null,
      parts: parts.map((x) => [Math.round(x.width), Math.round(x.height)]),
      small: [...document.querySelectorAll(".legion-card button, .learn-card button")].filter((e) => R(e).height < 44).map((e) => e.textContent),
      outside, cut,
      text: document.querySelector(".legion-card").textContent.replace(/\s+/g, " "),
    };
  });
  expect(r.wide <= w, `${tag}: overflow ${r.wide}`);
  expect(!r.small.length, `${tag}: small targets ${r.small.join(", ")}`);
  expect(r.sL !== null && Math.abs(r.aL - r.sL) < 0.6 && Math.abs(r.aR - r.sR) < 0.6, `${tag}: Learn row not in the battle column (${r.aL}–${r.aR} vs ${r.sL}–${r.sR})`);
  expect(r.parts.length === 3 && r.parts.every(([pw, ph]) => ph >= 52 && Math.abs(pw - r.parts[0][0]) <= 1), `${tag}: Learn parts ${JSON.stringify(r.parts)}`);
  if (r.bL !== null) expect(Math.abs(r.aL - r.bL) < 0.6 && Math.abs(r.aR - r.bR) < 0.6, `${tag}: Legion row not in the battle column (${r.aL}–${r.aR} vs ${r.bL}–${r.bR})`);
  expect(!r.outside.length, `${tag}: cells outside the card panel: ${r.outside.join(" | ")}`);
  expect(!r.cut.length, `${tag}: cut values ${r.cut.join(" | ")}`);
  for (const c of await contrast(p, ".learn-card .orn-lab, .legion-card .orn-lab, .learn-card__line, .legion-table__rank, .legion-table__name, .legion-table__val, .legion-friend__name, .legion-scope button"))
    expect(c.ratio >= 4.5, `${tag}: "${c.text}" contrast ${c.ratio.toFixed(2)}`);
  return r;
}
/** The Play, Learn and Legion cards in one crop (full page, from the battle card's button row down). */
const shot = async (p, path) => {
  await p.waitForTimeout(250);
  const clip = await p.evaluate(() => {
    const top = document.querySelector(".featured .featured__go").getBoundingClientRect().top + scrollY - 12;
    const bottom = document.querySelector(".legion-card").getBoundingClientRect().bottom + scrollY + 12;
    return { x: 0, y: top, width: innerWidth, height: bottom - top };
  });
  await p.addStyleTag({ content: ".tabbar { visibility: hidden !important; }" });
  await p.screenshot({ path, fullPage: true, clip });
  await p.evaluate(() => document.querySelectorAll("style").forEach((s) => s.textContent.includes(".tabbar { visibility: hidden") && s.remove()));
};

// accounts: me + 4 friends (one with a 20-character name, two online, 3-digit weekly XP); a lonely account
const me = await account("me", `Me_${stamp % 10000}`);
const friends = [];
for (const [i, n] of [`Aurelianus_Maximus${String(stamp % 100).padStart(2, "0")}`, `Livia_${stamp % 1000}`, `Marcus_${stamp % 1000}`, `Tiberius_${stamp % 1000}`].entries()) friends.push(await account(`f${i}`, n));
expect(friends[0].name.length === 20, `long name is ${friends[0].name.length} chars`);
for (const f of friends) {
  await f.api("social/request", { code: me.code });
  await me.api("social/respond", { code: f.code, accept: true });
}
for (const [f, xp] of [[friends[0], 295], [friends[1], 140], [friends[2], 85], [friends[3], 960]]) await weekXp(f, xp);
const lonely = await account("lonely", `Solo_${stamp % 10000}`);
const sockets = [];
for (const f of friends.slice(0, 2)) {
  const ws = new WebSocket(`${BASE.replace("http", "ws")}/api/social/ws`);
  await new Promise((res) => ws.addEventListener("open", res, { once: true }));
  ws.send(JSON.stringify({ t: "hello", token: f.token }));
  sockets.push(ws);
}
await new Promise((r) => setTimeout(r, 800));

// the Learn card: each part opens its section (signed out is enough)
{
  const { ctx, p } = await open("dark", 390, 844);
  for (const [name, want] of [["Signifer's March", "March"], ["Puzzles", "Puzzles"], ["Lessons", "Lessons"]]) {
    await p.goto(`${BASE}/`);
    await p.locator(".learn-card .seg-go__b", { hasText: want }).click();
    await p.waitForSelector(".learn-hub");
    const on = await p.$eval('.learn-hub [role="radio"][aria-checked="true"]', (e) => e.textContent.trim());
    expect(on === want, `Learn card ${name} → ${on}`);
  }
  const line = await p.evaluate(async () => { location.hash = ""; return 0; });
  void line;
  await p.goto(`${BASE}/`);
  const t = (await p.locator(".learn-card__line").textContent()).replace(/\s+/g, " ");
  expect(/^March: I The March · Daily: \d\/7 lamps · Rating 800\?$/.test(t.trim()), `Learn line: "${t}"`);
  report.push(`Learn card: "${t.trim()}"; March / Puzzles / Lessons open their sections`);
  await ctx.close();
}
// signed out
for (const [t, w, h] of [["dark", 360, 800], ["light", 360, 800], ["legionwood", 360, 800]]) {
  const { ctx, p } = await open(t, w, h);
  await p.goto(`${BASE}/`);
  const r = await checks(p, w, `${t} ${w} signed out`);
  expect(/Sign in/.test(r.text) && /Legion/.test(r.text), `${t}: signed-out card ${r.text}`);
  await shot(p, `${OUT}${t}-${w}-signed-out.png`);
  await ctx.close();
}
report.push("signed out: Legion · one line · Sign in");
// no friends
for (const [t, w, h] of [["dark", 360, 800], ["light", 360, 800], ["legionwood", 360, 800]]) {
  const { ctx, p } = await open(t, w, h);
  await signIn(p, lonely);
  const r = await checks(p, w, `${t} ${w} no friends`);
  expect(r.text.includes(lonely.code) && /Add your first friend/.test(r.text) && /Copy my link/.test(r.text), `${t} no friends: ${r.text}`);
  await shot(p, `${OUT}${t}-${w}-no-friends.png`);
  await ctx.close();
}
report.push(`no friends: Legion · Add your first friend · your code · Copy my link`);
// friends board + global board; 13 themes at 390, three at 360
for (const t of THEMES)
  for (const w of t === "dark" || t === "light" || t === "legionwood" ? [360, 390] : [390]) {
    const { ctx, p } = await open(t, w, w === 390 ? 844 : 800);
    await signIn(p, me);
    if ((await card(p).locator('.legion-scope [aria-checked="true"]').textContent()) !== "Friends") await card(p).getByRole("radio", { name: "Friends" }).click();
    const r = await checks(p, w, `${t} ${w} friends`);
    const names = await card(p).locator(".legion-friend__name").allTextContents();
    expect(names.length === 4 && (await card(p).locator(".legion-friend").first().locator(".dot--on").count()) === 1, `${t}: friends row ${names.join(",")}`);
    const vals = await card(p).locator(".legion-table__val").allTextContents();
    expect(vals.slice(0, 3).join(" | ") === "960 XP | 295 XP | 140 XP" && /You/.test(r.text), `${t}: board ${vals.join(" | ")}`);
    expect(!friends.some((f) => r.text.includes(f.code)) && !r.text.includes(me.code), `${t}: a friend code is shown`);
    if (w === 360) await shot(p, `${OUT}${t}-${w}-friends.png`);
    // the Global board
    await card(p).getByRole("radio", { name: "Global" }).click();
    await p.waitForFunction(() => !/Loading the global board/.test(document.querySelector(".legion-card").textContent), null, { timeout: 10000 });
    const g = await checks(p, w, `${t} ${w} global`);
    if (t === "dark" && w === 360) {
      expect(/Show me on the global board/.test(g.text), `global hidden: ${g.text}`);
      await shot(p, `${OUT}dark-360-global-hidden.png`);
      await card(p).getByRole("switch", { name: /Show me on the global board/ }).click();
      await p.waitForFunction(() => !/Show me on the global board/.test(document.querySelector(".legion-card").textContent), null, { timeout: 10000 }).catch(() => errors.push("opt-in did not apply"));
      await checks(p, w, `${t} ${w} global shown`);
      await shot(p, `${OUT}dark-360-global.png`);
      // remembered
      await p.goto(`${BASE}/`);
      await p.waitForFunction(() => !document.querySelector(".legion-card--busy"), null, { timeout: 15000 });
      expect((await card(p).locator('.legion-scope [aria-checked="true"]').textContent()) === "Global", "scope not remembered");
      await card(p).getByRole("button", { name: "The full global board" }).click();
      await p.waitForSelector(".friends");
      await p.waitForTimeout(300);
      expect((await p.locator('.friends [role="radio"][aria-checked="true"]', { hasText: "Global" }).count()) === 1, "full board: not on the global scope");
    } else if (w === 360) await shot(p, `${OUT}${t}-${w}-global.png`);
    await card(p).getByRole("radio", { name: "Friends" }).click().catch(() => {});
    await ctx.close();
  }
report.push("friends: one row of 4 chips (online first, the 20-char name ellipsed), board 960 / 295 / 140 XP + You inside the panel; Global: Show me switch → shown, remembered, full board on Global; 13 themes (+ wood background) at 390, Dark / Light / Legion wood at 360: no overflow, ≥ 44 px, labels ≥ 4.5:1, rows in the battle column");
for (const s of sockets) s.close();
await browser.close();
console.log(report.join("\n"));
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Home cards: all checks pass.");
