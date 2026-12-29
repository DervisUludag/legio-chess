// Home's Play card (Derviş, 27 Dec 2026, option A: the Today's-battle card's layout). A title row with a mark at the
// top right (the D3 dial, or a thumbnail of the game in progress), one small line, then the red primary with two
// 52 px icon buttons: Play settings (the setup; with a game going on it asks "Start a new game?" first) and Play a
// friend (the friend setup). An open online room shows Rejoin.
import { Chess } from "chess.js";
import type { ReactNode } from "react";
import { Board } from "./Board";
import { DifficultyMark } from "./Difficulty";
import { IconBtn } from "./Icon";
import { loadGame } from "../lib/playGame";
import { applyUci } from "../lib/sim";
import { fromFen } from "../lib/position";
import { STEPS, useLadder } from "../lib/ladder";

type Props = {
  /** An online room is open in this visit. */
  room: string | null;
  onContinue: () => void;
  onPlayNow: () => void;
  /** Play's setup (vs Stockfish). */
  onSettings: () => void;
  onFriend: () => void;
};

export function PlayCard({ room, onContinue, onPlayNow, onSettings, onFriend }: Props) {
  const ladder = useLadder();
  const card = (lab: string, line: ReactNode, mark: ReactNode, go: ReactNode, onGo: () => void, game = false) => (
    <article className={`play-card${game ? " play-card--game" : ""}`} aria-labelledby="play-card-title">
      <div className="play-card__head">
        <div className="play-card__titles">
          <span className="orn-lab" id="play-card-title">
            {lab}
          </span>
          <span className="play-card__line">{line}</span>
        </div>
        {mark}
      </div>
      <div className="featured__go play-card__go">
        <button type="button" className="btn btn--primary" onClick={onGo}>
          <span>{go}</span> <span aria-hidden="true">→</span>
        </button>
        <IconBtn icon="options" label="Play settings" tip="Play settings" onClick={onSettings} />
        <IconBtn icon="drawer-friends" label="Play a friend" tip="Play a friend" onClick={onFriend} />
      </div>
    </article>
  );

  const key = (k: string) => <span className="play-card__key">{k}</span>;
  if (room)
    return card("Online game", <>{key("Room")} <b>{room}</b> · with your friend</>, null, "Rejoin", onContinue);

  const g = loadGame();
  if (g && !g.outcome) {
    const c = new Chess(g.startFen);
    for (const m of g.uci) applyUci(c, m);
    if (!c.isGameOver()) {
      const turn = c.turn();
      const S = g.gameStep !== null ? STEPS[g.gameStep] : null;
      const opp = g.mode === "friend" ? "a friend" : g.exactDepth ? `Stockfish · depth ${g.exactDepth}` : S ? (S.beginner ? S.name : `Stockfish ${S.name}`) : "Stockfish";
      const whose = g.mode === "friend" ? `${turn === "w" ? g.nameW : g.nameB} to move` : turn === g.side ? "your move" : `${S?.beginner ? S.name : "Stockfish"} to move`;
      const thumb = (
        <div className="play-card__thumb" aria-hidden="true" inert>
          <Board board={fromFen(c.fen())} orientation={g.mode === "friend" ? "w" : g.side} small />
        </div>
      );
      return card(
        "Your game",
        <>
          {key("vs")} <b>{opp}</b> · Move {c.moveNumber()} · {whose}
        </>,
        thumb,
        <>
          Continue<span className="play-card__long"> the game</span>
        </>,
        onContinue,
        true,
      );
    }
  }

  const step = ladder.on ? ladder.state.step : ladder.manual;
  const S = STEPS[step];
  return card(
    "Play Stockfish",
    <>
      {/* the card already says Stockfish: "Level X" stays whole at 360 px (Codex QA L19) */}
      {key(ladder.on ? "Next" : "Opponent")} <b>{S.name}</b> · {S.hint}
    </>,
    <DifficultyMark kind="dial" step={step} />,
    "Play now",
    onPlayNow,
  );
}
