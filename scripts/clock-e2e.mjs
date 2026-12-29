// Live-game clock and rematch in the app (CC / Derviş, 28 Dec 2026). Two signed-in friends on the emulators: A
// invites B Live with a 5+0 clock (the sheet's clock picker), B's invite says "5+0 clock", both plates show the
// clocks, the running one is lit and counts down. A game-link room with the local 3-second test clock: the low-time
// state (red, tenths), the flag result, then Rematch → offer → accept → both in a new room with colours swapped.
// The link flow's clock picker on the waiting screen. 390 and 360 screenshots.
// Needs: firebase auth emulator (9099), npm run rooms:auth (8787), npm run build:emulator + preview on 4173.
//   OUT=… node scripts/clock-e2e.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/clock/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
let passed = 0;
const ok = (c, m) => {
  if (!c) throw new Error(`FAIL ${m}`);
  passed++;
  console.log("ok ", m);
};
const stamp = Date.now() % 100000;
const PASS = "Legio-test-2026";

async function phone(theme, email, seed = {}, w = 390, h = 844) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(
    ([t, s]) => {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("legio.theme", t);
      localStorage.setItem("legio.iconTip", "1");
      for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    },
    [theme, seed],
  );
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => r.abort());
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${theme}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && !/WebSocket|net::/.test(m.text()) && errors.push(`${theme}: ${m.text()}`));
  page.ctx = ctx;
  page.email = email;
  page.shot = async (n, sel) => {
    if (sel) await page.locator(sel).first().evaluate((e) => e.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}${n}.png` });
  };
  return page;
}
async function signUp(p) {
  await p.goto(`${BASE}/?view=about`);
  await p.locator("#settings-account").scrollIntoViewIfNeeded();
  await p.getByRole("radio", { name: "Create account" }).click();
  await p.fill("#account-email", p.email);
  await p.fill("#account-new-password", PASS);
  await p.getByRole("checkbox", { name: /I am 13 or older and I agree/ }).check();
  await p.getByRole("button", { name: "Create my account" }).click();
  await p.waitForSelector("text=Saved to your account", { timeout: 20000 });
}
async function pickName(p, name) {
  await p.goto(`${BASE}/?view=friends`);
  await p.waitForSelector("#username");
  await p.fill("#username", name);
  await p.getByRole("button", { name: "Save my username" }).click();
  await p.waitForSelector(".fcode__code");
  return (await p.locator(".fcode__code b").textContent()).trim();
}
const clocks = (p) => p.$$eval(".stage .plate", (els) => els.map((e) => ({ text: e.querySelector(".plate__clock")?.textContent ?? null, run: Boolean(e.querySelector(".plate__clock--run")), low: Boolean(e.querySelector(".plate__clock--low")) })));
const sq = (p, s) => p.locator(`.board [data-sq="${s}"]`);
const move = async (p, a, b) => {
  await sq(p, a).click();
  await sq(p, b).click();
};
const noOverflow = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);

const NAME_A = `Livia_${stamp}`;
const NAME_B = `Quintus_${stamp}`;
const A = await phone("dark", `cla${stamp}@example.com`);
const B = await phone("light", `clb${stamp}@example.com`);
try {
  await signUp(A);
  await signUp(B);
  await pickName(A, NAME_A);
  const codeB = await pickName(B, NAME_B);
  await A.fill("#add-friend", codeB);
  await A.getByRole("button", { name: "Send a friend request" }).click();
  await B.goto(`${BASE}/?view=friends`);
  await B.getByRole("button", { name: "Accept" }).first().click();
  await B.waitForSelector(`text=You and ${NAME_A} are friends`);
  await A.goto(`${BASE}/?view=friends`);
  await A.waitForSelector(`.frow:has-text("${NAME_B}") .dot--on`, { timeout: 15000 });
  ok(true, "A and B are friends, both online");

  // 1. the Live card's clock picker
  await A.getByRole("button", { name: `Invite ${NAME_B} to a game` }).click();
  await A.waitForSelector(".invite-modal .mode-pick");
  ok((await A.getByRole("radio", { name: "None" }).getAttribute("aria-checked")) === "true", "Live: Clock None by default (today's behaviour)");
  await A.getByRole("radio", { name: "5+0" }).click();
  ok(/Each side has 5 minutes; out of time loses/.test(await A.locator(".invite-modal").textContent()), "the sheet explains 5+0");
  await A.shot("1-invite-live-clock");
  await A.locator(".invite-modal").getByRole("button", { name: /Send invite/ }).click();
  await A.waitForURL(/room=/);
  await B.waitForSelector(".invite-modal:has-text('5+0 clock')", { timeout: 15000 });
  ok(true, "B's invite says \"Normal chess, online, 5+0 clock\"");
  await B.shot("2-invite-received-clock");
  await B.locator(".invite-modal").getByRole("button", { name: "Accept" }).click();
  await B.waitForURL(/room=/);
  await A.waitForSelector(".stage .plate__clock");
  await B.waitForSelector(".stage .plate__clock");
  let ca = await clocks(A);
  ok(ca.every((c) => c.text === "5:00") && !ca.some((c) => c.run), `both plates show 5:00, still before White's first move (${JSON.stringify(ca)})`);
  const aWhite = (await A.locator(".online-meta").textContent()).includes("you: White");
  const W = aWhite ? A : B;
  const K = aWhite ? B : A;
  await move(W, "e2", "e4");
  await K.waitForSelector(".plate--bottom .plate__clock--run", { timeout: 8000 });
  await K.waitForTimeout(1600);
  const ck = await clocks(K);
  ok(ck[1].run && ck[1].text !== "5:00" && ck[0].text === "5:00", `Black's clock runs after White's first move (${JSON.stringify(ck)})`);
  await K.shot("3-both-clocks-running");
  await move(K, "e7", "e5");
  await W.waitForSelector(".plate--bottom .plate__clock--run", { timeout: 8000 });
  ok(true, "after Black's move White's clock runs");
  ok(await noOverflow(W), "clocks: no overflow at 390");
  await W.setViewportSize({ width: 360, height: 780 });
  await W.waitForTimeout(300);
  ok(await noOverflow(W), "clocks: no overflow at 360");
  await W.shot("4-clocks-360");
  await W.setViewportSize({ width: 390, height: 844 });

  // 2. low time, the flag and a rematch: a link room with the local 3 s test clock
  const r = await fetch("http://127.0.0.1:8787/api/room", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ color: "w", clock: "test-3s" }) }).then((x) => x.json());
  await A.evaluate(([c, sec]) => {
    const all = JSON.parse(localStorage.getItem("legio.rooms") ?? "{}");
    all[c] = { secret: sec, seat: "w", at: Date.now() };
    localStorage.setItem("legio.rooms", JSON.stringify(all));
  }, [r.code, r.secret]);
  await A.goto(`${BASE}/?room=${r.code}`);
  await B.goto(`${BASE}/?room=${r.code}`);
  await A.waitForSelector(".stage .plate__clock");
  await B.waitForSelector(".online-meta:has-text('you: Black')");
  await move(A, "d2", "d4");
  await B.waitForSelector(".plate--bottom .plate__clock--low", { timeout: 6000 });
  const low = await clocks(B);
  ok(low[1].low && /^\d\.\d$/.test(low[1].text), `low time: red, tenths under 10 s (${low[1].text})`);
  await B.shot("5-low-time");
  await move(B, "d7", "d5");
  // A now sits on it: the server flags A
  await A.waitForSelector(".status--end", { timeout: 8000 });
  const res = await A.locator(".status--end").textContent();
  ok(/Time ran out\. Black wins\./.test(res), `flag: "${res.trim()}"`);
  ok((await clocks(A))[1].text === "0.0", "the flagged clock shows 0.0");
  await A.shot("6-flag-result");

  // rematch: A offers, B accepts, both land in the new room with colours swapped
  await A.getByRole("button", { name: /^Rematch/ }).click();
  await A.waitForSelector("text=Rematch offered…");
  await B.waitForSelector(".rematch-box");
  await B.shot("7-rematch-offer");
  await B.locator(".rematch-box").getByRole("button", { name: "Accept" }).click();
  await A.waitForURL((u) => u.searchParams.get("room") && u.searchParams.get("room") !== r.code, { timeout: 8000 });
  await B.waitForURL((u) => u.searchParams.get("room") && u.searchParams.get("room") !== r.code, { timeout: 8000 });
  ok(new URL(A.url()).searchParams.get("room") === new URL(B.url()).searchParams.get("room"), "both phones in the same new room");
  await A.waitForSelector(".online-meta:has-text('you: Black')");
  await B.waitForSelector(".online-meta:has-text('you: White')");
  ok(true, "colours swapped: A plays Black, B White");
  ok((await clocks(A)).every((c) => c.text === "3.0"), "the same clock in the rematch (fresh)");
  await A.shot("8-rematch-started");

  // 3. the link flow: the clock picker on the waiting screen
  const C = await phone("dark", "x", { "legio.playMode": "online" });
  await C.goto(`${BASE}/?view=play`);
  await C.getByRole("button", { name: /Play a friend · send a link/ }).click();
  await C.waitForSelector(".clock-pick");
  await C.getByRole("radio", { name: "10+0" }).click();
  await C.waitForSelector(".stage .plate__clock:has-text('10:00')");
  ok(true, "link game: Clock 10+0 picked on the waiting screen, the plates show 10:00");
  await C.shot("9-link-waiting-clock", ".clock-pick");
  await C.ctx.close();
  if (errors.length) throw new Error("console/page errors:\n" + errors.join("\n"));
  console.log(`Clock e2e: ${passed} checks passed`);
} finally {
  await browser.close();
}
