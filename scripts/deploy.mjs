// Deploys the production build to Cloudflare Pages (project "legio-chess", branch main →
// legiochess.com). Run ONLY after Derviş's OK for that deploy.
// Reads CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID from .env.cloudflare (gitignored, chmod 600).
// The token is never printed. Steps: build → copy dist to a staging folder (without any
// wrangler.json the build may emit) → write a Pages wrangler.jsonc → wrangler pages deploy.
import { execSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const envFile = join(root, ".env.cloudflare");
if (!existsSync(envFile)) throw new Error(".env.cloudflare is missing");
const env = { ...process.env };
for (const line of readFileSync(envFile, "utf8").split("\n")) {
  const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
  if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
for (const k of ["CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID"]) if (!env[k]) throw new Error(`${k} not set in .env.cloudflare`);

const commit = execSync("git rev-parse --short HEAD", { cwd: root }).toString().trim();
const dirty = execSync("git status --porcelain -- src public index.html", { cwd: root }).toString().trim();
if (dirty && !process.argv.includes("--allow-dirty")) throw new Error("src/public/index.html have uncommitted changes; commit first (or pass --allow-dirty)");

execSync("npm run build", { cwd: root, stdio: "inherit" });

const stage = mkdtempSync(join(tmpdir(), "legio-deploy-"));
cpSync(join(root, "dist"), join(stage, "site"), { recursive: true });
rmSync(join(stage, "site", "wrangler.json"), { force: true });
// Pages Functions: /__/auth/* goes to Firebase's sign-in helper (Google sign-in by redirect
// on our own domain; functions/__/[[path]].js). Its host comes from the build's Firebase config (.env.production).
cpSync(join(root, "functions"), join(stage, "functions"), { recursive: true });
let authHost = "";
for (const line of readFileSync(join(root, ".env.production"), "utf8").split("\n")) {
  const m = line.match(/^\s*VITE_FIREBASE_AUTH_DOMAIN\s*=\s*["']?([a-z0-9.-]+\.firebaseapp\.com)["']?\s*$/);
  if (m) authHost = m[1];
}
if (!authHost) throw new Error("VITE_FIREBASE_AUTH_DOMAIN in .env.production must be <project>.firebaseapp.com (the proxy's target)");
writeFileSync(
  join(stage, "wrangler.jsonc"),
  JSON.stringify({ name: "legio-chess", pages_build_output_dir: "./site", compatibility_date: "2026-12-17", vars: { FIREBASE_AUTH_HOST: authHost } }, null, 2),
);

console.log(`Deploying ${commit} to Cloudflare Pages (legio-chess, main)…`);
const r = spawnSync("npx", ["--yes", "wrangler@4", "pages", "deploy", "--project-name", "legio-chess", "--branch", "main", "--commit-hash", commit], { cwd: stage, env, stdio: "inherit" });
rmSync(stage, { recursive: true, force: true });
process.exit(r.status ?? 1);
