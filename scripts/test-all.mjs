// npm run test:all — every test against the local stack, one after another, with a summary table and a non-zero exit
// on any failure. The stack: the Firebase Auth emulator (9099), the Worker + D1 (npm run rooms:auth, 8787) and the
// emulator build served on 4173 (after tsc -b, which always runs first); whatever is not running is started here (and stopped at the end). Tests never touch
// real Firebase or the live site (npm run test:prod does the read-only live smoke test).
//   node scripts/test-all.mjs [--no-build] [--only a,b] [--skip a,b] [--full] [--no-retry]
//   A UI test that fails gets one more try (engine timing); the table says "PASS (retry)" for those.
//   --full adds the slow ones (the March puzzle re-checks with Stockfish, the puzzle pool) and runs the monkey 10 min
//   per browser instead of 3 (npm run test:monkey alone: 20 min, any seed).
import { spawn } from "node:child_process";
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname;
const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const list = (f) => (args.includes(f) ? args[args.indexOf(f) + 1].split(",") : null);
const OUT = `${ROOT}screenshots/test-all/`;
mkdirSync(OUT, { recursive: true });

/** name, kind (unit: no server; api: Worker; ui: the app on 4173), ts (needs the TS loader). */
const TESTS = [
  // rules and units
  ["coach-test", "unit", true],
  ["daily-test", "unit", true],
  ["glicko-test", "unit", true],
  // the server
  ["chess-rules", "api", true],
  ["daily-api", "api", false],
  ["clock-api", "api", false],
  ["random-daily-api", "api", false],
  ["google-api", "api", false],
  // the app
  ["play-army-ladder", "ui", true],
  ["en-passant", "ui", false],
  ["bot-thinking", "ui", false],
  ["promo-tap", "ui", false],
  ["more-actions", "ui", false],
  ["menu-tab", "ui", false],
  ["codex-qa", "ui", false],
  ["coach-e2e", "ui", false],
  ["drag-moves", "ui", false],
  ["captures", "ui", true],
  ["builder-scroll", "ui", false],
  ["play-persist", "ui", false],
  ["play-menu", "ui", false],
  ["quick-settings", "ui", false],
  ["home-play", "ui", false],
  ["home-polish", "ui", false],
  ["home-labels", "ui", false],
  ["home-cards2", "ui", false],
  ["desktop", "ui", false],
  ["learn-hub", "ui", false],
  ["march-ch1", "ui", false],
  ["gallia", "ui", false],
  ["britannia", "ui", false],
  ["aegyptus", "ui", false],
  ["germania", "ui", false],
  ["training", "ui", false],
  ["xp-guide", "ui", true],
  ["drawer-icons", "ui", false],
  ["drawer-shots", "ui", false],
  ["vs-motion", "ui", false],
  ["update-toast", "ui", false],
  // signed-in (the emulators)
  ["cloud-e2e", "ui", false],
  ["password-e2e", "ui", false],
  ["social-e2e", "ui", false],
  ["home-social", "ui", false],
  ["aquilifer-e2e", "ui", false],
  ["avatars-e2e", "ui", false],
  ["daily-e2e", "ui", false],
  ["clock-e2e", "ui", false],
  ["declines-e2e", "ui", false],
  ["random-daily-e2e", "ui", false],
  ["google-e2e", "ui", false],
  // the seeded random user: 3 minutes per browser here (Chrome Pixel 7 + WebKit iPhone 13, seed 303); --full: 10
  ["monkey", "ui", false],
];
const FULL = [
  // a frame-rate budget (≥ 55 fps at 4× CPU throttle): only meaningful on an idle machine
  ["wave2-check", "ui", false],
  ["aegyptus-verify", "unit", true],
  ["britannia-verify", "unit", true],
  ["germania-verify", "unit", true],
  ["pool-tests", "unit", true],
  ["daily-pool-check", "unit", true],
];
let tests = flag("--full") ? [...TESTS, ...FULL] : TESTS;
if (list("--only")) tests = tests.filter(([n]) => list("--only").includes(n));
if (list("--skip")) tests = tests.filter(([n]) => !list("--skip").includes(n));

const started = [];
const up = (url) => fetch(url).then(() => true, () => false);
const waitUp = async (url, ms) => {
  for (let t = 0; t < ms; t += 500) {
    if (await up(url)) return true;
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
};
const run = (cmd, a, opts = {}) =>
  new Promise((res) => {
    const p = spawn(cmd, a, { cwd: ROOT, env: { ...process.env, ...(opts.env ?? {}) }, stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    const keep = (d) => (out = (out + d).slice(-20000));
    p.stdout.on("data", keep);
    p.stderr.on("data", keep);
    const timer = opts.timeout ? setTimeout(() => p.kill("SIGKILL"), opts.timeout) : null;
    p.on("close", (code) => {
      if (timer) clearTimeout(timer);
      res({ code: code ?? 1, out });
    });
  });
const background = (name, cmd, a) => {
  const p = spawn(cmd, a, { cwd: ROOT, stdio: "ignore", detached: true });
  started.push({ name, p });
};

// the build and the stack
const needUi = tests.some(([, k]) => k === "ui");
const needApi = tests.some(([, k]) => k !== "unit");
// the type check first, always (also with --no-build or --only): the deploy runs tsc -b, the emulator build does not
process.stdout.write("type check (tsc -b) … ");
const tc = await run("npx", ["tsc", "-b"]);
console.log(tc.code === 0 ? "done" : "FAILED");
if (tc.code) (console.log(tc.out.slice(-4000)), process.exit(1));
if (needUi && !flag("--no-build")) {
  process.stdout.write("building the emulator app … ");
  const b = await run("npm", ["run", "build:emulator"]);
  console.log(b.code === 0 ? "done" : "FAILED");
  if (b.code) (console.log(b.out.slice(-2000)), process.exit(1));
}
if (needApi) {
  if (!(await up("http://127.0.0.1:9099/"))) {
    console.log("starting the Firebase Auth emulator (9099)");
    background("auth emulator", "npx", ["firebase-tools", "emulators:start", "--only", "auth", "--project", "demo-legio"]);
    if (!(await waitUp("http://127.0.0.1:9099/", 90000))) (console.log("the auth emulator did not start"), process.exit(1));
  }
  if (!(await up("http://127.0.0.1:8787/api/room/AAAAAA"))) {
    console.log("starting the Worker (8787)");
    background("worker", "npm", ["run", "rooms:auth"]);
    if (!(await waitUp("http://127.0.0.1:8787/api/room/AAAAAA", 90000))) (console.log("the Worker did not start"), process.exit(1));
  }
}
if (needUi && !(await up("http://localhost:4173/"))) {
  console.log("serving the emulator app (4173)");
  background("preview", "npx", ["vite", "preview", "--port", "4173", "--outDir", "dist-emulator", "--bypass-lock"]);
  if (!(await waitUp("http://localhost:4173/", 30000))) (console.log("the preview did not start"), process.exit(1));
}

// the tests, one after another (they share the local D1 and the ports)
const results = [];
for (const [name, kind, ts] of tests) {
  const t0 = Date.now();
  process.stdout.write(`${name.padEnd(18)} `);
  const a = ts ? ["--import", "./scripts/ts-register.mjs", `scripts/${name}.mjs`] : [`scripts/${name}.mjs`];
  const env = { BASE: "http://localhost:4173", OUT: `${OUT}${name}/` };
  // the update test edits a copy of the build (its sw.js) and serves it itself
  if (name === "monkey") Object.assign(env, { MINUTES: flag("--full") ? "10" : "3", SEED: "303" });
  if (name === "update-toast") {
    const dir = `${OUT}update-dist`;
    rmSync(dir, { recursive: true, force: true });
    cpSync(`${ROOT}dist-emulator`, dir, { recursive: true });
    Object.assign(env, { DIR: dir, PORT: "4176" });
  }
  // a test that plays the real engine (whose replies depend on timing) gets one more try; a pass on the second try is
  // shown as "PASS (retry)", never hidden
  let r = await run(process.execPath, a, { env, timeout: 15 * 60_000 });
  const passed = (x) => x.code === 0 && !/^FAIL|\bFAIL\b/.test(x.out.trim().split("\n").slice(-3).join(" "));
  let retried = false;
  if (!passed(r) && kind === "ui" && !flag("--no-retry")) {
    writeFileSync(`${OUT}${name}.first-try.log`, r.out);
    r = await run(process.execPath, a, { env, timeout: 15 * 60_000 });
    retried = true;
  }
  const lines = r.out.trim().split("\n").filter(Boolean);
  const last = lines[lines.length - 1] ?? "";
  const ok = passed(r);
  const secs = Math.round((Date.now() - t0) / 1000);
  results.push({ name, kind, ok, retried, secs, note: ok ? last : (lines.find((l) => /FAIL|Error|Timeout/.test(l)) ?? last), out: r.out });
  console.log(`${ok ? (retried ? "PASS*" : "PASS ") : "FAIL "} ${String(secs).padStart(4)} s  ${(ok ? last : results.at(-1).note).slice(0, 90)}`);
  if (!ok) writeFileSync(`${OUT}${name}.log`, r.out);
}

for (const s of started) {
  try {
    process.kill(-s.p.pid);
  } catch {
    /* already gone */
  }
}

// the summary
const failed = results.filter((r) => !r.ok);
const total = results.reduce((n, r) => n + r.secs, 0);
const table = [
  "| Test | Kind | Result | Time |",
  "| --- | --- | --- | ---: |",
  ...results.map((r) => `| ${r.name} | ${r.kind} | ${r.ok ? (r.retried ? "PASS (retry)" : "PASS") : "**FAIL**"} | ${r.secs} s |`),
  "",
  `${results.length - failed.length} of ${results.length} passed${results.some((r) => r.ok && r.retried) ? ` (${results.filter((r) => r.ok && r.retried).map((r) => r.name).join(", ")} on the second try)` : ""} · ${Math.round(total / 60)} min`,
].join("\n");
writeFileSync(`${OUT}summary.md`, table + "\n");
console.log("\n" + table);
if (failed.length) {
  console.log(`\nFAILED: ${failed.map((f) => f.name).join(", ")} (logs in screenshots/test-all/<name>.log)`);
  process.exit(1);
}
