import { useEffect, useRef, useState } from "react";
import { ScreenHead } from "./ScreenHead";
import { Chess, type Square } from "chess.js";
import { Board } from "./Board";
import { IconBtn } from "./Icon";
import { SideFlag } from "./Ui";
import { BoardStage, type PlateInfo } from "./Plates";
import { plateCaps } from "../lib/captures";
import { myAvatar } from "../lib/avatars";
import { MoveList } from "./Play";

import { fromFen } from "../lib/position";
import { CLOCK_IDS, clockLabel, clockLeft, clockText, joinRoom, saveClock, type ClockId, type RoomState } from "../lib/online";
import { Seg } from "./Ui";
import { EnPassantNote } from "./EnPassantNote";
import { PromotionPicker } from "./PromotionPicker";
import { clearSent, useSocial } from "../lib/social";
import { openView } from "../lib/nav";
import { roomLink } from "../state";

const COLOR = { w: "White", b: "Black" } as const;
const REASON: Record<string, string> = {
  checkmate: "Checkmate",
  resignation: "Resigned",
  agreement: "Draw agreed",
  stalemate: "Draw: stalemate",
  repetition: "Draw: repetition",
  "insufficient material": "Draw: insufficient material",
  "50-move rule": "Draw: 50-move rule",
  "move limit": "Draw: move limit",
  timeout: "Time ran out",
  "timeout vs insufficient material": "Draw: time ran out, but the other side can't mate",
};

/**
 * A game between two phones (?room=<code>). The server checks every move; this screen only shows
 * the position it reports, so both phones always agree.
 */
export function Online({ code, onNewGame, onRoom }: { code: string; onNewGame: () => void; onRoom?: (code: string) => void }) {
  const [room, setRoom] = useState<RoomState | null>(null);
  const [status, setStatus] = useState<"connecting" | "open" | "reconnecting" | "gone">("connecting");
  const [note, setNote] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [copied, setCopied] = useState(false);
  const api = useRef<ReturnType<typeof joinRoom> | null>(null);

  const [now, setNow] = useState(() => Date.now());
  const [promoAsk, setPromoAsk] = useState<{ from: string; to: string } | null>(null);
  const { sent } = useSocial();
  const invitedWaiting = Boolean(sent && sent.room === code && !sent.declined);
  useEffect(() => {
    const r = joinRoom(code, { state: setRoom, status: setStatus, note: setNote, rematch: (c) => onRoom?.(c) });
    api.current = r;
    return () => r.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);
  // the clock ticks while one side's time runs (10 times a second under 10 s, else twice)
  const running = room?.clock?.running && !room.result ? room.clock.running : null;
  const lowNow = running && room?.clock ? clockLeft(room.clock, running, now) < 10_000 : false;
  useEffect(() => {
    if (!invitedWaiting) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [invitedWaiting]);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setNow(Date.now()), lowNow ? 100 : 500);
    return () => clearInterval(t);
  }, [running, lowNow]);

  const link = roomLink(code);
  const copy = () =>
    navigator.clipboard?.writeText(link).then(
      () => setCopied(true),
      () => undefined,
    );
  const share = () =>
    navigator.share?.({ title: "Legio Chess: play me", text: "Your move! A game of chess on Legio Chess:", url: link }).catch(() => undefined);

  if (status === "gone")
    return (
      <section className="view play">
        <Head />
        <p className="status status--end">This game has ended or expired.</p>
        <p className="dim">Games are deleted 24 hours after the last move.</p>
        <button type="button" className="btn btn--primary" onClick={onNewGame}>
          <span>Start a new game</span> <span aria-hidden="true">→</span>
        </button>
      </section>
    );

  const game = new Chess(room?.fen);
  for (const m of room?.moves ?? []) {
    try {
      game.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
    } catch {
      break;
    }
  }
  const you = room?.you ?? null;
  const other = you === "w" ? "b" : "w";
  const turn = game.turn();
  const waiting = Boolean(room && you && !room.seats[other]);
  // a live invite from Friends: the waiting screen follows its answer (declined, or no answer after 120 s)
  const invited = sent && sent.room === code && waiting ? sent : null;
  const noAnswer = Boolean(invited && !invited.declined && now > invited.until);
  const over = Boolean(room?.result);
  const myTurn = Boolean(room && you && !over && !waiting && turn === you && status === "open");
  const targets = sel ? game.moves({ square: sel as Square, verbose: true }).map((m) => m.to as string) : [];
  const history = game.history({ verbose: true });
  const last = history.length ? ([history[history.length - 1].from, history[history.length - 1].to] as [string, string]) : null;
  const check = game.inCheck() ? (Object.entries(fromFen(game.fen())).find(([, p]) => p === `${turn}K`)?.[0] ?? null) : null;

  const tap = (sq: string) => {
    if (!myTurn) return;
    if (sel && targets.includes(sq)) {
      const promo = game.moves({ square: sel as Square, verbose: true }).some((m) => m.to === sq && m.promotion);
      if (promo) return setPromoAsk({ from: sel, to: sq });
      api.current?.move(`${sel}${sq}`);
      setSel(null);
      setNote("");
      setConfirm(false);
      return;
    }
    const p = game.get(sq as Square);
    setSel(p && p.color === turn ? sq : null);
  };

  let line: string;
  // army colour of the side the line is about: you = red ("a"), your friend = blue ("b"); a watcher sees White red
  const mine = you ?? "w";
  const markOf = (c: "w" | "b") => (c === mine ? "a" : "b");
  let mark: "a" | "b" | null = null;
  if (!room) line = status === "reconnecting" ? "Reconnecting…" : "Connecting to the game…";
  else if (over) {
    const r = room.result!;
    line = r.winner
      ? `${REASON[r.reason] ?? r.reason}. ${r.winner === you ? "You win!" : you ? `${COLOR[r.winner]} wins.` : `${COLOR[r.winner]} wins.`}`
      : `${REASON[r.reason] ?? r.reason}.`;
    if (r.winner) mark = markOf(r.winner);
  } else if (!you) line = `This game already has two players. You are watching · ${COLOR[turn]} to move.`;
  else if (waiting && invited) line = invited.declined ? "Invite declined." : noAnswer ? "No answer to your invite." : `Invite sent to ${invited.name}.`;
  else if (waiting) line = "Waiting for your friend to open the link.";
  else if (turn === you) line = `Your move (${COLOR[you]}).`;
  else line = room.online[other] ? `${COLOR[other]} is thinking…` : `${COLOR[other]} to move · your friend is offline.`;
  if (room && !over && !waiting) mark = markOf(turn);

  // plates: you = red at the bottom, your friend = blue at the top (a watcher: White red at the bottom)
  const live = Boolean(room && !over && !waiting);
  const plateOf = (c: "w" | "b"): PlateInfo => {
    const winner = room?.result?.winner === c;
    const isYou = you === c;
    const tag = winner ? "Winner" : live && turn === c ? (isYou ? "Your move" : "To move") : room && you && !isYou && !waiting && !over && !room.online[c] ? "Offline" : undefined;
    const ck = room?.clock;
    const left = ck ? clockLeft(ck, c, now) : 0;
    const clock = ck ? { text: clockText(left), running: ck.running === c && !over, low: left < 20_000, label: `${isYou ? "Your" : you ? "Your friend's" : COLOR[c]} clock: ${clockText(left)}${left < 10_000 ? " seconds" : ""}` } : undefined;
    return { a: markOf(c) === "a", name: you ? (isYou ? "You" : "Friend") : COLOR[c], avatar: you && isYou ? myAvatar() : undefined, sub: you ? COLOR[c] : undefined, active: live && turn === c, tag: ck && !winner ? undefined : tag, clock, caps: room ? plateCaps(c, history, fromFen(game.fen())) : undefined };
  };
  const bottom = you ?? "w";

  return (
    <section className="view play">
      <Head conn={status} />
      {room ? (
        <p className="dim online-meta">
          {room.title} · {you ? (
            <>
              <SideFlag a /> <b className="ink-a">you: {COLOR[you]}</b> · <SideFlag a={false} /> <b className="ink-b">friend: {COLOR[other]}</b>
            </>
          ) : (
            "you are watching"
          )}
        </p>
      ) : null}
      <div className={`board-wrap${!over ? " board-wrap--sticky" : ""}`}>
        <BoardStage top={plateOf(bottom === "w" ? "b" : "w")} bottom={plateOf(bottom)}>
          <Board board={fromFen(game.fen())} orientation={bottom} onSquare={tap} selected={sel} targets={targets} lastMove={last} check={check} />
          {promoAsk && you ? (
            <PromotionPicker
              color={you}
              onPick={(k) => {
                api.current?.move(`${promoAsk.from}${promoAsk.to}${k}`);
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
      <p className={`status${over ? " status--end" : ""}`} aria-live="polite">
        {mark ? <SideFlag a={mark === "a"} /> : null}
        {line}
      </p>
      {note ? <p className="note-line">{note}</p> : null}
      <EnPassantNote flags={history[history.length - 1]?.flags} />

      {invited ? (
        <div className={invited.declined || noAnswer ? "offer" : "invite"} role="status">
          <p className="invite-wait">
            {invited.declined ? (
              <>
                <b className="ink-b">{invited.name}</b> declined your invite.
              </>
            ) : noAnswer ? (
              <>
                No answer from <b className="ink-b">{invited.name}</b>.
              </>
            ) : (
              <>
                Waiting for <b className="ink-b">{invited.name}</b> to accept… {Math.max(0, Math.ceil((invited.until - now) / 1000))} s
              </>
            )}
          </p>
          {invited.declined || noAnswer ? (
            <div className="actions">
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  clearSent();
                  openView("friends");
                }}
              >
                <span>Back to Friends</span> <span aria-hidden="true">→</span>
              </button>
              <button type="button" className="btn" onClick={() => clearSent()}>
                Send the link instead
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
      {waiting && !invited ? (
        <div className="invite">
          <p>Send this link to your friend. The game starts when they open it.</p>
          <input className="code" readOnly value={link} aria-label="Game link" onFocus={(e) => e.currentTarget.select()} />
          {typeof navigator.share === "function" ? (
            <button type="button" className="btn btn--primary" onClick={share}>
              <span>Send the link</span> <span aria-hidden="true">→</span>
            </button>
          ) : null}
          <IconBtn icon={copied ? "done" : "copy-link"} onClick={copy} className={typeof navigator.share === "function" ? "" : "ibtn--main"}>
            {copied ? "Link copied" : "Copy link"}
          </IconBtn>
          <p className="dim">
            You play {you ? COLOR[you] : ""}. Code {code}.
          </p>
          {you && !history.length ? (
            <div className="clock-pick">
              <span className="field-label">Clock (minutes + seconds a move)</span>
              <Seg
                label="Clock"
                value={(room?.clock ? `${room.clock.base / 60000}+${room.clock.inc / 1000}` : "none") as ClockId}
                onChange={(c: ClockId) => {
                  saveClock(c);
                  api.current?.setClock(c);
                }}
                options={CLOCK_IDS.map((c) => ({ id: c, label: clockLabel(c) }))}
              />
            </div>
          ) : null}
        </div>
      ) : null}

      {room?.drawOffer && you && !over ? (
        room.drawOffer === you ? (
          <p className="dim">You offered a draw. Waiting for an answer…</p>
        ) : (
          <div className="offer" role="alertdialog" aria-label="Draw offer">
            <p>
              <SideFlag a={false} />
              <b className="ink-b">{COLOR[room.drawOffer]}</b> (your friend) offers a draw. Do you accept?
            </p>
            <div className="actions">
              <button type="button" className="btn btn--gold" onClick={() => api.current?.answerDraw(true)}>
                Accept
              </button>
              <button type="button" className="btn" onClick={() => api.current?.answerDraw(false)}>
                Decline
              </button>
            </div>
          </div>
        )
      ) : null}

      {you && room && !over && !waiting ? (
        <div className="actions">
          <IconBtn icon="offer-draw" onClick={() => api.current?.offerDraw()} disabled={Boolean(room.drawOffer) || status !== "open"}>
            Offer a draw
          </IconBtn>
          <IconBtn
            icon="resign"
            className="btn--danger"
            disabled={status !== "open"}
            onClick={() => {
              if (!confirm) return setConfirm(true);
              setConfirm(false);
              api.current?.resign();
            }}
          >
            {confirm ? "Tap again to resign" : "Resign"}
          </IconBtn>
        </div>
      ) : null}
      {over && you && room?.rematch && room.rematch !== you ? (
        <div className="rematch-box" role="alertdialog" aria-label="Rematch">
          <p>
            <SideFlag a={false} /> <b className="ink-b">Your friend</b> wants a rematch. Same settings, colours swapped.
          </p>
          <div className="actions">
            <button type="button" className="btn btn--gold" onClick={() => api.current?.answerRematch(true)}>
              Accept
            </button>
            <button type="button" className="btn" onClick={() => api.current?.answerRematch(false)}>
              Decline
            </button>
          </div>
        </div>
      ) : null}
      {over && you ? (
        <div className="actions">
          <button type="button" className="btn btn--primary" disabled={room?.rematch === you || status !== "open"} onClick={() => api.current?.offerRematch()}>
            <span>{room?.rematch === you ? "Rematch offered…" : "Rematch"}</span> <span aria-hidden="true">↻</span>
          </button>
          <button type="button" className="btn" onClick={onNewGame}>
            New game
          </button>
        </div>
      ) : over ? (
        <button type="button" className="btn btn--primary" onClick={onNewGame}>
          <span>New game</span> <span aria-hidden="true">→</span>
        </button>
      ) : null}
      {history.length ? (
        <MoveList san={game.history()} />
      ) : null}
      <p className="dim">Moves pass through our game server and are deleted 24 hours after the last move.</p>
    </section>
  );
}

function Head({ conn }: { conn?: string }) {
  return (
    <ScreenHead title="Play online" extra={conn && conn !== "open" ? <span className="dim">{conn === "reconnecting" ? "Reconnecting…" : "Connecting…"}</span> : null} />
  );
}
