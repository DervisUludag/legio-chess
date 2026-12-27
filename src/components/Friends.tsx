// Friends (docs/SOCIAL_PLAN.md): a username, your friend code and link, requests, the friends list with a green
// dot for who has the app open, invites to a game, remove / block / report, and the friends-only weekly board.
// Signed-in players who ticked the terms (13+); players without an account see why it is closed.
import { useCallback, useEffect, useState } from "react";
import { ScreenHead } from "./ScreenHead";
import { IconBtn } from "./Icon";
import { TermsSummary } from "./TermsSummary";
import { refreshProfile, register, useCloud } from "../lib/cloud";
import { remember } from "../lib/online";
import {
  clearNote,
  codeFrom,
  friendAction,
  friendLink,
  getBoard,
  getFriends,
  invite,
  NAME_RE,
  report,
  respond,
  sendRequest,
  setUsername,
  useSocial,
  type BoardRow,
  type Friend,
  type FriendsData,
} from "../lib/social";

type Props = { initialCode?: string; onAccount: () => void; onRoom: (code: string) => void; onLinkGame: () => void };

export function Friends({ initialCode, onAccount, onRoom, onLinkGame }: Props) {
  const cloud = useCloud();
  const p = cloud.profile;
  let body: React.ReactNode;
  if (cloud.status === "off" || cloud.status === "loading") body = <p className="dim">{cloud.status === "loading" ? "Loading…" : "Friends need the online save, which is not available right now."}</p>;
  else if (cloud.status !== "signed-in")
    body = (
      <div className="panel">
        <p>Sign in to add friends, see who's online, invite them to a game and compare your week.</p>
        <p className="dim">Playing never needs an account. You can still send anyone a game link from Play.</p>
        <button type="button" className="btn btn--primary" onClick={onAccount}>
          <span>Sign in</span> <span aria-hidden="true">→</span>
        </button>
      </div>
    );
  else if (!p) body = <p className="dim">Loading…</p>;
  else if (p.needsTerms) body = <TermsStep />;
  else if (!p.username) body = <UsernamePick />;
  else body = <FriendsMain initialCode={initialCode} onRoom={onRoom} onLinkGame={onLinkGame} />;
  return (
    <section className="view friends">
      <ScreenHead title="Friends" />
      {body}
    </section>
  );
}

function TermsStep() {
  const [agreed, setAgreed] = useState(false);
  return (
    <div className="panel account">
      <p>One step before friends:</p>
      <TermsSummary agreed={agreed} onAgree={setAgreed} />
      <button type="button" className="btn btn--primary" disabled={!agreed} onClick={() => void register()}>
        <span>Continue</span>
      </button>
    </div>
  );
}

/** Choose (or change) the username friends see. */
function UsernamePick({ current, onDone }: { current?: string; onDone?: () => void }) {
  const [name, setName] = useState(current ?? "");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const fmt = name.length === 0 || NAME_RE.test(name);
  return (
    <form
      className="panel account__form username-pick"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const r = await setUsername(name);
        setBusy(false);
        if (!r.ok) return setErr(r.data.error ?? "Couldn't save that name.");
        await refreshProfile();
        onDone?.();
      }}
    >
      {current ? null : <p>Choose the name your friends will see.</p>}
      <label className="field-label" htmlFor="username">
        Username · 3 to 20 letters, digits or _
      </label>
      <input
        id="username"
        className="field"
        value={name}
        maxLength={20}
        autoComplete="nickname"
        autoCapitalize="off"
        spellCheck={false}
        aria-invalid={!fmt}
        aria-describedby="username-help"
        onChange={(e) => {
          setName(e.target.value.replace(/\s/g, "_"));
          setErr("");
        }}
      />
      <p id="username-help" className={fmt && !err ? "dim" : "note-line"} aria-live="polite">
        {err || (fmt ? "Only your friends see it. You can change it once every 30 days." : "Use 3 to 20 letters, digits or _.")}
      </p>
      <button type="submit" className="btn btn--primary" disabled={!NAME_RE.test(name) || busy}>
        <span>{current ? "Save the new name" : "Save my username"}</span>
      </button>
    </form>
  );
}

function FriendsMain({ initialCode, onRoom, onLinkGame }: { initialCode?: string; onRoom: (code: string) => void; onLinkGame: () => void }) {
  const cloud = useCloud();
  const social = useSocial();
  const [data, setData] = useState<FriendsData | null>(null);
  const [board, setBoard] = useState<{ ends: string; rows: BoardRow[]; days: number } | null>(null);
  const [add, setAdd] = useState(initialCode ?? "");
  const [msg, setMsg] = useState(initialCode ? `Send a friend request to ${initialCode}?` : "");
  const [menu, setMenu] = useState<string | null>(null);
  const [rename, setRename] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = useCallback(
    () =>
      Promise.all([getFriends(), getBoard()]).then(([f, b]) => {
        if (f.ok) setData(f.data);
        // days left in the week, worked out when the board arrives
        if (b.ok) setBoard({ ...b.data, days: Math.max(0, Math.ceil((Date.parse(b.data.ends) - Date.now()) / 86400_000)) });
      }),
    [],
  );
  useEffect(() => {
    void load();
  }, [load, social.version]);
  useEffect(() => {
    if (!social.note) return;
    const t = setTimeout(clearNote, 5000);
    return () => clearTimeout(t);
  }, [social.note]);

  const online = new Set(social.online);
  const me = data?.me ?? { username: cloud.profile?.username ?? "", code: cloud.profile?.friendCode ?? "" };
  const link = friendLink(me.code);
  const act = async (fn: () => Promise<{ ok: boolean; data: { error?: string } }>, ok: string) => {
    const r = await fn();
    setMsg(r.ok ? ok : (r.data.error ?? "Something went wrong."));
    setMenu(null);
    void load();
  };

  return (
    <>
      {social.note ? (
        <p className="verdict verdict--ok" role="status">
          {social.note}
        </p>
      ) : null}
      <div className="panel fcode">
        <span className="field-label">Your friend code</span>
        <p className="fcode__code">
          <b className="lab" aria-label={`Friend code ${me.code.split("").join(" ")}`}>
            {me.code}
          </b>
        </p>
        <p className="dim">
          Friends see you as <b>{me.username}</b>.{" "}
          <button type="button" className="link link--inline" onClick={() => setRename((r) => !r)}>
            Change name
          </button>
        </p>
        {rename ? <UsernamePick current={me.username} onDone={() => setRename(false)} /> : null}
        <div className="actions">
          <IconBtn
            icon="copy-link"
            onClick={async () => {
              await navigator.clipboard?.writeText(link).catch(() => undefined);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
          >
            {copied ? "Link copied" : "Copy my link"}
          </IconBtn>
          {"share" in navigator ? (
            <IconBtn icon="share" onClick={() => void navigator.share({ title: "Legio Chess", text: `Add me on Legio Chess: ${me.code}`, url: link }).catch(() => undefined)}>
              Share
            </IconBtn>
          ) : null}
        </div>
      </div>

      <form
        className="panel account__form"
        onSubmit={async (e) => {
          e.preventDefault();
          const code = codeFrom(add);
          const r = await sendRequest(code);
          if (!r.ok) return setMsg(r.data.error ?? "Couldn't send the request.");
          setAdd("");
          setMsg(r.data.friends ? "You are friends now." : `Request sent to ${r.data.username}.`);
          void load();
        }}
      >
        <label className="field-label" htmlFor="add-friend">
          Add a friend · their code or link
        </label>
        <input id="add-friend" className="field" value={add} placeholder="LEGIO-7KQ2" autoCapitalize="characters" spellCheck={false} onChange={(e) => setAdd(e.target.value)} />
        <button type="submit" className="btn btn--primary" disabled={codeFrom(add).length < 10}>
          <span>Send a friend request</span>
        </button>
        {msg ? (
          <p className="note-line" role="status">
            {msg}
          </p>
        ) : null}
      </form>

      {data?.incoming.length ? (
        <section className="panel" aria-labelledby="f-incoming">
          <h2 className="display-h" id="f-incoming">
            Friend requests
          </h2>
          <ul className="flist">
            {data.incoming.map((f) => (
              <li key={f.code} className="frow">
                <span className="frow__name">
                  <b>{f.username}</b> <span className="dim">{f.code}</span>
                </span>
                <span className="frow__acts">
                  <button type="button" className="btn btn--sm btn--gold" onClick={() => void act(() => respond(f.code, true), `You and ${f.username} are friends.`)}>
                    Accept
                  </button>
                  <button type="button" className="btn btn--sm" onClick={() => void act(() => respond(f.code, false), "Request declined.")}>
                    Decline
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="panel" aria-labelledby="f-list">
        <h2 className="display-h" id="f-list">
          Friends {data ? <span className="dim">· {data.friends.filter((f) => online.has(f.code)).length} online</span> : null}
        </h2>
        {!data ? (
          <p className="dim">Loading…</p>
        ) : data.friends.length === 0 ? (
          <p className="dim">No friends yet. Send your link to someone you play with.</p>
        ) : (
          <ul className="flist">
            {data.friends.map((f) => (
              <FriendRow
                key={f.code}
                f={f}
                on={online.has(f.code)}
                open={menu === f.code}
                onMenu={() => setMenu(menu === f.code ? null : f.code)}
                onInvite={async () => {
                  const r = await invite(f.code);
                  if (r.ok) {
                    remember(r.data.room, r.data.secret, r.data.seat);
                    onRoom(r.data.room);
                  } else if (r.data.offline) setMsg(`${f.username} is offline. Send a game link instead.`);
                  else setMsg(r.data.error ?? "Couldn't send the invite.");
                }}
                onLinkGame={onLinkGame}
                onAction={(what) =>
                  void act(() => friendAction(what, f.code), what === "remove" ? `${f.username} removed.` : `${f.username} is blocked. They can't see you or invite you.`)
                }
                onReport={(reason, note) => void act(() => report(f.code, reason, note), "Thank you. We'll review the report.")}
              />
            ))}
          </ul>
        )}
        {data?.outgoing.length ? <p className="dim">Waiting for: {data.outgoing.map((f) => f.username).join(", ")}</p> : null}
      </section>

      <Board board={board} />

      {data?.blocked.length ? (
        <section className="panel" aria-labelledby="f-blocked">
          <h2 className="display-h" id="f-blocked">
            Blocked
          </h2>
          <ul className="flist">
            {data.blocked.map((f) => (
              <li key={f.code} className="frow">
                <span className="frow__name">
                  <b>{f.username}</b>
                </span>
                <button type="button" className="btn btn--sm" onClick={() => void act(() => friendAction("unblock", f.code), `${f.username} is unblocked.`)}>
                  Unblock
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

const REASONS = [
  { id: "insults", label: "Insults" },
  { id: "offensive name", label: "Offensive name" },
  { id: "cheating", label: "Cheating" },
  { id: "spam", label: "Spam" },
  { id: "other", label: "Other" },
];

function FriendRow({
  f,
  on,
  open,
  onMenu,
  onInvite,
  onLinkGame,
  onAction,
  onReport,
}: {
  f: Friend;
  on: boolean;
  open: boolean;
  onMenu: () => void;
  onInvite: () => void;
  onLinkGame: () => void;
  onAction: (what: "remove" | "block") => void;
  onReport: (reason: string, note: string) => void;
}) {
  const [confirm, setConfirm] = useState<"remove" | "block" | null>(null);
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  return (
    <li className={`frow${open ? " frow--open" : ""}`}>
      <span className={`dot${on ? " dot--on" : ""}`} aria-hidden="true" />
      <span className="frow__name">
        <b>{f.username}</b> <span className="dim">{on ? "online" : "offline"}</span>
      </span>
      <span className="frow__acts">
        {on ? (
          <button type="button" className="btn btn--sm btn--gold" onClick={onInvite} aria-label={`Invite ${f.username} to a game`}>
            Invite
          </button>
        ) : (
          <button type="button" className="btn btn--sm" onClick={onLinkGame} aria-label={`${f.username} is offline: send a game link`}>
            Game link
          </button>
        )}
        <IconBtn icon="more" label={`More for ${f.username}: remove, block, report`} onClick={onMenu} aria-expanded={open} />
      </span>
      {open ? (
        <div className="frow__menu">
          <div className="actions">
            <button type="button" className="btn btn--sm" onClick={() => (confirm === "remove" ? onAction("remove") : setConfirm("remove"))}>
              {confirm === "remove" ? "Tap again: remove" : "Remove"}
            </button>
            <button type="button" className="btn btn--sm btn--danger" onClick={() => (confirm === "block" ? onAction("block") : setConfirm("block"))}>
              {confirm === "block" ? "Tap again: block" : "Block"}
            </button>
            <button type="button" className="btn btn--sm" onClick={() => setReporting((r) => !r)} aria-expanded={reporting}>
              Report
            </button>
          </div>
          {reporting ? (
            <form
              className="account__form"
              onSubmit={(e) => {
                e.preventDefault();
                onReport(reason, note);
              }}
            >
              <span className="field-label">Why are you reporting {f.username}?</span>
              <div className="report-reasons" role="radiogroup" aria-label="Reason">
                {REASONS.map((r) => (
                  <button key={r.id} type="button" role="radio" aria-checked={reason === r.id} className={`chip-opt${reason === r.id ? " chip-opt--on" : ""}`} onClick={() => setReason(r.id)}>
                    {r.label}
                  </button>
                ))}
              </div>
              <label className="field-label" htmlFor={`note-${f.code}`}>
                Anything to add? (optional)
              </label>
              <input id={`note-${f.code}`} className="field" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
              <button type="submit" className="btn btn--sm btn--primary" disabled={!reason}>
                <span>Send the report</span>
              </button>
              <p className="dim">Reports are read by a person. Blocking is instant; a report alone doesn't block.</p>
            </form>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

function Board({ board }: { board: { ends: string; rows: BoardRow[]; days: number } | null }) {
  const days = board?.days ?? 0;
  return (
    <section className="panel" aria-labelledby="f-board">
      <h2 className="display-h" id="f-board">
        This week
      </h2>
      <p className="dim">You and your friends, Monday to Sunday (UTC){board ? ` · ends in ${days} day${days === 1 ? "" : "s"}` : ""}.</p>
      {!board ? (
        <p className="dim">Loading…</p>
      ) : (
        <table className="fboard">
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">Name</th>
              <th scope="col">XP</th>
              <th scope="col">Puzzles</th>
              <th scope="col">Online wins</th>
            </tr>
          </thead>
          <tbody>
            {board.rows.map((r, i) => (
              <tr key={r.code} className={r.me ? "fboard__me" : ""}>
                <td>{i + 1}</td>
                <th scope="row">
                  {r.username}
                  {r.me ? <span className="dim"> (you)</span> : null}
                </th>
                <td>{r.xp}</td>
                <td>{r.puzzles}</td>
                <td>{r.wins}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="dim small">XP and puzzles are reported by the app on each device. Online wins are counted by our game server (games between two signed-in friends; at most 3 wins against the same player a week).</p>
    </section>
  );
}
