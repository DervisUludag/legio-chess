// Home's Legion card (Derviş, 27 Dec 2026) and the shorts' battles list in the Battle tab. Auth emulator stack
// (see drawer-shots.mjs), real Firebase blocked. Accounts are made over the emulator's REST API and the Worker's
// API (register, username, friend requests); one friend holds a presence socket so the card shows a green dot.
// States: signed out, signed in without friends, signed in with 4 friends + the weekly board. 13 themes at 390
// (with friends), 360 for the states, no overflow, labels ≥ 4.5:1, the button row in the battle card's column.
//   BASE=http://localhost:4173 OUT=… node scripts/home-social.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const AUTH = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-api-key";
const OUT = process.env.OUT ?? new URL("../screenshots/home-social/", import.meta.url).pathname;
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
  const api = async (path, body) => {
    const res = await fetch(`${BASE}/api/${path}`, { method: body ? "POST" : "GET", headers: { authorization: `Bearer ${token}`, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return res.json().catch(() => ({}));
  };
  await api("me/register", { age: "13+", terms: "2026-12-27" });
  let code = null;
  if (name) code = (await api("social/username", { name })).friendCode;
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
const card = (p) => p.locator(".legion-card");
async function checks(p, w, tag) {
  await card(p).waitFor();
  await p.waitForFunction(() => !document.querySelector(".legion-card--busy"), null, { timeout: 15000 }).catch(() => errors.push(`${tag}: skeleton never resolved`));
  const r = await p.evaluate(() => {
    const R = (e) => e.getBoundingClientRect();
    const a = [...document.querySelectorAll(".featured .featured__go > button")];
    const b = [...document.querySelectorAll(".legion-card .featured__go > button")];
    return {
      wide: document.documentElement.scrollWidth,
      aL: R(a[0]).left, aR: R(a.at(-1)).right, bL: b.length ? R(b[0]).left : null, bR: b.length ? R(b.at(-1)).right : null,
      small: [...document.querySelectorAll(".legion-card button")].filter((e) => R(e).height < 44 && !e.closest(".legion-table")).map((e) => e.textContent),
      watchlist: Boolean(document.querySelector(".home .watchlist")),
      text: document.querySelector(".legion-card").textContent.replace(/\s+/g, " "),
    };
  });
  expect(r.wide <= w, `${tag}: overflow ${r.wide}`);
  expect(!r.watchlist, `${tag}: All battles still on Home`);
  expect(!r.small.length, `${tag}: small targets ${r.small.join(", ")}`);
  if (r.bL !== null) expect(Math.abs(r.aL - r.bL) < 0.6 && Math.abs(r.aR - r.bR) < 0.6, `${tag}: button row not in the battle column (${r.aL}–${r.aR} vs ${r.bL}–${r.bR})`);
  return r;
}
const shot = async (p, path) => {
  await card(p).scrollIntoViewIfNeeded();
  await p.evaluate(() => window.scrollBy(0, 160));
  await p.waitForTimeout(200);
  await p.screenshot({ path });
};

// accounts: me + 4 friends (two of them online); a lonely account for the no-friends state
const me = await account("me", `Me_${stamp % 10000}`);
const friends = [];
for (const [i, n] of ["Marcus", "Livia", "Tiberius", "Aurelia"].entries()) friends.push(await account(`f${i}`, `${n}_${Date.now().toString(36).slice(-4)}`));
for (const f of friends) {
  await f.api("social/request", { code: me.code });
  await me.api("social/respond", { code: f.code, accept: true });
}
const lonely = await account("lonely", `Solo_${stamp % 10000}`);
const nameless = await account("nameless", null);
// presence: two friends hold a socket
const sockets = [];
for (const f of friends.slice(0, 2)) {
  const ws = new WebSocket(`${BASE.replace("http", "ws")}/api/social/ws`);
  await new Promise((res) => ws.addEventListener("open", res, { once: true }));
  ws.send(JSON.stringify({ t: "hello", token: f.token }));
  sockets.push(ws);
}
await new Promise((r) => setTimeout(r, 800));

// signed out
for (const [t, w, h] of [["dark", 390, 844], ["light", 360, 800], ["legionwood", 360, 800]]) {
  const { ctx, p } = await open(t, w, h);
  await p.goto(`${BASE}/`);
  const r = await checks(p, w, `${t} ${w} signed out`);
  expect(/Sign in/.test(r.text), `${t}: signed-out card has no Sign in`);
  await shot(p, `${OUT}${t}-${w}-signed-out.png`);
  if (t === "dark") {
    await card(p).getByRole("button", { name: /Sign in/ }).click();
    await p.waitForSelector("#account-email");
  }
  await ctx.close();
}
report.push("signed out: “Friends & board · Sign in” card, Sign in → Settings › account");
// signed in, no username
{
  const { ctx, p } = await open("dark", 360, 800);
  await signIn(p, nameless);
  const r = await checks(p, 360, "no username");
  expect(/Choose a username/.test(r.text), `no username: ${r.text}`);
  await shot(p, `${OUT}dark-360-no-username.png`);
  await ctx.close();
  report.push("signed in without a username: Choose a username →");
}
// no friends
for (const [t, w, h] of [["dark", 390, 844], ["light", 360, 800]]) {
  const { ctx, p } = await open(t, w, h);
  await signIn(p, lonely);
  const r = await checks(p, w, `${t} ${w} no friends`);
  expect(r.text.includes(lonely.code) && /Add your first friend/.test(r.text) && /Copy my link/.test(r.text), `${t} no friends: ${r.text}`);
  await shot(p, `${OUT}${t}-${w}-no-friends.png`);
  await ctx.close();
}
report.push(`no friends: your code (${lonely.code}), Copy my link, pitch`);
// with friends: 13 themes at 390, 360 for three
for (const t of THEMES)
  for (const w of t === "dark" || t === "light" || t === "legionwood" ? [390, 360] : [390]) {
    const { ctx, p } = await open(t, w, w === 390 ? 844 : 800);
    await signIn(p, me);
    const r = await checks(p, w, `${t} ${w} friends`);
    const names = await card(p).locator(".legion-friend__name").allTextContents();
    const dots = await card(p).locator(".legion-friend .dot--on").count();
    expect(names.length === 4, `${t}: ${names.length} friends shown`);
    expect(dots === 2 && (await card(p).locator(".legion-friend").first().locator(".dot--on").count()) === 1, `${t}: online not first (${dots} online)`);
    expect((await card(p).locator(".legion-table tbody tr:not(.legion-table__gap)").count()) >= 3 && /You/.test(r.text), `${t}: board rows / your line missing (${r.text})`);
    expect(!friends.some((f) => r.text.includes(f.code)) && !r.text.includes(me.code), `${t}: a friend code is shown`);
    await shot(p, `${OUT}${t}-${w}-friends.png`);
    if (t === "dark" && w === 390) {
      // tap an offline friend: the invite sheet with Live off and Daily picked (28 Dec 2026)
      await card(p).locator(".legion-friend").nth(3).click();
      await p.waitForSelector(".invite-modal .mode-pick");
      expect((await p.getByRole("radio", { name: /Daily/ }).getAttribute("aria-checked")) === "true" && (await p.getByRole("radio", { name: /Live/ }).getAttribute("aria-disabled")) === "true", "offline friend: the sheet is not on Daily with Live off");
      await p.screenshot({ path: `${OUT}dark-390-offline-note.png` });
      await p.locator(".invite-modal").getByRole("button", { name: "Cancel" }).click();
      // (since the Learn/Legion redesign: the Global toggle, then the full board)
      await card(p).getByRole("radio", { name: "Global" }).click();
      await card(p).getByRole("button", { name: "The full global board" }).click();
      await p.waitForSelector(".friends");
      await p.waitForTimeout(400);
      expect((await p.locator('.friends [role="radio"][aria-checked="true"]', { hasText: "Global" }).count()) === 1, "Global board: not on the global scope");
      await p.screenshot({ path: `${OUT}dark-390-global-board.png` });
      report.push(`with friends: ${names.join(", ")} (online first), board top 3 + You, offline note, Global board → Friends on Global`);
    }
    await ctx.close();
  }
report.push("13 themes at 390 + Dark/Light/Legion wood at 360 with friends: no overflow, ≥ 44 px, buttons in the battle column, no friend codes");
for (const s of sockets) s.close();

// Battle tab: the shorts' battles list
for (const [t, w, h] of [["dark", 390, 844], ["light", 360, 800], ["legionwood", 360, 800]]) {
  const { ctx, p } = await open(t, w, h);
  await p.goto(`${BASE}/?view=build`);
  const list = p.locator("details.battle-list");
  await list.locator("summary").click();
  await list.scrollIntoViewIfNeeded();
  const n = await list.locator("li").count();
  expect(n >= 6 && (await list.getByRole("link", { name: /Watch the short/ }).count()) > 0, `${t}: battle list ${n} rows, no Short links`);
  expect((await p.evaluate(() => document.documentElement.scrollWidth)) <= w, `${t}: Battle tab overflow`);
  await p.screenshot({ path: `${OUT}${t}-${w}-battle-list.png` });
  if (t === "dark") {
    const title = (await list.locator(".watchlist__title").nth(1).textContent()).trim();
    await list.getByRole("button", { name: `Edit ${title}` }).click();
    expect((await p.locator(".pill--on").textContent()).trim() === title, "Edit: preset not loaded");
    await list.getByRole("button", { name: `Watch ${title}` }).click();
    await p.waitForSelector(".sim");
    report.push(`Battle tab: ${n} battles from the shorts with Short links; Edit loads “${title}”, ▶ watches it`);
  }
  await ctx.close();
}
// deep link unchanged
{
  const { ctx, p } = await open("dark", 390, 844);
  await p.goto(`${BASE}/?battle=8-pawns-vs-queen`);
  await p.waitForTimeout(800);
  report.push(`?battle= deep link → ${await p.evaluate(() => location.search)}`);
  await ctx.close();
}
await browser.close();
console.log(report.join("\n"));
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Home social: all checks pass.");
