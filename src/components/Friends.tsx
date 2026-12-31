// Friends (docs/SOCIAL_PLAN.md): a username, your friend code and link, requests, the friends list with a green
// dot for who has the app open, invites to a game, remove / block / report, and the friends-only weekly board.
// Signed-in players who ticked the terms (13+); players without an account see why it is closed.
import { RankCoin, RankLine, TitledName } from "./NameTitle";
import { Avatar } from "./Avatar";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { ScreenHead } from "./ScreenHead";
import { IconBtn } from "./Icon";
import { TermsSummary } from "./TermsSummary";
import { GoogleButton } from "./GoogleButton";
import { DailySection, InviteSheet, NeedNet } from "./Daily";
import { RandomDaily } from "./RandomDaily";
import { useOnline } from "../lib/net";
import { Seg } from "./Ui";
import { refreshProfile, register, useCloud } from "../lib/cloud";
import {
  clearNote,
  codeFrom,
  friendAction,
  friendLink,
  getBoard,
  getFriends,
  getGlobal,
  reportRow,
  setGlobalShown,
  NAME_RE,
  report,
  respond,
  sendRequest,
  setUsername,
  useSocial,
  type BoardRow,
  type Friend,
  type FriendsData,
  type GlobalBoard,
} from "../lib/social";

type Props = { initialCode?: string; onAccount: () => void; onRoom: (code: string) => void; onLinkGame: () => void; onDaily: (id: string) => void; onBot: () => void; onPuzzles: () => void };

export function Friends({ initialCode, onAccount, onRoom, onLinkGame, onDaily, onBot, onPuzzles }: Props) {
  const cloud = useCloud();
  const online = useOnline();
  const p = cloud.profile;
  let body: React.ReactNode;
  if (!online) body = <NeedNet page onBot={onBot} onPuzzles={onPuzzles} />;
  else if (cloud.status === "off" || cloud.status === "loading") body = <p className="dim">{cloud.status === "loading" ? "Loading…" : "Friends need the online save, which is not available right now."}</p>;
  else if (cloud.status !== "signed-in")
    body = (
      <div className="panel">
        <p>Sign in to add friends, see who's online, invite them to a game and compare your week.</p>
        <p className="dim">Playing never needs an account. You can still send anyone a game link from Play.</p>
        <button type="button" className="btn btn--primary" onClick={onAccount}>
          <span>Sign in</span> <span aria-hidden="true">→</span>
        </button>
        <GoogleButton />
      </div>
    );
  else if (!p) body = <p className="dim">Loading…</p>;
  else if (p.needsTerms) body = <TermsStep />;
  else if (!p.username) body = <UsernamePick />;
  else body = <FriendsMain initialCode={initialCode} onRoom={onRoom} onLinkGame={onLinkGame} onDaily={onDaily} />;
  // Random Daily stays in one place through every sign-in state, so its sheet and message survive a guest sign-in
  // (or a refused one) instead of being rebuilt; hidden only while a member still has the terms or name step
  const rdOn = online && (cloud.status === "signed-out" || (cloud.status === "signed-in" && (cloud.guest || !p || (!p.needsTerms && Boolean(p.username)))));
  return (
    <section className="view friends">
      <ScreenHead title="Friends" />
      {rdOn ? <RandomDaily onOpen={onDaily} onBot={onBot} onAccount={onAccount} /> : null}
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

function FriendsMain({ initialCode, onRoom, onLinkGame, onDaily }: { initialCode?: string; onRoom: (code: string) => void; onLinkGame: () => void; onDaily: (id: string) => void }) {
  const cloud = useCloud();
  const social = useSocial();
  const [data, setData] = useState<FriendsData | null>(null);
  const [board, setBoard] = useState<{ ends: string; rows: BoardRow[]; days: number } | null>(null);
  const [add, setAdd] = useState(initialCode ?? "");
  const [msg, setMsg] = useState(initialCode ? `Send a friend request to ${initialCode}?` : "");
  const [menu, setMenu] = useState<string | null>(null);
  const [rename, setRename] = useState(false);
  const [copied, setCopied] = useState(false);
  const [inviting, setInviting] = useState<Friend | null>(null);
  // "Daily games ›" from Home or the invite sheet: scroll to the list once it is there
  useEffect(() => {
    if (sessionStorage.getItem("legio.friendsAt") !== "daily") return;
    let n = 0;
    const t = setInterval(() => {
      const el = document.getElementById("daily-games");
      if (el || ++n > 20) {
        clearInterval(t);
        sessionStorage.removeItem("legio.friendsAt");
        el?.scrollIntoView({ block: "start" });
      }
    }, 100);
    return () => clearInterval(t);
  }, []);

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
      <DailySection onOpen={onDaily} />
      {inviting ? (
        <InviteSheet
          friend={inviting}
          online={online.has(inviting.code)}
          onClose={() => setInviting(null)}
          onRoom={onRoom}
          onLinkGame={onLinkGame}
          onOpenDaily={() => document.getElementById("daily-games")?.scrollIntoView({ block: "start" })}
        />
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
          {/* never a "0 online" line (design pack 1): the count shows only when a friend is online */}
          Friends {data && data.friends.some((f) => online.has(f.code)) ? <span className="dim">· {data.friends.filter((f) => online.has(f.code)).length} online</span> : null}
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
                onInvite={() => setInviting(f)}
                onAction={(what) =>
                  void act(() => friendAction(what, f.code), what === "remove" ? `${f.username} removed.` : `${f.username} is blocked. They can't see you or invite you.`)
                }
                onReport={(reason, note) => void act(() => report(f.code, reason, note), "Thank you. We'll review the report.")}
              />
            ))}
          </ul>
        )}
        {data?.outgoing.length ? (
          <>
            <h3 className="lab" id="f-sent">
              Sent requests
            </h3>
            <ul className="flist" aria-labelledby="f-sent">
              {data.outgoing.map((f) => (
                <li key={f.code} className={`frow${f.declined ? " frow--declined" : ""}`}>
                  <span className="frow__name">
                    <b>{f.username}</b>
                    <span className="name-rank">{f.declined ? "Declined your friend request" : "Waiting for an answer"}</span>
                  </span>
                  {f.declined ? <span className="declined-tag">Declined</span> : null}
                </li>
              ))}
            </ul>
          </>
        ) : null}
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
  onAction,
  onReport,
}: {
  f: Friend;
  on: boolean;
  open: boolean;
  onMenu: () => void;
  onInvite: () => void;
  onAction: (what: "remove" | "block") => void;
  onReport: (reason: string, note: string) => void;
}) {
  const [confirm, setConfirm] = useState<"remove" | "block" | null>(null);
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  return (
    <li className={`frow${open ? " frow--open" : ""}`}>
      <span className="avatar-dot" aria-hidden="true">
        <Avatar id={f.avatar} size={40} />
        <span className={`dot${on ? " dot--on" : ""}`} />
      </span>
      <span className="frow__name">
        {f.rank ? (
          <>
            <TitledName name={f.username} t={f} strong />
            <span className="name-rank">
              {on ? "online" : "offline"} · <RankCoin rank={f.rank} />
              {f.rank}
            </span>
          </>
        ) : (
          <>
            <b>{f.username}</b> <span className="dim">{on ? "online" : "offline"}</span>
          </>
        )}
      </span>
      <span className="frow__acts">
        <button type="button" className={`btn btn--sm${on ? " btn--gold" : ""}`} onClick={onInvite} aria-label={`Invite ${f.username} to a game${on ? "" : " (offline: a Daily game)"}`}>
          Invite
        </button>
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
  // Home › Legion › Global board opens on the global scope (once)
  const [scope, setScope] = useState<"friends" | "global">(() => (sessionStorage.getItem("legio.boardScope") === "global" ? "global" : "friends"));
  const at = useRef<HTMLElement>(null);
  useEffect(() => {
    sessionStorage.removeItem("legio.boardScope");
    // after the view's own scroll to the top
    if (scope === "global") setTimeout(() => at.current?.scrollIntoView({ block: "start" }), 60);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <section className="panel" aria-labelledby="f-board" ref={at}>
      <h2 className="display-h" id="f-board">
        Leaderboard
      </h2>
      <Seg
        label="Leaderboard"
        value={scope}
        onChange={setScope}
        options={[
          { id: "friends", label: "Friends" },
          { id: "global", label: "Global" },
        ]}
      />
      {scope === "global" ? (
        <GlobalView />
      ) : (
        <>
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
                      <TitledName name={r.username} t={r} you={r.me} av />
                      <RankLine t={r} />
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
        </>
      )}
    </section>
  );
}

/** The global board: opt-in only, server-verified online results, top 50 plus your own line. */
function GlobalView() {
  const [board, setBoard] = useState<"week" | "all">("week");
  const [data, setData] = useState<GlobalBoard | null>(null);
  const [reporting, setReporting] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const load = useCallback(() => getGlobal(board).then((r) => r.ok && setData(r.data)), [board]);
  useEffect(() => {
    void load();
  }, [load]);
  const me = data?.me;
  const inTop = Boolean(me?.ref && data?.rows.some((r) => r.ref === me.ref));
  const unit = board === "week" ? "Wins" : "Rating";
  return (
    <div className="gboard">
      <button
        type="button"
        role="switch"
        aria-checked={Boolean(me?.shown)}
        className={`toggle${me?.shown ? " toggle--on" : ""}`}
        disabled={!data}
        onClick={async () => {
          if (!me) return;
          await setGlobalShown(!me.shown);
          void load();
        }}
      >
        <span className="toggle__text">
          <b>Show me on the global board</b>
          <span className="dim">Your username, rating and counted games, nothing else. Off: you're hidden.</span>
        </span>
        <span className="toggle__knob" aria-hidden="true" />
      </button>
      <Seg
        label="Global board"
        value={board}
        onChange={setBoard}
        options={[
          { id: "week", label: "This week" },
          { id: "all", label: "All time" },
        ]}
      />
      {!data ? (
        <p className="dim">Loading…</p>
      ) : (
        <>
          {data.rows.length === 0 ? (
            <p className="dim">Nobody on this board yet. Play friends online and opt in to be the first.</p>
          ) : (
            <table className="fboard gboard__table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Name</th>
                  <th scope="col">{unit}</th>
                  <th scope="col">Games</th>
                  <th scope="col">
                    <span className="sr-only">Report</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r, i) => {
                  const mine = r.ref === me?.ref;
                  return (
                    <Fragment key={r.ref}>
                      <tr className={mine ? "fboard__me" : ""}>
                        <td>{i + 1}</td>
                        <th scope="row">
                          <TitledName name={r.username} t={r} you={mine} av />
                          <RankLine t={r} />
                          {board === "week" && r.rating ? (
                            <span className="name-rank gboard__rt">
                              rating {r.rating}
                              {r.provisional ? "?" : ""}
                              {r.delta ? ` (${r.delta > 0 ? "+" : "−"}${Math.abs(r.delta)})` : ""}
                            </span>
                          ) : null}
                        </th>
                        <td>{r.value}</td>
                        <td>{r.games}</td>
                        <td className="gboard__act">
                          {mine ? null : <IconBtn icon="more" label={`Report ${r.username}`} tip="Report" className="ibtn--plain" onClick={() => setReporting(reporting === r.ref ? null : r.ref)} />}
                        </td>
                      </tr>
                      {reporting === r.ref ? (
                        <tr>
                          <td colSpan={5}>
                            <RowReport
                              name={r.username}
                              onSend={async (reason, note) => {
                                const res = await reportRow(r.ref, reason, note);
                                setMsg(res.ok ? "Thank you. We'll review the report." : (res.data.error ?? "Couldn't send the report."));
                                setReporting(null);
                              }}
                            />
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          )}
          {msg ? (
            <p className="note-line" role="status">
              {msg}
            </p>
          ) : null}
          <p className="gboard__me" aria-live="polite">
            <b>Your position:</b>{" "}
            {!me ? null : me.guest ? (
              <>guests aren't listed. Create an account in Settings to appear (your games and rating come with you).</>
            ) : !me.shown ? (
              <>hidden. Turn on "Show me on the global board" to appear.</>
            ) : !me.eligible ? (
              board === "week" && me.value === 0 ? (
                <>not on this week's board yet: it lists players with at least one counted win this week.</>
              ) : (
                <>
                  not on the board yet: it needs counted games against {plural(data.rules.minOpponents, "different player")}
                  {board === "all" && data.rules.minGames ? ` and ${plural(data.rules.minGames, "counted game")} in all` : ""}. You have {plural(me.games, "game")} against{" "}
                  {plural(me.opponents, "player")}.
                </>
              )
            ) : (
              <>
                #{me.rank} · {unit.toLowerCase()} {me.value}
                {inTop ? "" : " (outside the top 50)"} · {plural(me.games, "game")} · {plural(me.opponents, "different opponent")}
              </>
            )}
          </p>
        </>
      )}
      <p className="dim small">
        Only online games between two signed-in players count, checked by our game server: at least {data?.rules.minPlies ? data.rules.minPlies / 2 : 10} moves each, at most 3 games against the same player a week, never against your own
        account. Rated Daily games count too; casual ones don't. {board === "all" ? "All time uses a Glicko-2 rating (everyone starts at 1500); a player appears once the rating has settled (“?” until then, about 10 rated games)." : "This week runs Monday to Sunday (UTC)."} Nothing reported by the app is used.
      </p>
    </div>
  );
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function RowReport({ name, onSend }: { name: string; onSend: (reason: string, note: string) => void }) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  return (
    <form
      className="account__form"
      onSubmit={(e) => {
        e.preventDefault();
        onSend(reason, note);
      }}
    >
      <span className="field-label">Why are you reporting {name}?</span>
      <div className="report-reasons" role="radiogroup" aria-label="Reason">
        {REASONS.map((r) => (
          <button key={r.id} type="button" role="radio" aria-checked={reason === r.id} className={`chip-opt${reason === r.id ? " chip-opt--on" : ""}`} onClick={() => setReason(r.id)}>
            {r.label}
          </button>
        ))}
      </div>
      <input className="field" aria-label="Anything to add? (optional)" placeholder="Anything to add? (optional)" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
      <button type="submit" className="btn btn--sm btn--primary" disabled={!reason}>
        <span>Send the report</span>
      </button>
    </form>
  );
}
