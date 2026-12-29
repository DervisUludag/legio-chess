// The sender always sees a decline (CC / Derviş, 28 Dec 2026). Three signed-in test users on the emulators.
// Online at the time: a calm toast ("… declined your friend request." / "… your invite." / "… your Daily game."),
// the live invite's waiting screen closes ("declined your invite." vs "No answer from …" after 120 s, by a fast-
// forwarded clock), the live rematch decline. Away at the time: Friends › Sent requests "Declined", the Daily list
// "Declined by …" with Dismiss (shown once), Home's one-time line. "Not now" on an incoming sheet is not a decline.
// Needs: firebase auth emulator (9099), npm run rooms:auth (8787), npm run build:emulator + preview on 4173.
//   OUT=… node scripts/declines-e2e.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/declines/", import.meta.url).pathname;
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
const d1 = (sql) => JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", "legio", "--local", "--json", "--command", sql], { cwd: new URL("../worker/", import.meta.url).pathname, encoding: "utf8" }))[0].results;

async function phone(theme, email, clock = false) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript((t) => {
    if (location.protocol === "about:") return;
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.theme", t);
    localStorage.setItem("legio.iconTip", "1");
    localStorage.setItem("legio.pushAsked", "1");
  }, theme);
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => r.abort());
  const page = await ctx.newPage();
  if (clock) await page.clock.install();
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
const request = async (from, code) => {
  await from.goto(`${BASE}/?view=friends`);
  await from.fill("#add-friend", code);
  await from.getByRole("button", { name: "Send a friend request" }).click();
  await from.waitForSelector(".note-line:has-text('Request sent')");
};

const NA = `Aurelia_${stamp}`;
const NB = `Nana_${stamp}`;
const NC = `Gaius_${stamp}`;
const A = await phone("dark", `dca${stamp}@example.com`, true);
const B = await phone("light", `dcb${stamp}@example.com`);
const C = await phone("dark", `dcc${stamp}@example.com`);
try {
  for (const p of [A, B, C]) await signUp(p);
  const codeA = await pickName(A, NA);
  const codeB = await pickName(B, NB);
  const codeC = await pickName(C, NC);
  void codeA;

  // 1. friend request declined while A is online (on Home): the toast, then "Declined" in Sent requests
  await request(A, codeB);
  await A.goto(`${BASE}/`);
  await A.waitForSelector(".featured");
  await B.goto(`${BASE}/?view=friends`);
  await B.locator(".frow", { hasText: NA }).getByRole("button", { name: "Decline" }).click();
  await A.waitForSelector(`.social-toast:has-text("${NB} declined your friend request.")`, { timeout: 10000 });
  ok(true, "online: A sees \"Nana declined your friend request.\" at once (on Home)");
  await A.shot("1-toast-friend-request-declined");
  await A.goto(`${BASE}/?view=friends`);
  await A.waitForSelector(`.frow--declined:has-text("${NB}")`);
  ok(/Declined/.test(await A.locator(`.frow--declined:has-text("${NB}")`).textContent()), "Friends › Sent requests: \"Declined\"");
  await A.shot("2-sent-requests-declined", "#f-sent");
  ok(d1(`SELECT status FROM friend_requests r JOIN profiles p ON p.user_id = r.to_id WHERE p.username = '${NB}'`)[0].status === "declined", "the server keeps it as declined (7 days)");
  // B and A become friends after all (a new request after a decline is pending again)
  await request(A, codeB);
  await A.waitForSelector(`.frow--declined:has-text("${NB}")`, { state: "detached", timeout: 8000 });
  ok(true, "a new request replaces the declined one");
  await B.goto(`${BASE}/?view=friends`);
  await B.locator(".frow", { hasText: NA }).getByRole("button", { name: "Accept" }).click();
  await B.waitForSelector(`text=You and ${NA} are friends`);

  // 2. live invite declined: the waiting screen closes with the decline
  await A.goto(`${BASE}/?view=friends`);
  await A.waitForSelector(`.frow:has-text("${NB}") .dot--on`, { timeout: 15000 });
  await A.getByRole("button", { name: `Invite ${NB} to a game` }).click();
  await A.locator(".invite-modal").getByRole("button", { name: /Send invite/ }).click();
  await A.waitForSelector("text=to accept…");
  ok(/Waiting for .* to accept… \d+ s/.test(await A.locator(".invite-wait").textContent()), "A's waiting screen: \"Waiting for Nana to accept… 120 s\"");
  await A.shot("3-live-invite-waiting");
  await B.waitForSelector(".invite-modal:has-text('invites you to a game')", { timeout: 10000 });
  await B.locator(".invite-modal").getByRole("button", { name: "Decline" }).click();
  await A.waitForSelector(`.invite-wait:has-text("${NB} declined your invite.")`, { timeout: 10000 });
  ok(await A.locator(".social-toast").count(), "and the toast says it too");
  ok(!(await A.locator(".invite input.code").count()), "the waiting link box is closed");
  await A.shot("4-live-invite-declined");

  // 3. live invite with no answer: after 120 s "No answer from …" (clock fast-forwarded on A)
  await A.goto(`${BASE}/?view=friends`);
  await A.waitForSelector(`.frow:has-text("${NB}") .dot--on`, { timeout: 15000 });
  await A.getByRole("button", { name: `Invite ${NB} to a game` }).click();
  await A.locator(".invite-modal").getByRole("button", { name: /Send invite/ }).click();
  await A.waitForSelector("text=to accept…");
  await B.waitForSelector(".invite-modal:has-text('invites you to a game')", { timeout: 10000 });
  await A.clock.fastForward("02:05");
  await A.waitForSelector(`.invite-wait:has-text("No answer from ${NB}.")`, { timeout: 8000 });
  ok(true, "no answer for 120 s: \"No answer from Nana.\" (not \"declined\")");
  await A.shot("5-live-invite-no-answer");
  // B: Escape only hides it (not a decline)
  await B.keyboard.press("Escape");
  await B.waitForTimeout(300);

  // 4. Daily invite declined while A is online: toast
  await A.goto(`${BASE}/`);
  await A.waitForSelector(".featured");
  await A.goto(`${BASE}/?view=friends`);
  await A.locator(".frow", { hasText: NB }).getByRole("button", { name: /^Invite/ }).click();
  await A.getByRole("radio", { name: /Daily/ }).click();
  await A.locator(".invite-modal").getByRole("button", { name: /Send invite/ }).click();
  await A.waitForSelector("#daily-games:has-text('You invited')");
  await A.goto(`${BASE}/`);
  await A.waitForSelector(".featured");
  // B: "Not now" first (not a decline)
  await B.goto(`${BASE}/?view=friends`);
  if (await B.locator(".invite-modal:has-text('Daily game')").count()) await B.getByRole("button", { name: "Not now" }).click();
  ok(d1(`SELECT status FROM daily_invites i JOIN profiles p ON p.user_id = i.to_id WHERE p.username = '${NB}' ORDER BY at DESC LIMIT 1`)[0].status === "pending", "\"Not now\" on the incoming sheet is not a decline");
  await B.waitForSelector("#daily-games .frow--inv");
  await B.locator("#daily-games .frow--inv", { hasText: NA }).getByRole("button", { name: "Decline" }).click();
  await A.waitForSelector(`.social-toast:has-text("${NB} declined your Daily game.")`, { timeout: 10000 });
  ok(true, "online: \"Nana declined your Daily game.\"");
  await A.shot("6-toast-daily-declined");

  // 5. away when it happened: C declines A's request and B declines a Daily invite while A is closed
  await request(A, codeC);
  await A.locator(".frow", { hasText: NB }).getByRole("button", { name: /^Invite/ }).click();
  await A.getByRole("radio", { name: /Daily/ }).click();
  await A.getByRole("radio", { name: "7 days" }).click();
  await A.locator(".invite-modal").getByRole("button", { name: /Send invite/ }).click();
  await A.waitForSelector("#daily-games:has-text('You invited')");
  await A.goto("about:blank");
  await C.goto(`${BASE}/?view=friends`);
  await C.locator(".frow", { hasText: NA }).getByRole("button", { name: "Decline" }).click();
  await C.waitForSelector("text=Request declined");
  await B.goto(`${BASE}/?view=friends`);
  await B.waitForSelector("#daily-games .frow--inv");
  await B.locator("#daily-games .frow--inv", { hasText: NA }).getByRole("button", { name: "Decline" }).click();
  await B.waitForTimeout(500);
  // A comes back: Home's one-time line
  await A.goto(`${BASE}/`);
  await A.waitForSelector(".legion-card__declined", { timeout: 15000 });
  const line = await A.locator(".legion-card__declined").textContent();
  ok(/declined your (Daily game|friend request)\./.test(line) && /And 1 more/.test(line), `Home: one line "${line.trim()}"`);
  await A.shot("7-home-declined-line", ".legion-card");
  await A.reload();
  await A.waitForSelector(".legion-card .legion-table");
  await A.waitForTimeout(800);
  ok(!(await A.locator(".legion-card__declined").count()), "the Home line shows once");
  // Friends: Declined by … (Daily) with Dismiss, and the request row
  await A.goto(`${BASE}/?view=friends`);
  await A.waitForSelector(`#daily-games .frow--declined:has-text("Declined by ${NB}")`);
  ok(await A.locator(`.frow--declined:has-text("${NC}")`).count(), "Sent requests: Gaius declined");
  await A.shot("8-daily-declined-row", "#daily-games");
  await A.locator(`#daily-games .frow--declined`).getByRole("button", { name: /^Dismiss/ }).click();
  ok(!(await A.locator("#daily-games .frow--declined").count()), "Dismiss hides it");
  await A.reload();
  await A.waitForSelector("#f-list");
  await A.waitForTimeout(800);
  ok(!(await A.locator("#daily-games .frow--declined").count()), "the Daily decline was shown once (dismissed on the server)");

  // 6. the live rematch declined: the offerer's note
  const r = await fetch("http://127.0.0.1:8787/api/room", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ color: "w" }) }).then((x) => x.json());
  await A.evaluate(([c, sec]) => {
    const all = JSON.parse(localStorage.getItem("legio.rooms") ?? "{}");
    all[c] = { secret: sec, seat: "w", at: Date.now() };
    localStorage.setItem("legio.rooms", JSON.stringify(all));
  }, [r.code, r.secret]);
  await A.goto(`${BASE}/?room=${r.code}`);
  await B.goto(`${BASE}/?room=${r.code}`);
  await B.waitForSelector(".online-meta:has-text('you: Black')");
  await A.locator('.board [data-sq="e2"]').click();
  await A.locator('.board [data-sq="e4"]').click();
  await B.waitForSelector(".status:has-text('Your move')");
  await B.getByRole("button", { name: /^Resign/ }).click();
  await B.getByRole("button", { name: /Tap again to resign/ }).click();
  await A.waitForSelector(".status--end");
  await A.getByRole("button", { name: /^Rematch/ }).click();
  await B.waitForSelector(".rematch-box");
  await B.locator(".rematch-box").getByRole("button", { name: "Decline" }).click();
  await A.waitForSelector(".note-line:has-text('Your friend declined the rematch.')", { timeout: 8000 });
  ok(true, "live rematch: \"Your friend declined the rematch.\"");
  await A.shot("9-rematch-declined");
  if (errors.length) throw new Error("console/page errors:\n" + errors.join("\n"));
  console.log(`Declines e2e: ${passed} checks passed`);
} finally {
  await browser.close();
}
