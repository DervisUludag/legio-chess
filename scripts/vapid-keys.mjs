// Makes a VAPID key pair for Web Push (Daily games' "your move" notes). Prints the two Worker secrets; set them with
//   cd worker && npx wrangler secret put VAPID_PUBLIC   (paste the first value)
//   cd worker && npx wrangler secret put VAPID_PRIVATE  (paste the second value)
//   cd worker && npx wrangler secret put VAPID_SUBJECT  (https://legiochess.com)
// --dev-vars writes them to worker/.dev.vars instead (local tests; the file is gitignored).
import { appendFileSync, existsSync, readFileSync } from "node:fs";
const b64u = (b) => Buffer.from(b).toString("base64url");
const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
const pub = b64u(await crypto.subtle.exportKey("raw", kp.publicKey));
const priv = (await crypto.subtle.exportKey("jwk", kp.privateKey)).d;
if (process.argv.includes("--dev-vars")) {
  const f = new URL("../worker/.dev.vars", import.meta.url);
  if (existsSync(f) && /VAPID_PUBLIC/.test(readFileSync(f, "utf8"))) console.log("worker/.dev.vars already has VAPID keys");
  else appendFileSync(f, `VAPID_PUBLIC=${pub}\nVAPID_PRIVATE=${priv}\nVAPID_SUBJECT=https://legiochess.com\n`, { mode: 0o600 });
  console.log("written to worker/.dev.vars");
} else console.log(`VAPID_PUBLIC=${pub}\nVAPID_PRIVATE=${priv}\nVAPID_SUBJECT=https://legiochess.com`);
