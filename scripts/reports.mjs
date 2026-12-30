// Reviewing reports (CC runs it; there is no public endpoint). Reads and writes production D1 through wrangler
// (--remote, the default) or the local dev D1 (--local, for tests). docs/RANDOM_DAILY_SERVER.md › Reviewing reports.
//
//   node scripts/reports.mjs list [--all] [--local]
//       open reports (or all with --all), newest first: id, when, reason, the reported player (name, code, hidden),
//       the reporter (member / guest, and whether that guest finished a game against them), the note
//   node scripts/reports.mjs review <id> keep|clear [--local]
//       <id> is a report id from the list; it acts on that report's player:
//       clear  the name is fine: every open name report on them is marked reviewed, and the name shows again
//       keep   the name goes for good: it becomes Legionary_XXXX (4 of the friend code; they may choose a new name
//              after the usual 30 days), the name reports are marked reviewed and nothing stays hidden
//       For a report that is not about the name (cheating, insults, other), both only mark it reviewed.
import { execFileSync } from "node:child_process";

const args = process.argv.slice(2);
const where = args.includes("--local") ? "--local" : "--remote";
const rest = args.filter((a) => !a.startsWith("--"));
const sql = (s) =>
  JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", "legio", where, "--json", "--command", s], { cwd: new URL("../worker/", import.meta.url).pathname, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }))[0]
    .results;
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const usage = () => {
  console.log("usage: node scripts/reports.mjs list [--all] [--local]\n       node scripts/reports.mjs review <id> keep|clear [--local]");
  process.exit(2);
};

if (rest[0] === "list") {
  const rows = sql(`SELECT r.id, r.at, r.reason, r.note, r.reviewed, p.username, p.friend_code AS code, p.hidden, u.guest AS rguest, rp.username AS reporter,
      EXISTS (SELECT 1 FROM daily_games g WHERE g.status = 'over' AND ((g.white_id = r.reporter AND g.black_id = r.reported) OR (g.black_id = r.reporter AND g.white_id = r.reported))) AS played
    FROM reports r LEFT JOIN profiles p ON p.user_id = r.reported LEFT JOIN users u ON u.id = r.reporter LEFT JOIN profiles rp ON rp.user_id = r.reporter
    ${args.includes("--all") ? "" : "WHERE r.reviewed = 0"} ORDER BY r.at DESC LIMIT 200`);
  if (!rows.length) console.log("No open reports.");
  for (const r of rows)
    console.log(
      `#${r.id}  ${new Date(r.at).toISOString().slice(0, 16).replace("T", " ")}  ${r.reason}${r.reviewed ? " (reviewed)" : ""}\n` +
        `     about: ${r.username ?? "(deleted)"} ${r.code ?? ""}${r.hidden ? "  [hidden]" : ""}\n` +
        `     from:  ${r.reporter ?? "(deleted)"}${r.rguest ? ` (guest${r.played ? ", finished a game with them" : ", no finished game: not counted"})` : ""}\n` +
        (r.note ? `     note:  ${r.note}\n` : ""),
    );
} else if (rest[0] === "review" && /^\d+$/.test(rest[1] ?? "") && ["keep", "clear"].includes(rest[2])) {
  const [rep] = sql(`SELECT r.id, r.reported, r.reason, p.username, p.friend_code AS code FROM reports r LEFT JOIN profiles p ON p.user_id = r.reported WHERE r.id = ${Number(rest[1])}`);
  if (!rep) (console.log(`No report #${rest[1]}.`), process.exit(1));
  const who = q(rep.reported);
  if (rep.reason !== "offensive name") {
    sql(`UPDATE reports SET reviewed = 1 WHERE id = ${rep.id}`);
    console.log(`#${rep.id} (${rep.reason}) marked reviewed.`);
  } else if (rest[2] === "clear") {
    sql(`UPDATE reports SET reviewed = 1 WHERE reported = ${who} AND reason = 'offensive name'`);
    sql(`UPDATE profiles SET hidden = 0 WHERE user_id = ${who}`);
    console.log(`Cleared: ${rep.username} shows again; its name reports are reviewed.`);
  } else {
    if (!rep.code) (console.log("That player has no profile any more."), process.exit(1));
    let name = `Legionary_${rep.code.slice(-4)}`;
    for (let i = 2; sql(`SELECT 1 AS x FROM profiles WHERE username_lc = ${q(name.toLowerCase())} AND user_id != ${who}`).length; i++) name = `Legionary_${rep.code.slice(-4)}${i}`;
    sql(`UPDATE profiles SET username = ${q(name)}, username_lc = ${q(name.toLowerCase())}, hidden = 0, name_at = ${Date.now()} WHERE user_id = ${who}`);
    sql(`UPDATE reports SET reviewed = 1 WHERE reported = ${who} AND reason = 'offensive name'`);
    console.log(`Kept: "${rep.username}" is now ${name} for good; its name reports are reviewed.`);
  }
} else usage();
