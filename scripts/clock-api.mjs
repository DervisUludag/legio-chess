// The live-game clock and rematch on the server (worker/src/index.ts Room), plus the Daily rematch, without a
// browser: the local Worker (npm run rooms:auth: AUTH_EMULATOR, so the 3-second test clock exists) and the auth
// emulator for the Daily part. Checks: a clock room starts full and still; White's first move starts Black's clock;
// the mover pays the time used and gets the increment; a flag ends the game from the alarm (no move needed); a flag
// against a bare king is a draw; the clock can be set before the first move and not after; a rematch offer →
// accept makes a new room with both seats, colours swapped, the same clock; decline; Daily rematch with swapped
// colours.   node scripts/clock-api.mjs
import { execFileSync } from "node:child_process";

const HTTP = "http://127.0.0.1:8787/api";
const WS = "ws://127.0.0.1:8787/api";
let passed = 0;
const ok = (c, m) => {
  if (!c) throw new Error(`FAIL ${m}`);
  passed++;
  console.log("ok ", m);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function room(body) {
  return (await fetch(`${HTTP}/room`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })).json();
}
/** A seat's socket: collects messages, waits for one by type. */
function seat(code, secret) {
  const ws = new WebSocket(`${WS}/room/${code}/ws`);
  const box = [];
  const waiters = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    box.push(m);
    for (const w of [...waiters]) if (w.f(m)) (waiters.splice(waiters.indexOf(w), 1), w.r(m));
  };
  const s = {
    ws,
    box,
    open: new Promise((r) => (ws.onopen = r)),
    send: (m) => ws.send(JSON.stringify(m)),
    wait: (t, ms = 8000) =>
      new Promise((res, rej) => {
        const f = typeof t === "function" ? t : (m) => m.t === t;
        const hit = box.find(f);
        if (hit) return (box.splice(box.indexOf(hit), 1), res(hit));
        const w = { f, r: (m) => (box.splice(box.indexOf(m), 1), res(m)) };
        waiters.push(w);
        setTimeout(() => rej(new Error(`timeout waiting for ${t}`)), ms);
      }),
    close: () => ws.close(),
  };
  s.hello = async () => {
    await s.open;
    s.send({ t: "hello", secret });
    return s.wait("state");
  };
  return s;
}

// 1. a 5+0 room: full clocks, still until White's first move
{
  const r = await room({ color: "w", clock: "5+0" });
  const W = seat(r.code, r.secret);
  let st = await W.hello();
  ok(st.clock && st.clock.w === 300000 && st.clock.b === 300000 && st.clock.running === null, `5+0: 5:00 each, not running (${JSON.stringify(st.clock)})`);
  const B = seat(r.code);
  st = await B.hello();
  ok(st.you === "b" && st.clock.running === null, "Black joins; the clock still waits for White's first move");
  W.send({ t: "move", uci: "e2e4", ply: 0 });
  const m1 = await B.wait("move");
  ok(m1.clock.running === "b" && m1.clock.w === 300000, "White's first move is free; Black's clock runs");
  await sleep(1200);
  B.send({ t: "move", uci: "e7e5", ply: 1 });
  const m2 = await W.wait((m) => m.t === "move" && m.ply === 2);
  ok(m2.clock.b <= 298900 && m2.clock.b >= 297500 && m2.clock.running === "w", `Black paid ~1.2 s (${m2.clock.b} ms left), White runs`);
  // a reconnect resyncs the clock from the server
  W.close();
  const W2 = seat(r.code, r.secret);
  st = await W2.hello();
  ok(st.clock.running === "w" && st.clock.w < 300000 && typeof st.clock.now === "number", "reconnect: the clock comes back from the server (with its time)");
  W2.close();
  B.close();
}

// 2. increment and a flag from the alarm (test clock: 3 s + 1 s)
{
  const r = await room({ color: "w", clock: "test-3s" });
  const W = seat(r.code, r.secret);
  await W.hello();
  const B = seat(r.code);
  await B.hello();
  W.send({ t: "move", uci: "d2d4", ply: 0 });
  await B.wait("move");
  await sleep(500);
  B.send({ t: "move", uci: "d7d5", ply: 1 });
  const m = await W.wait((x) => x.t === "move" && x.ply === 2);
  ok(m.clock.b > 3000 && m.clock.b <= 3600, `increment: Black 3 s − 0.5 s + 1 s ≈ 3.5 s (${m.clock.b})`);
  // White now sits on it: the alarm flags White, no move needed
  const end = await B.wait("end", 7000);
  ok(end.result.winner === "b" && end.result.reason === "timeout", `flag: White out of time, Black wins (${JSON.stringify(end.result)})`);
  ok(end.clock.w === 0 && end.clock.running === null, "the flagged clock shows 0:00 and stops");
  W.close();
  B.close();
}

// 3. a flag against a bare king: a draw
{
  const r = await room({ color: "w", clock: "test-3s", fen: "k7/8/8/8/8/8/q7/4K3 w - - 0 1" });
  const W = seat(r.code, r.secret);
  await W.hello();
  const B = seat(r.code);
  await B.hello();
  W.send({ t: "move", uci: "e1d1", ply: 0 });
  await B.wait("move");
  const end = await W.wait("end", 7000);
  ok(end.result.winner === null && end.result.reason === "timeout vs insufficient material", `Black flags, White has a bare king: draw (${JSON.stringify(end.result)})`);
  W.close();
  B.close();
}

// 4. no clock by default; set before the first move (the link flow), refused after
{
  const r = await room({ color: "w" });
  const W = seat(r.code, r.secret);
  let st = await W.hello();
  ok(st.clock === null, "no clock by default (today's games)");
  W.send({ t: "clock", clock: "10+0" });
  st = await W.wait("state");
  ok(st.clock?.base === 600000, "the clock set before the first move: 10+0");
  W.send({ t: "clock", clock: "none" });
  st = await W.wait("state");
  ok(st.clock === null, "and back to none");
  const B = seat(r.code);
  await B.hello();
  W.send({ t: "move", uci: "e2e4", ply: 0 });
  await B.wait("move");
  W.send({ t: "clock", clock: "3+2" });
  const err = await W.wait("error");
  ok(/started/.test(err.error), "after the first move the clock can't change");
  W.close();
  B.close();
}

// 5. rematch: offer, accept → a new room, both seats, colours swapped, same clock; decline
{
  const r = await room({ color: "w", clock: "3+2" });
  const W = seat(r.code, r.secret);
  await W.hello();
  const B = seat(r.code);
  const bSt = await B.hello();
  void bSt;
  W.send({ t: "move", uci: "e2e4", ply: 0 });
  await B.wait("move");
  W.send({ t: "resign" });
  await B.wait("end");
  await W.wait("end");
  ok((await (async () => (W.send({ t: "rematch-answer", yes: true }), "sent"))()) === "sent", "an answer without an offer is ignored");
  W.send({ t: "rematch-offer" });
  const off = await B.wait("rematch-offer");
  ok(off.by === "w", "Black sees the rematch offer");
  B.send({ t: "rematch-answer", yes: true });
  const rw = await W.wait("rematch");
  const rb = await B.wait("rematch");
  ok(rw.code === rb.code && rw.code !== r.code && rw.seat === "b" && rb.seat === "w" && rw.secret && rb.secret && rw.secret !== rb.secret, `accepted: new room ${rw.code}, colours swapped (old White → ${rw.seat})`);
  const NW = seat(rw.code, rw.secret);
  const st = await NW.hello();
  ok(st.you === "b" && st.seats.w && st.seats.b && st.clock.base === 180000 && st.clock.inc === 2000 && st.moves.length === 0, "the new room: both seats taken, the same 3+2 clock, fresh");
  // a late offer on the old room points to the same new room
  W.send({ t: "rematch-offer" });
  const again = await W.wait("rematch");
  ok(again.code === rw.code, "offering again on the old room gives the same new room");
  NW.close();
  W.close();
  B.close();
  // decline
  const r2 = await room({ color: "w" });
  const W3 = seat(r2.code, r2.secret);
  await W3.hello();
  const B3 = seat(r2.code);
  await B3.hello();
  W3.send({ t: "move", uci: "e2e4", ply: 0 });
  await B3.wait("move");
  B3.send({ t: "resign" });
  await W3.wait("end");
  B3.send({ t: "rematch-offer" });
  await W3.wait("rematch-offer");
  W3.send({ t: "rematch-answer", yes: false });
  const dec = await B3.wait("rematch-declined");
  ok(dec.by === "w", "decline: the offerer hears it");
  W3.close();
  B3.close();
}

// 6. Daily rematch: colours swapped
{
  const EMU = "http://127.0.0.1:9099";
  const stamp = Date.now() % 100000;
  const d1 = (sql) => JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", "legio", "--local", "--json", "--command", sql], { cwd: new URL("../worker/", import.meta.url).pathname, encoding: "utf8" }))[0].results;
  const user = async (tag) => {
    const r = await fetch(`${EMU}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: `${tag}${stamp}@example.com`, password: "Legio-test-2026", returnSecureToken: true }) }).then((x) => x.json());
    const u = { token: r.idToken };
    u.call = (path, method = "GET", body) => fetch(`${HTTP}/${path}`, { method, headers: { authorization: `Bearer ${u.token}`, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined }).then((x) => x.json());
    await u.call("me/register", "POST", { age: "13+", terms: "2026-12-27" });
    u.code = (await u.call("social/username", "POST", { name: `${tag}_${stamp}` })).friendCode;
    return u;
  };
  const a = await user("rmA");
  const b = await user("rmB");
  await a.call("social/request", "POST", { code: b.code });
  await b.call("social/respond", "POST", { code: a.code, accept: true });
  const i1 = await a.call("daily/invite", "POST", { code: b.code, days: 3 });
  const g1 = await b.call("daily/invite/answer", "POST", { id: i1.id, accept: true });
  const aWas = (await a.call(`daily/${g1.game}`)).you;
  await a.call(`daily/${g1.game}/resign`, "POST", {});
  const i2 = await a.call("daily/invite", "POST", { code: b.code, days: 3, rematchOf: g1.game });
  ok(i2.rematch === true, "Daily rematch invite made from the ended game");
  ok((await b.call("daily")).incoming[0]?.rematchOf === g1.game, "B sees it as a rematch");
  const g2 = await b.call("daily/invite/answer", "POST", { id: i2.id, accept: true });
  const aNow = (await a.call(`daily/${g2.game}`)).you;
  ok(aNow !== aWas, `colours swapped: A was ${aWas}, now ${aNow}`);
  // limits still apply: a second rematch while this one is active
  const i3 = await a.call("daily/invite", "POST", { code: b.code, days: 3, rematchOf: g1.game });
  ok(i3.limit === "pair", `the pair limit still applies to rematches: "${i3.error}"`);
  d1(`DELETE FROM online_results WHERE room LIKE 'daily-%'`);
}

console.log(`Clock + rematch API: all ${passed} checks passed`);
