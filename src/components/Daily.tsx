// Daily games with friends (CC / Derviş, 28 Dec 2026; mockups design-lab/daily-mock/, approved): the invite sheet
// with the Live | Daily picker, the Daily list (Friends, and the short list on Home's Legion card), the incoming
// invite sheet, the Daily game screen (a move waits for "Send move"), our own notification sheet before the
// browser's prompt, and the calm "needs the internet" panel. The server checks everything (worker/src/daily.ts).
import { useEffect, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import { Board } from "./Board";
import { BoardStage, type PlateInfo } from "./Plates";
import { IconBtn, Icon } from "./Icon";
import { ScreenHead } from "./ScreenHead";
import { Seg, SideFlag } from "./Ui";
import { TitledName } from "./NameTitle";
import { MoveList } from "./Play";
import { EnPassantNote } from "./EnPassantNote";
import { PromotionPicker } from "./PromotionPicker";
import { fromFen } from "../lib/position";
import { pieceUrl, usePieceSet } from "../lib/pieces";
import { plateCaps } from "../lib/captures";
import { Avatar } from "./Avatar";
import { myAvatar } from "../lib/avatars";
import { useOnline } from "../lib/net";
import { useCloud } from "../lib/cloud";
import { pushAsked, pushState, turnOffPush, turnOnPush, markPushAsked, type PushState } from "../lib/push";
import {
  answerDaily,
  blockDaily,
  ratingText,
  reportDaily,
  askForPush,
  cancelDaily,
  dismissDeclined,
  dailyDraw,
  dailyDrawAnswer,
  dailyInvite,
  dailyMove,
  dailyResign,
  dismissIncoming,
  getDailyGame,
  isLate,
  leftText,
  myTurn,
  refreshDaily,
  resultText,
  sortGames,
  useDaily,
  type DailyGame,
  type DailyInvite,
  type Who,
} from "../lib/daily";
import { clearNote, invite as liveInvite, markSent, useSocial, type Friend } from "../lib/social";
import { CLOCK_IDS, clockLabel, remember, saveClock, savedClock, type ClockId } from "../lib/online";

const COLOR = { w: "White", b: "Black" } as const;

/** The player's avatar in a list row. */
export function Coin({ who }: { who: Who }) {
  return <Avatar id={who.avatar} size={36} className="drow__coin" />;
}

/** A static mini board (no buttons: it sits inside a row button). */
function Mini({ fen, you }: { fen: string; you: "w" | "b" }) {
  usePieceSet();
  const b = fromFen(fen);
  const ranks = you === "w" ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8];
  const files = you === "w" ? "abcdefgh" : "hgfedcba";
  return (
    <span className="drow__mini" aria-hidden="true">
      {ranks.map((r) =>
        [...files].map((f) => {
          const p = b[`${f}${r}`];
          // a1 is a dark square
          return (
            <span key={`${f}${r}`} className={("abcdefgh".indexOf(f) + r) % 2 === 1 ? "mini__sq mini__sq--d" : "mini__sq"}>
              {p ? <img src={pieceUrl(p)} alt="" /> : null}
            </span>
          );
        }),
      )}
    </span>
  );
}

export function DailyRow({ g, compact, onOpen }: { g: DailyGame; compact?: boolean; onOpen: (id: string) => void }) {
  const mine = myTurn(g);
  const over = g.status !== "active";
  const late = isLate(g);
  const what = over ? resultText(g) : mine ? "Your move" : "Their move";
  const time = over ? "" : leftText(g.deadline);
  return (
    <li>
      <button type="button" className={`drow${mine ? " drow--mine" : ""}${over ? " drow--over" : ""}`} onClick={() => onOpen(g.id)} aria-label={`${g.opp.username}: ${what}${time ? `, ${time}` : ""}`}>
        {compact ? <Coin who={g.opp} /> : <Mini fen={g.fen} you={g.you} />}
        <span className="drow__main">
          <span className="drow__name">
            <TitledName name={g.opp.username} t={g.opp} strong av={!compact} />
          </span>
          <span className="drow__sub">
            {over ? null : <SideFlag a={mine} />} {what}
          </span>
        </span>
        {time ? (
          <span className={`time-pill${late ? " time-pill--late" : ""}${mine ? "" : " time-pill--wait"}`}>
            <Icon id="drawer-soon" />
            {time}
          </span>
        ) : null}
      </button>
    </li>
  );
}

/** Friends › Daily games: your move first, waiting for them, invites, recently ended. */
export function DailySection({ onOpen }: { onOpen: (id: string) => void }) {
  const { data } = useDaily();
  const [msg, setMsg] = useState("");
  const [now] = useState(() => Date.now());
  const [gone, setGone] = useState<Set<string>>(() => new Set());
  // declines seen on this visit stay listed until the screen closes, though the server has dismissed them
  const [kept, setKept] = useState<Map<string, DailyInvite>>(() => new Map());
  const fresh = (data?.outgoing ?? []).filter((i) => i.declined && !kept.has(i.id));
  if (fresh.length) setKept(new Map([...kept, ...fresh.map((i) => [i.id, i] as [string, DailyInvite])]));
  useEffect(() => void refreshDaily(), []);
  // a decline shows once: seen here, it is dismissed on the server (the row stays until this screen closes)
  const declinedIds = (data?.outgoing ?? []).filter((i) => i.declined).map((i) => i.id).join(",");
  useEffect(() => {
    if (!declinedIds) return;
    for (const id of declinedIds.split(",")) void dismissDeclined(id);
  }, [declinedIds]);
  if (!data) return null;
  const games = sortGames(data.games);
  const mine = games.filter(myTurn);
  const wait = games.filter((g) => g.status === "active" && !myTurn(g));
  const ended = games.filter((g) => g.status !== "active").slice(0, 3);
  const active = mine.length + wait.length;
  if (!games.length && !data.incoming.length && !data.outgoing.length && !kept.size) return null;
  const days = (n: number) => `${n} ${n === 1 ? "day" : "days"} a move`;
  const left = (t: number) => {
    const d = Math.max(1, Math.ceil((t - now) / 86400_000));
    return `open ${d} more ${d === 1 ? "day" : "days"}`;
  };
  return (
    <section className="panel daily" aria-labelledby="daily-h" id="daily-games">
      <h2 className="display-h daily__h" id="daily-h">
        Daily games{" "}
        <span className="dim">
          · {active} of {data.limits.maxActive}
        </span>
      </h2>
      {mine.length ? (
        <>
          <p className="daily__lab">Your move · {mine.length}</p>
          <ul className="dlist">{mine.map((g) => <DailyRow key={g.id} g={g} onOpen={onOpen} />)}</ul>
        </>
      ) : null}
      {wait.length ? (
        <>
          <p className="daily__lab">Waiting for them · {wait.length}</p>
          <ul className="dlist">{wait.map((g) => <DailyRow key={g.id} g={g} onOpen={onOpen} />)}</ul>
        </>
      ) : null}
      {data.incoming.length || data.outgoing.some((i) => !i.declined) || [...kept.keys()].some((k) => !gone.has(k)) ? (
        <>
          <p className="daily__lab">Invites</p>
          <ul className="flist">
            {data.incoming.map((i) => (
              <li key={i.id} className="frow frow--inv">
                {i.from ? <Coin who={i.from} /> : null}
                <span className="frow__name">
                  <b>{i.from?.username}</b>
                  <span className="name-rank">
                    {i.rematchOf ? "Rematch" : "Invites you"} · {days(i.days)} · {left(i.expires)}
                  </span>
                </span>
                <span className="frow__acts">
                  <AcceptButton id={i.id} onOpen={onOpen} onError={setMsg} />
                  <button
                    type="button"
                    className="btn btn--sm"
                    onClick={async () => {
                      await answerDaily(i.id, false);
                      void refreshDaily();
                    }}
                  >
                    Decline
                  </button>
                </span>
              </li>
            ))}
            {[...kept.values()].filter((i) => !gone.has(i.id)).map((i) => (
              <li key={i.id} className="frow frow--inv frow--declined">
                {i.to ? <Coin who={i.to} /> : null}
                <span className="frow__name">
                  <b>Declined by {i.to?.username}</b>
                  <span className="name-rank">{i.rematchOf ? "Your Daily rematch" : "Your Daily invite"} · {days(i.days)}</span>
                </span>
                <span className="frow__acts">
                  <button
                    type="button"
                    className="btn btn--sm"
                    onClick={() => setGone((g) => new Set([...g, i.id]))}
                    aria-label={`Dismiss: ${i.to?.username} declined`}
                  >
                    Dismiss
                  </button>
                </span>
              </li>
            ))}
            {data.outgoing.filter((i) => !i.declined).map((i) => (
              <li key={i.id} className="frow frow--inv">
                {i.to ? <Coin who={i.to} /> : null}
                <span className="frow__name">
                  <b>{i.to?.username}</b>
                  <span className="name-rank">
                    {i.rematchOf ? "Rematch sent" : "You invited"} · {days(i.days)} · {left(i.expires)}
                  </span>
                </span>
                <span className="frow__acts">
                  <button
                    type="button"
                    className="btn btn--sm"
                    onClick={async () => {
                      await cancelDaily(i.id);
                      void refreshDaily();
                    }}
                    aria-label={`Cancel the invite to ${i.to?.username}`}
                  >
                    Cancel
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {msg ? (
        <p className="note-line" role="status">
          {msg}
        </p>
      ) : null}
      {ended.length ? (
        <>
          <p className="daily__lab">Ended</p>
          <ul className="dlist">{ended.map((g) => <DailyRow key={g.id} g={g} onOpen={onOpen} />)}</ul>
        </>
      ) : null}
      <p className="dim daily__foot">
        Up to {data.limits.maxActive} Daily games at once, one per friend. When the time on a move runs out, that side loses.
      </p>
    </section>
  );
}

function AcceptButton({ id, onOpen, onError }: { id: string; onOpen: (id: string) => void; onError: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="btn btn--sm btn--gold"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const r = await answerDaily(id, true);
        setBusy(false);
        if (!r.ok || !r.data.game) return onError(r.data.error ?? "Couldn't accept the invite.");
        void refreshDaily();
        if (!pushAsked()) askForPush(true);
        onOpen(r.data.game);
      }}
    >
      Accept
    </button>
  );
}

const LIMIT_EXTRA: Record<string, string> = { games: "", sent: " Invites expire after 7 days.", pair: "", theirs: "" };

/** "Play <name>": Live (both online, as before) or Daily, with the time for each move. */
export function InviteSheet({ friend, online, onClose, onRoom, onOpenDaily, onLinkGame }: { friend: Friend; online: boolean; onClose: () => void; onRoom: (code: string) => void; onOpenDaily: () => void; onLinkGame: () => void }) {
  const { data } = useDaily();
  const [mode, setMode] = useState<"live" | "daily">(online ? "live" : "daily");
  const [days, setDays] = useState(3);
  const [clock, setClockState] = useState<ClockId>(savedClock);
  const setClock = (c: ClockId) => {
    setClockState(c);
    saveClock(c);
  };
  const [err, setErr] = useState<{ text: string; limit?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus();
    void refreshDaily();
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  // the limits, known before sending (the server checks them again)
  let limit: { text: string; limit: string } | null = null;
  if (data && mode === "daily") {
    const active = data.games.filter((g) => g.status === "active");
    if (active.length >= data.limits.maxActive) limit = { text: `You have ${data.limits.maxActive} games going. Finish one to start another.`, limit: "games" };
    else if (active.some((g) => g.opp.code === friend.code) || data.outgoing.some((i) => i.to?.code === friend.code) || data.incoming.some((i) => i.from?.code === friend.code))
      limit = { text: `You and ${friend.username} already have a Daily game${active.some((g) => g.opp.code === friend.code) ? "" : " invite"}. ${active.some((g) => g.opp.code === friend.code) ? "Finish it to start another." : "Wait for the answer."}`, limit: "pair" };
    else if (data.outgoing.length >= data.limits.maxPendingSent) limit = { text: `You have ${data.limits.maxPendingSent} invites waiting for an answer. Cancel one or wait for an answer.`, limit: "sent" };
  }
  const shown = limit ?? (mode === "daily" ? err : null);
  const send = async () => {
    setBusy(true);
    setErr(null);
    if (mode === "live") {
      const r = await liveInvite(friend.code, clock);
      setBusy(false);
      if (r.ok) {
        remember(r.data.room, r.data.secret, r.data.seat);
        markSent({ id: r.data.id, name: friend.username, room: r.data.room });
        onClose();
        return onRoom(r.data.room);
      }
      return setErr({ text: r.data.offline ? `${friend.username} went offline. Try Daily instead.` : (r.data.error ?? "Couldn't send the invite.") });
    }
    const r = await dailyInvite(friend.code, days);
    setBusy(false);
    if (!r.ok) return setErr({ text: r.data.error ?? "Couldn't send the invite.", limit: r.data.limit });
    void refreshDaily();
    if (!pushAsked()) askForPush(true);
    onClose();
  };
  return (
    <div className="modal modal--sheet invite-modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal__body" role="dialog" aria-modal="true" aria-labelledby="inv-h">
        <h2 id="inv-h" className="invite-modal__title">
          Play <b className="ink-b">{friend.username}</b>
        </h2>
        <span className="field-label" id="inv-mode">
          How do you want to play?
        </span>
        <div className="mode-pick" role="radiogroup" aria-labelledby="inv-mode">
          <button
            ref={online ? first : undefined}
            type="button"
            role="radio"
            aria-checked={mode === "live"}
            aria-disabled={!online}
            className={`mode-opt${online ? "" : " mode-opt--off"}${mode === "live" ? " on" : ""}`}
            onClick={() => online && setMode("live")}
          >
            <b>Live</b>
            <span>Now, both online</span>
            <span className="mode-opt__note">{online ? "Online now" : `${friend.username} is offline`}</span>
          </button>
          <button ref={online ? undefined : first} type="button" role="radio" aria-checked={mode === "daily"} className={`mode-opt${mode === "daily" ? " on" : ""}`} onClick={() => setMode("daily")}>
            <b>Daily</b>
            <span>A move when you have time</span>
            <span className="mode-opt__note">Even if they're away</span>
          </button>
        </div>
        {mode === "live" ? (
          <>
            <span className="field-label">Clock (minutes + seconds a move)</span>
            <Seg label="Clock" value={clock} onChange={setClock} options={CLOCK_IDS.map((c) => ({ id: c, label: clockLabel(c) }))} />
          </>
        ) : null}
        {mode === "daily" ? (
          <>
            <span className="field-label">Time for each move</span>
            <Seg label="Time for each move" value={days} onChange={setDays} options={(data?.limits.days ?? [1, 3, 7]).map((d) => ({ id: d, label: `${d} ${d === 1 ? "day" : "days"}` }))} />
          </>
        ) : null}
        {shown ? (
          <div className="limit-note" role="status">
            <Icon id="drawer-soon" />
            <p>
              <b>{shown.text}</b>
              <span className="dim">{shown.limit === "games" && data ? ` Daily games: ${data.limits.maxActive} of ${data.limits.maxActive}.` : (LIMIT_EXTRA[shown.limit ?? ""] ?? "")}</span>
            </p>
          </div>
        ) : mode === "daily" ? (
          <p className="dim">Colours are drawn at random. If the time on a move runs out, that side loses. {friend.username} has 7 days to accept.</p>
        ) : err ? (
          <p className="note-line">{err.text}</p>
        ) : (
          <p className="dim">Normal chess, online. Colours are drawn at random. {clock === "none" ? "No clock." : `Each side has ${clock.split("+")[0]} minutes${clock.endsWith("+0") ? "" : `, plus ${clock.split("+")[1]} seconds a move`}; out of time loses.`}</p>
        )}
        <div className="actions">
          <button type="button" className="btn btn--primary" disabled={busy || Boolean(limit)} onClick={() => void send()}>
            <span>Send invite</span> <span aria-hidden="true">→</span>
          </button>
          <button type="button" className="btn" onClick={onClose}>
            {limit ? "Close" : "Cancel"}
          </button>
        </div>
        {limit?.limit === "games" ? (
          <button
            type="button"
            className="link link--small"
            onClick={() => {
              onClose();
              onOpenDaily();
            }}
          >
            See your Daily games ›
          </button>
        ) : null}
        {mode === "live" ? (
          <button
            type="button"
            className="link link--small"
            onClick={() => {
              onClose();
              onLinkGame();
            }}
          >
            Or send a game link instead
          </button>
        ) : null}
      </div>
    </div>
  );
}

/** "<name> invites you to a Daily game": shown anywhere while the app is open. */
export function DailyIncoming({ onOpen }: { onOpen: (id: string) => void }) {
  const { incoming } = useDaily();
  const [err, setErr] = useState("");
  const accept = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (incoming) accept.current?.focus();
  }, [incoming]);
  if (!incoming) return null;
  return (
    <div className="modal modal--sheet invite-modal">
      <div className="modal__body" role="alertdialog" aria-modal="true" aria-labelledby="din-h" aria-describedby="din-d">
        <h2 id="din-h" className="invite-modal__title">
          <SideFlag a={false} /> <b className="ink-b">{incoming.name}</b> {incoming.rematch ? "wants a rematch" : "invites you to a Daily game"}
        </h2>
        <p id="din-d" className="dim">
          {incoming.rematch ? "A Daily game, colours swapped" : "A Daily game"}: {incoming.days} {incoming.days === 1 ? "day" : "days"} for each move.{incoming.rematch ? "" : " Colours are drawn at random."} The invite is open for 7 days.
        </p>
        {err ? <p className="note-line">{err}</p> : null}
        <div className="actions">
          <button
            ref={accept}
            type="button"
            className="btn btn--primary"
            onClick={async () => {
              const r = await answerDaily(incoming.id, true);
              if (!r.ok || !r.data.game) return setErr(r.data.error ?? "This invite is no longer open.");
              dismissIncoming();
              void refreshDaily();
              if (!pushAsked()) askForPush(true);
              onOpen(r.data.game);
            }}
          >
            <span>Accept</span>
          </button>
          <button type="button" className="btn" onClick={dismissIncoming}>
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}

/** Our own sheet before the browser's prompt (once, after the first Daily game or invite). */
export function PushSheet() {
  const { askPush } = useDaily();
  const [st, setSt] = useState<PushState | null>(null);
  useEffect(() => {
    if (!askPush) return;
    let live = true;
    pushState().then((s) => {
      if (!live) return;
      // nothing to ask: already on, refused before, or this browser can't
      if (s === "on" || s === "denied" || s === "unsupported") {
        markPushAsked();
        askForPush(false);
      } else setSt(s);
    });
    return () => {
      live = false;
    };
  }, [askPush]);
  if (!askPush || !st) return null;
  const close = () => {
    markPushAsked();
    askForPush(false);
  };
  return (
    <div className="modal modal--sheet invite-modal">
      <div className="modal__body push-ask" role="dialog" aria-modal="true" aria-labelledby="push-h">
        <span className="push-ask__ico" aria-hidden="true">
          <Icon id="drawer-friends" size={32} gold />
        </span>
        <h2 id="push-h" className="invite-modal__title">
          Know when it's your move
        </h2>
        <p>We send one note when a friend moves in a Daily game, and one when your time is nearly up. Nothing else.</p>
        {st === "ios-install" ? (
          <p className="ios-hint">
            On iPhone, notifications work once Legio Chess is on your Home Screen: tap <b>Share</b>, then <b>Add to Home Screen</b>.
          </p>
        ) : null}
        <div className="actions">
          <button
            type="button"
            className="btn btn--primary"
            disabled={st === "ios-install"}
            onClick={async () => {
              await turnOnPush().catch(() => "off");
              close();
            }}
          >
            <span>Turn on notifications</span>
          </button>
          <button type="button" className="btn" onClick={close}>
            Not now
          </button>
        </div>
        <p className="dim">You can change this any time in Settings. Daily games work without notifications too: your moves wait on Home.</p>
      </div>
    </div>
  );
}

/** The calm offline state for Friends, Daily games and the boards. */
export function NeedNet({ what = "Friends", page, onBot, onPuzzles }: { what?: string; page?: boolean; onBot?: () => void; onPuzzles?: () => void }) {
  return (
    <div className={`need-net${page ? " panel need-net--page" : ""}`} role="status">
      <span className="need-net__ico" aria-hidden="true" />
      <p>
        <b>{what} need the internet.</b>
        <span className="dim"> Your friends, Daily games and the boards come back by themselves when you're online. Daily clocks keep running, so check in when you can.</span>
      </p>
      {page ? (
        <>
          <p className="dim">Meanwhile: play a bot, run a Battle, solve puzzles or march on.</p>
          <div className="actions">
            {onBot ? (
              <button type="button" className="btn btn--primary" onClick={onBot}>
                <span>Play a bot</span> <span aria-hidden="true">→</span>
              </button>
            ) : null}
            {onPuzzles ? (
              <button type="button" className="btn" onClick={onPuzzles}>
                Puzzles
              </button>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  );
}

/** The offline strip at the top of every screen. */
export function OfflineStrip() {
  const online = useOnline();
  if (online) return null;
  return (
    <p className="offline-strip" role="status">
      <span className="offline-strip__dot" aria-hidden="true" />
      <b>Offline:</b> bots, Battle, puzzles and the March still work.
    </p>
  );
}

/** One Daily game: the board, the clock on the plate, Send move, draw / resign. */
export function DailyGameView({ id, onBack }: { id: string; onBack: () => void }) {
  const online = useOnline();
  const cloud = useCloud();
  // a link or a notification opens the game before sign-in has finished: wait for it
  const ready = cloud.status === "signed-in" && Boolean(cloud.profile?.username);
  const { version } = useDaily();
  const [g, setG] = useState<DailyGame | null>(null);
  const [err, setErr] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [rematch, setRematch] = useState<{ ok: boolean; text: string } | null>(null);
  const [promoAsk, setPromoAsk] = useState<{ from: string; to: string } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (!online || !ready) return;
    let live = true;
    const load = () =>
      getDailyGame(id).then((r) => {
        if (!live) return;
        if (r.ok) {
          // a new position (their move arrived): any unsent move of yours no longer applies
          setG((old) => {
            if (old && old.moves.length !== r.data.moves.length) {
              setPending(null);
              setSel(null);
            }
            return r.data;
          });
          setErr("");
        } else setErr(r.data.error ?? "This game is not available.");
      });
    void load();
    const vis = () => document.visibilityState === "visible" && void load();
    document.addEventListener("visibilitychange", vis);
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", vis);
    };
  }, [id, version, online, ready]);

  const head = <ScreenHead title="Daily game" lead={<IconBtn icon="back" label="Back to Daily games" onClick={onBack} />} />;
  if (!online)
    return (
      <section className="view play daily-game">
        {head}
        <NeedNet what="Daily games" page />
      </section>
    );
  if (!g)
    return (
      <section className="view play daily-game">
        {head}
        <p className="dim">{err || (cloud.status === "signed-in" || cloud.status === "loading" || cloud.status === "signing-in" ? "Loading the game…" : "Sign in to open your Daily games.")}</p>
      </section>
    );

  const game = new Chess(g.startFen);
  for (const m of g.moves) game.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
  const shownGame = new Chess(g.startFen);
  for (const m of [...g.moves, ...(pending ? [pending] : [])]) shownGame.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
  const over = g.status !== "active";
  const mine = myTurn(g) && !pending;
  const late = isLate(g, now);
  const targets = sel && mine ? game.moves({ square: sel as Square, verbose: true }).map((m) => m.to as string) : [];
  const hist = shownGame.history({ verbose: true });
  const lastH = hist[hist.length - 1];
  const last = lastH ? ([lastH.from, lastH.to] as [string, string]) : null;
  const check = shownGame.inCheck() ? (Object.entries(fromFen(shownGame.fen())).find(([, p]) => p === `${shownGame.turn()}K`)?.[0] ?? null) : null;
  const other = g.you === "w" ? "b" : "w";
  const tap = (sq: string) => {
    if (!mine || busy) return;
    if (sel && targets.includes(sq)) {
      const promo = game.moves({ square: sel as Square, verbose: true }).some((m) => m.to === sq && m.promotion);
      if (promo) return setPromoAsk({ from: sel, to: sq });
      setPending(`${sel}${sq}`);
      setSel(null);
      return;
    }
    const p = game.get(sq as Square);
    setSel(p && p.color === g.you ? sq : null);
  };
  const run = async (fn: () => Promise<{ ok: boolean; data: { game?: DailyGame; error?: string } }>) => {
    setBusy(true);
    const r = await fn();
    setBusy(false);
    if (r.data.game) setG(r.data.game);
    setErr(r.ok ? "" : (r.data.error ?? "Something went wrong."));
    void refreshDaily();
    return r.ok;
  };
  const send = async () => {
    if (!pending) return;
    const okSent = await run(() => dailyMove(g.id, pending, g.moves.length));
    setPending(null);
    if (okSent && !pushAsked()) askForPush(true);
  };
  const caps = (c: "w" | "b") => plateCaps(c, hist, fromFen(shownGame.fen()));
  const clock = leftText(g.deadline, now).replace(" left", "");
  const plate = (c: "w" | "b"): PlateInfo => {
    const isYou = c === g.you;
    const toMove = !over && g.turn === c;
    const won = over && g.result?.winner === c;
    return {
      a: isYou,
      name: isYou ? "You" : g.opp.username,
      avatar: isYou ? myAvatar() : (g.opp.avatar ?? null),
      sub: COLOR[c],
      active: toMove,
      tag: won ? "Winner" : toMove ? (isYou && late ? `${clock} left` : clock) : undefined,
      caps: caps(c),
    };
  };
  let line: string;
  if (over) line = resultText(g);
  else if (pending) line = "";
  else if (mine) line = `Your move (${COLOR[g.you]}) · ${leftText(g.deadline, now)}.`;
  else line = `${g.opp.username}'s move · ${leftText(g.deadline, now)}.`;
  const pendingSan = pending ? hist[hist.length - 1]?.san : "";
  return (
    <section className="view play daily-game">
      {head}
      <p className="dim online-meta">
        vs <b className="ink-b">{g.opp.username}</b> · {g.days} {g.days === 1 ? "day" : "days"} a move · <SideFlag a /> <b className="ink-a">you: {COLOR[g.you]}</b>
        {g.random ? <> · {g.rated ? "rated" : "casual"}</> : null}
      </p>
      {g.random ? <OppCardPanel g={g} onGame={setG} /> : null}
      {late && !over ? (
        <div className="late-note" role="alert">
          <Icon id="drawer-soon" />
          <p>
            <b>{leftText(g.deadline, now).replace(" left", "").replace("h", " hours").replace("min", " minutes")} left on this move.</b> If the time runs out, you lose this game.
          </p>
        </div>
      ) : null}
      <div className={`board-wrap${!over ? " board-wrap--sticky" : ""}`}>
        <BoardStage top={plate(other)} bottom={plate(g.you)}>
          <Board board={fromFen(shownGame.fen())} orientation={g.you} onSquare={tap} selected={pending ? (lastH?.to ?? null) : sel} targets={targets} lastMove={last} check={check} />
          {promoAsk ? (
            <PromotionPicker
              color={g.you}
              onPick={(k) => {
                setPending(`${promoAsk.from}${promoAsk.to}${k}`);
                setPromoAsk(null);
                setSel(null);
              }}
              onCancel={() => {
                setPromoAsk(null);
                setSel(null);
              }}
            />
          ) : null}
        </BoardStage>
      </div>
      {pending ? (
        <>
          <p className="status" aria-live="polite">
            <SideFlag a /> Your move: <b>{pendingSan}</b>. Send it?
          </p>
          <div className="actions send-row">
            <button type="button" className="btn btn--primary" disabled={busy} onClick={() => void send()}>
              <span>Send move</span> <span aria-hidden="true">→</span>
            </button>
            <IconBtn icon="undo" label="Take back (not sent yet)" tip="Take back" onClick={() => setPending(null)} disabled={busy} />
          </div>
        </>
      ) : (
        <p className={`status${over ? " status--end" : late ? " status--late" : ""}`} aria-live="polite">
          {over ? null : <SideFlag a={mine} />}
          {line}
        </p>
      )}
      <EnPassantNote flags={lastH?.flags} />
      {!over && !mine && !pending ? <p className="dim">We'll let you know when {g.opp.username} moves. You can close the app.</p> : null}
      {err ? <p className="note-line">{err}</p> : null}
      {g.drawOffer && !over ? (
        g.drawOffer === g.you ? (
          <p className="dim">You offered a draw. Waiting for an answer…</p>
        ) : (
          <div className="offer" role="alertdialog" aria-label="Draw offer">
            <p>
              <SideFlag a={false} />
              <b className="ink-b">{g.opp.username}</b> offers a draw. Do you accept?
            </p>
            <div className="actions">
              <button type="button" className="btn btn--gold" onClick={() => void run(() => dailyDrawAnswer(g.id, true))}>
                Accept
              </button>
              <button type="button" className="btn" onClick={() => void run(() => dailyDrawAnswer(g.id, false))}>
                Decline
              </button>
            </div>
          </div>
        )
      ) : null}
      {!over ? (
        <div className="actions">
          <IconBtn icon="offer-draw" onClick={() => void run(() => dailyDraw(g.id))} disabled={Boolean(g.drawOffer) || busy}>
            Offer a draw
          </IconBtn>
          <IconBtn
            icon="resign"
            className="btn--danger"
            disabled={busy}
            onClick={() => {
              if (!confirm) return setConfirm(true);
              setConfirm(false);
              void run(() => dailyResign(g.id));
            }}
          >
            {confirm ? "Tap again to resign" : "Resign"}
          </IconBtn>
        </div>
      ) : null}
      {!over && !mine && !pending ? (
        <button type="button" className="btn btn--primary" onClick={onBack}>
          <span>Back to Daily games</span> <span aria-hidden="true">→</span>
        </button>
      ) : null}
      {over ? (
        <>
          {rematch ? (
            <p className={rematch.ok ? "verdict verdict--ok" : "note-line"} role="status">
              {rematch.text}
            </p>
          ) : null}
          <div className="actions">
            {g.random ? null : (
            <button
              type="button"
              className="btn btn--primary"
              disabled={busy || rematch?.ok === true}
              onClick={async () => {
                setBusy(true);
                const r = await dailyInvite(g.opp.code, g.days, g.id);
                setBusy(false);
                setRematch(r.ok ? { ok: true, text: `Rematch sent to ${g.opp.username}: colours swapped, ${g.days} ${g.days === 1 ? "day" : "days"} a move. They have 7 days to accept.` } : { ok: false, text: r.data.error ?? "Couldn't send the rematch." });
                void refreshDaily();
              }}
            >
              <span>{rematch?.ok ? "Rematch sent" : "Rematch"}</span> <span aria-hidden="true">↻</span>
            </button>
            )}
            <button type="button" className="btn" onClick={onBack}>
              Back to Daily games
            </button>
          </div>
        </>
      ) : null}
      {g.moves.length ? <MoveList san={game.history()} /> : null}
      <p className="dim">Daily games are checked by our server and kept until 30 days after they end. They give no XP; {g.rated === false ? "this casual game doesn't count on the boards." : "wins count on the boards."}</p>
    </section>
  );
}

/** A random opponent: their card (rating, "?" while provisional, games, joined, guest), Block and Report. */
function OppCardPanel({ g, onGame }: { g: DailyGame; onGame: (g: DailyGame) => void }) {
  const [ask, setAsk] = useState<"block" | "report" | null>(null);
  const [reason, setReason] = useState<"name" | "cheating" | "other">("name");
  const [note, setNote] = useState("");
  const c = g.card;
  const joined = c?.joined ? new Date(c.joined).toLocaleDateString("en-GB", { month: "short", year: "numeric" }) : "";
  return (
    <div className="panel oppcard" aria-label={`Your opponent: ${g.opp.username}`}>
      <span className="field-label">Your opponent</span>
      <div className="oppcard__top">
        <Avatar id={g.opp.avatar ?? null} size={56} />
        <span className="oppcard__t">
          <b className="oppcard__n">{g.opp.username}</b>
          <span className="dim">{c?.guest ? "Guest · no account yet" : g.opp.rank ? `${g.opp.rank}` : "Legio player"}</span>
          {c ? <span className="oppcard__r">Rating {ratingText(c)}{c.provisional ? " · still settling" : ""}</span> : null}
        </span>
      </div>
      {c ? (
        <div className="oppcard__stats">
          <span>
            <b>{c.games}</b> rated games
          </span>
          {joined ? (
            <span>
              joined <b>{joined}</b>
            </span>
          ) : null}
          <span>
            <b>{g.days}</b> {g.days === 1 ? "day" : "days"} a move
          </span>
        </div>
      ) : null}
      {c?.provisional ? <p className="dim">“?” means the rating is still settling: it moves faster for the first ~10 rated games.</p> : null}
      <div className="oppcard__acts">
        <button type="button" className="btn btn--sm" onClick={() => setAsk("block")}>
          Block
        </button>
        <button type="button" className="btn btn--sm" onClick={() => setAsk("report")}>
          Report
        </button>
      </div>
      {ask ? (
        <div className="modal modal--sheet" onClick={(e) => e.target === e.currentTarget && setAsk(null)}>
          <div className="modal__body" role="dialog" aria-modal="true" aria-labelledby="oc-h">
            <h2 id="oc-h">{ask === "block" ? `Block ${g.opp.username}?` : `Report ${g.opp.username}`}</h2>
            {ask === "block" ? (
              <p className="dim">You'll never be matched again. {g.status === "active" ? "This game ends now and doesn't count." : ""} They are not told.</p>
            ) : (
              <>
                <span className="field-label">Why?</span>
                <Seg label="Why?" value={reason} onChange={setReason} options={[{ id: "name", label: "Name" }, { id: "cheating", label: "Cheating" }, { id: "other", label: "Other" }]} />
                <textarea className="oppcard__note" maxLength={300} placeholder="A few words (optional)" value={note} onChange={(e) => setNote(e.target.value)} aria-label="A few words (optional)" />
                <p className="dim">Reports go to the Legio team; {g.opp.username} is not told who sent it. Reports of a name from three players hide it until it's reviewed.</p>
              </>
            )}
            <div className="actions">
              <button
                type="button"
                className="btn btn--primary"
                onClick={async () => {
                  if (ask === "block") {
                    const r = await blockDaily(g.id);
                    if (r.data.game) onGame(r.data.game);
                  } else await reportDaily(g.id, reason, note);
                  setAsk(null);
                  void refreshDaily();
                }}
              >
                <span>{ask === "block" ? "Block" : "Send report"}</span>
              </button>
              <button type="button" className="btn" onClick={() => setAsk(null)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Settings › Notifications: Daily game notes on this device. */
export function PushToggle() {
  const [st, setSt] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    pushState().then((s) => live && setSt(s));
    return () => {
      live = false;
    };
  }, []);
  if (!st || st === "unsupported") return <p className="dim">This browser can't show notifications.</p>;
  if (st === "ios-install") return <p className="dim">On iPhone, notifications work once Legio Chess is on your Home Screen: tap Share, then Add to Home Screen.</p>;
  const on = st === "on";
  return (
    <>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        disabled={busy || st === "denied"}
        className={`toggle${on ? " toggle--on" : ""}`}
        onClick={async () => {
          setBusy(true);
          setSt(await (on ? turnOffPush() : turnOnPush()).catch(() => "off" as PushState));
          setBusy(false);
        }}
      >
        <span className="toggle__text">
          <b>Daily game notifications</b>
          <span className="dim">{st === "denied" ? "Blocked in this browser's site settings." : "A note when a friend moves, and when your time is nearly up. Only for Daily games."}</span>
        </span>
        <span className="toggle__knob" aria-hidden="true" />
      </button>
    </>
  );
}

/** The app-wide calm note ("Nana_K declined your invite."), top centre, 5 s; Friends shows its own. */
export function SocialToast() {
  const { note } = useSocial();
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(clearNote, 5000);
    return () => clearTimeout(t);
  }, [note]);
  if (!note) return null;
  return (
    <p className="social-toast" role="status" aria-live="polite" onClick={clearNote}>
      {note}
    </p>
  );
}
