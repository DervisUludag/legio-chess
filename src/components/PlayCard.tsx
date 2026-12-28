// Home's Play card (Derviş, 27 Dec 2026: Home is the entry to everything). Under Today's battle: the game in
// progress (thumbnail, opponent, move, whose turn) with Continue; else the next Stockfish opponent with its D3
// dial and Play now (one tap to a game), plus Play a friend; an open online room shows Rejoin.
import { Chess } from "chess.js";
import { Board } from "./Board";
import { DifficultyMark } from "./Difficulty";
import { loadGame } from "../lib/playGame";
import { applyUci } from "../lib/sim";
import { fromFen } from "../lib/position";
import { STEPS, useLadder } from "../lib/ladder";

type Props = {
  /** An online room is open in this visit. */
  room: string | null;
  onContinue: () => void;
  onPlayNow: () => void;
  onFriend: () => void;
};

export function PlayCard({ room, onContinue, onPlayNow, onFriend }: Props) {
  const ladder = useLadder();
  if (room)
    return (
      <article className="play-card" aria-labelledby="play-card-title">
        <span className="lab">Play</span>
        <b id="play-card-title" className="play-card__title">
          Online game with your friend
        </b>
        <span className="dim">Room {room}</span>
        <button type="button" className="btn btn--primary" onClick={onContinue}>
          <span>Rejoin</span> <span aria-hidden="true">→</span>
        </button>
      </article>
    );

  const g = loadGame();
  if (g && !g.outcome) {
    const c = new Chess(g.startFen);
    for (const m of g.uci) applyUci(c, m);
    if (!c.isGameOver()) {
      const turn = c.turn();
      const S = g.gameStep !== null ? STEPS[g.gameStep] : null;
      const opp = g.mode === "friend" ? "a friend · same phone" : g.exactDepth ? `Stockfish · depth ${g.exactDepth}` : S ? (S.beginner ? S.name : `Stockfish ${S.name}`) : "Stockfish";
      const whose =
        g.mode === "friend" ? `${turn === "w" ? g.nameW : g.nameB} to move` : turn === g.side ? "your move" : `${S?.beginner ? S.name : "Stockfish"} to move`;
      const orientation = g.mode === "friend" ? "w" : g.side;
      return (
        <article className="play-card play-card--game" aria-labelledby="play-card-title">
          <div className="play-card__thumb" aria-hidden="true" inert>
            <Board board={fromFen(c.fen())} orientation={orientation} small />
          </div>
          <div className="play-card__body">
            <span className="lab">Your game</span>
            <b id="play-card-title" className="play-card__title">
              vs {opp}
            </b>
            <span className="dim">
              Move {c.moveNumber()} · {whose}
            </span>
          </div>
          <button type="button" className="btn btn--primary play-card__go" onClick={onContinue}>
            <span>Continue the game</span> <span aria-hidden="true">→</span>
          </button>
        </article>
      );
    }
  }

  const step = ladder.on ? ladder.state.step : ladder.manual;
  const S = STEPS[step];
  return (
    <article className="play-card" aria-labelledby="play-card-title">
      <div className="play-card__row">
        <div className="play-card__body">
          <span className="lab">Play Stockfish</span>
          <b id="play-card-title" className="play-card__title">
            {ladder.on ? "Next opponent" : "Opponent"}: {S.beginner ? S.name : `Stockfish ${S.name}`}
          </b>
          <span className="dim">{S.hint}</span>
        </div>
        <DifficultyMark kind="dial" step={step} />
      </div>
      <button type="button" className="btn btn--primary" onClick={onPlayNow}>
        <span>Play now</span> <span aria-hidden="true">→</span>
      </button>
      <button type="button" className="link link--small" onClick={onFriend}>
        Play a friend
      </button>
    </article>
  );
}
