// Home's "Legion" card (Derviş, 27 / 28 Dec 2026) in the Play card's layout: "— LEGION —" with a Friends | Global
// toggle (remembered), friends as one row of round chips with presence, a board table (# · name · value; top 3 and
// your row) inside the card's panel, then the button row in the battle card's column. Friends = XP this week;
// Global = the opt-in global board, this week's wins (as the Friends screen opens it), with a "Show me" switch when
// you are hidden. Or the first-friend step with your code, or a sign-in prompt. Fetched after Home has painted (a
// skeleton meanwhile), quietly hidden on an error. Usernames only; the only friend code shown is your own.
import { TitledName, type Titled } from "./NameTitle";
import { Avatar } from "./Avatar";
import { useEffect, useState, type ReactNode } from "react";
import { IconBtn } from "./Icon";
import { useCloud } from "../lib/cloud";
import { DailyRow, InviteSheet, NeedNet } from "./Daily";
import { useOnline } from "../lib/net";
import { myTurn, sortGames, useDaily } from "../lib/daily";
import { friendLink, getBoard, getFriends, getGlobal, setGlobalShown, useSocial, type BoardRow, type Friend, type FriendsData, type GlobalBoard } from "../lib/social";

const SCOPE_KEY = "legio.legionScope";
type Scope = "friends" | "global";

type Props = {
  onFriends: (board?: "global") => void;
  onAccount: () => void;
  onRoom: (code: string) => void;
  onDaily: (id: string) => void;
  onDailyList: () => void;
  onLinkGame: () => void;
};

export function LegionCard({ onFriends, onAccount, onRoom, onDaily, onDailyList, onLinkGame }: Props) {
  const cloud = useCloud();
  const netOn = useOnline();
  const daily = useDaily().data;
  const [inviting, setInviting] = useState<Friend | null>(null);
  // declines since the last visit: one small line, once (the time of the newest one seen is kept)
  const [declineSeen] = useState(() => Number(localStorage.getItem("legio.declineSeen")) || 0);
  const social = useSocial();
  const named = cloud.status === "signed-in" && Boolean(cloud.profile?.username) && !cloud.profile?.needsTerms;
  const [data, setData] = useState<{ friends: FriendsData; rows: BoardRow[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const [msg, setMsg] = useState("");
  const [copied, setCopied] = useState(false);
  const [scope, setScopeState] = useState<Scope>(() => (localStorage.getItem(SCOPE_KEY) === "global" ? "global" : "friends"));
  const setScope = (v: Scope) => {
    setScopeState(v);
    localStorage.setItem(SCOPE_KEY, v);
  };
  const [global, setGlobal] = useState<GlobalBoard | null | "error">(null);
  const [gVer, setGVer] = useState(0);
  useEffect(() => {
    if (!named || scope !== "global") return;
    let live = true;
    getGlobal("week")
      .then((r) => live && setGlobal(r.ok ? r.data : "error"))
      .catch(() => live && setGlobal("error"));
    return () => {
      live = false;
    };
  }, [named, scope, gVer]);

  useEffect(() => {
    if (!named) return;
    let live = true;
    // after the first paint: Home's own content never waits for the social calls
    const t = setTimeout(() => {
      Promise.all([getFriends(), getBoard()])
        .then(([f, b]) => {
          if (!live) return;
          if (f.ok && b.ok) setData({ friends: f.data, rows: b.data.rows });
          else setFailed(true);
        })
        .catch(() => live && setFailed(true));
    }, 0);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [named, social.version]);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(""), 4000);
    return () => clearTimeout(t);
  }, [msg]);

  // offline first: the save may not even know who is signed in without the network
  if (!netOn)
    return (
      <section className="play-card legion-card" aria-labelledby="legion-title">
        <div className="play-card__head legion-card__panel">
          <span className="orn-lab" id="legion-title">
            Legion
          </span>
          <NeedNet what="Friends and Daily games" />
        </div>
      </section>
    );
  if (cloud.status === "off" || failed) return null;
  const shell = (body: ReactNode, go: ReactNode, busy = false) => (
    <section className={`play-card legion-card${busy ? " legion-card--busy" : ""}`} aria-labelledby="legion-title" aria-busy={busy || undefined}>
      <div className="play-card__head legion-card__panel">{body}</div>
      {go}
      <p className="legion-card__msg" role="status" aria-live="polite">
        {msg}
      </p>
    </section>
  );

  const skeleton = () =>
    shell(
      <>
        <span className="orn-lab" id="legion-title">
          Legion
        </span>
        <div className="legion-skel" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <span className="sr-only">Loading your friends</span>
      </>,
      null,
      true,
    );
  // still finding out who is signed in: no flash of Sign in for a signed-in player
  if (!data && (cloud.status === "loading" || cloud.status === "signing-in" || (cloud.status === "signed-in" && !cloud.profile))) return skeleton();
  // signed out: one line and Sign in
  if (cloud.status !== "signed-in")
    return shell(
      <div className="legion-card__head">
        <span className="orn-lab" id="legion-title">
          Legion
        </span>
        <span className="play-card__line legion-card__wrap">Play your friends and climb the weekly board.</span>
      </div>,
      <div className="featured__go">
        <button type="button" className="btn btn--primary" onClick={onAccount}>
          <span>Sign in</span> <span aria-hidden="true">→</span>
        </button>
        <IconBtn icon="drawer-friends" label="Friends" tip="Friends" onClick={() => onFriends()} />
      </div>,
    );
  // signed in without a username yet
  if (!named)
    return shell(
      <div className="legion-card__head">
        <span className="orn-lab" id="legion-title">
          Legion
        </span>
        <span className="play-card__line legion-card__wrap">Choose a username to add friends and join the weekly board.</span>
      </div>,
      <div className="featured__go featured__go--one">
        <button type="button" className="btn btn--primary" onClick={() => onFriends()}>
          <span>Choose a username</span> <span aria-hidden="true">→</span>
        </button>
      </div>,
    );
  // loading: a skeleton of the friends row and the board
  if (!data) return skeleton();

  const online = new Set(social.online);
  const me = data.friends.me;
  const friends = [...data.friends.friends].sort((a, b) => Number(online.has(b.code)) - Number(online.has(a.code)) || a.username.localeCompare(b.username));

  // no friends yet: your code, Copy my link, Share
  if (!friends.length) {
    const link = friendLink(me.code);
    return shell(
      <div className="legion-card__head">
        <span className="orn-lab" id="legion-title">
          Legion
        </span>
        <span className="legion-card__sub">Add your first friend</span>
        <span className="play-card__line">
          <span className="play-card__key">Your code</span> <b>{me.code}</b>
        </span>
        <span className="legion-card__pitch">Friends share a weekly board: XP, puzzles and online wins.</span>
      </div>,
      <div className="featured__go">
        <button
          type="button"
          className="btn btn--primary"
          onClick={async () => {
            await navigator.clipboard?.writeText(link).catch(() => undefined);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
        >
          <span>{copied ? "Link copied" : "Copy my link"}</span> <span aria-hidden="true">→</span>
        </button>
        {"share" in navigator ? (
          <IconBtn icon="share" label="Share my friend link" tip="Share" onClick={() => void navigator.share({ title: "Legio Chess", text: `Add me on Legio Chess: ${me.code}`, url: link }).catch(() => undefined)} />
        ) : (
          <IconBtn icon="drawer-friends" label="Friends" tip="Friends" onClick={() => onFriends()} />
        )}
      </div>,
    );
  }

  // the board: friends (XP this week) or the global board (this week's wins)
  type Row = { key: string; rank: number; name: string; value: string; me: boolean; t?: Titled };
  let rows: Row[] = [];
  let mine: Row | null = null;
  let boardNote: ReactNode = null;
  if (scope === "friends") {
    rows = data.rows.slice(0, 3).map((r, i) => ({ key: r.code, rank: i + 1, name: r.me ? "You" : r.username, value: `${r.xp.toLocaleString("en-US")} XP`, me: Boolean(r.me), t: r }));
    const k = data.rows.findIndex((r) => r.me);
    if (k >= 3) mine = { key: "me", rank: k + 1, name: "You", value: `${data.rows[k].xp.toLocaleString("en-US")} XP`, me: true };
  } else if (global === null) boardNote = <span className="dim">Loading the global board…</span>;
  else if (global === "error") boardNote = <span className="dim">The global board could not load.</span>;
  else {
    const g = global;
    const wins = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "win" : "wins"}`;
    rows = g.rows.slice(0, 3).map((r, i) => ({ key: r.ref, rank: i + 1, name: r.ref === g.me.ref ? "You" : r.username, value: wins(r.value), me: r.ref === g.me.ref, t: r }));
    if (!g.rows.length) boardNote = <span className="dim">Nobody on this week's board yet.</span>;
    if (!g.me.shown)
      boardNote = (
        <>
          {boardNote}
          <button
            type="button"
            role="switch"
            aria-checked={false}
            className="legion-optin"
            onClick={async () => {
              await setGlobalShown(true);
              setGVer((v) => v + 1);
            }}
          >
            <span>Show me on the global board</span>
            <span className="toggle__knob" aria-hidden="true" />
          </button>
        </>
      );
    else if (g.me.rank && g.me.rank > 3) mine = { key: "me", rank: g.me.rank, name: "You", value: wins(g.me.value), me: true };
    else if (!g.me.eligible) boardNote = <>{boardNote}<span className="dim">You: not on this week's board yet (a counted online win puts you on it).</span></>;
  }
  const declines = [
    ...data.friends.outgoing.filter((f) => f.declined && (f.declinedAt ?? 0) > declineSeen).map((f) => ({ at: f.declinedAt ?? 0, text: `${f.username} declined your friend request.` })),
    ...(daily?.outgoing ?? []).filter((i) => i.declined && (i.declinedAt ?? 0) > declineSeen).map((i) => ({ at: i.declinedAt ?? 0, text: `${i.to?.username} declined your ${i.rematchOf ? "Daily rematch" : "Daily game"}.` })),
  ].sort((a, b) => b.at - a.at);
  const dailyRows = sortGames((daily?.games ?? []).filter((g) => g.status === "active")).slice(0, 3);
  const yourMove = (daily?.games ?? []).filter(myTurn).length;
  const line = (r: Row) => (
    <tr key={r.key} className={r.me ? "legion-table__me" : undefined}>
      <td className="legion-table__rank">#{r.rank}</td>
      <th scope="row" className="legion-table__name">
        <TitledName name={r.name} t={r.t} av />
      </th>
      <td className="legion-table__val">{r.value}</td>
    </tr>
  );
  return shell(
    <>
      <div className="legion-card__top">
        <span className="orn-lab" id="legion-title">
          Legion
        </span>
        <div className="legion-scope" role="radiogroup" aria-label="Board">
          {(["friends", "global"] as const).map((v) => (
            <button key={v} type="button" role="radio" aria-checked={scope === v} className={scope === v ? "on" : ""} onClick={() => setScope(v)}>
              {v === "friends" ? "Friends" : "Global"}
            </button>
          ))}
        </div>
      </div>
      <ul className="legion-friends" aria-label="Friends, online first">
        {friends.slice(0, 4).map((f) => {
          const on = online.has(f.code);
          return (
            <li key={f.code}>
              <button
                type="button"
                className="legion-friend"
                aria-label={`${f.username}${f.aquilifer ? " (Aquilifer)" : ""}, ${on ? "online" : "offline"}. Invite to a game`}
                onClick={() => setInviting(f)}
              >
                <span className="avatar-dot" aria-hidden="true">
                  <Avatar id={f.avatar} size={26} />
                  <span className={`dot${on ? " dot--on" : ""}`} />
                </span>
                <span className="legion-friend__name">
                  <TitledName name={f.username} t={f} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {dailyRows.length ? (
        <p className="legion-daily-head">
          <span className="legion-daily-head__lab">Daily games</span>
          {yourMove ? (
            <span className="move-badge" role="status">
              Your move: {yourMove}
            </span>
          ) : null}
        </p>
      ) : null}
      {dailyRows.length ? (
        <ul className="dlist dlist--home" aria-label="Daily games">
          {dailyRows.map((g) => (
            <DailyRow key={g.id} g={g} compact onOpen={onDaily} />
          ))}
        </ul>
      ) : null}
      {inviting ? <InviteSheet friend={inviting} online={online.has(inviting.code)} onClose={() => setInviting(null)} onRoom={onRoom} onOpenDaily={onDailyList} onLinkGame={onLinkGame} /> : null}
      {rows.length || mine ? (
        <table className="legion-table">
          <caption className="sr-only">{scope === "friends" ? "This week among friends" : "The global board, this week's wins"}</caption>
          <colgroup>
            <col className="legion-table__c-rank" />
            <col />
            <col className="legion-table__c-val" />
          </colgroup>
          <tbody>
            {rows.map(line)}
            {mine ? (
              <>
                <tr className="legion-table__gap" aria-hidden="true">
                  <td colSpan={3} />
                </tr>
                {line(mine)}
              </>
            ) : null}
          </tbody>
        </table>
      ) : null}
      {boardNote ? <div className="legion-card__note">{boardNote}</div> : null}
      {declines.length ? (
        <p className="legion-card__declined" role="status">
          {declines[0].text}
          {declines.length > 1 ? <span className="dim"> And {declines.length - 1} more on Friends.</span> : null}
        </p>
      ) : null}
      <DeclineSeen at={declines[0]?.at ?? 0} />
    </>,
    <div className="featured__go">
      {yourMove ? (
        <button type="button" className="btn btn--primary" onClick={onDailyList}>
          <span>Daily games · {yourMove} to play</span> <span aria-hidden="true">→</span>
        </button>
      ) : (
        <button type="button" className="btn btn--primary" onClick={() => onFriends()}>
          <span>Friends</span> <span aria-hidden="true">→</span>
        </button>
      )}
      <IconBtn icon="review-graph" label={scope === "global" ? "The full global board" : "The full friends board"} tip="Full board" onClick={() => onFriends(scope === "global" ? "global" : undefined)} />
    </div>,
  );
}

/** Remembers the newest decline shown on Home, so the line appears only once. */
function DeclineSeen({ at }: { at: number }) {
  useEffect(() => {
    if (at && at > (Number(localStorage.getItem("legio.declineSeen")) || 0)) localStorage.setItem("legio.declineSeen", String(at));
  }, [at]);
  return null;
}
