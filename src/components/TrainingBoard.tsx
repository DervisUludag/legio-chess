// One rated pool puzzle (docs/PUZZLE_POOL_PLAN.md): the opponent's last move is shown, you play your moves, the app
// answers in between. Every move of yours must be the solution's ("only moves"); in a mate in one any mate counts.
// The first decisive event rates it once: a wrong move (0), the answer shown (0), or the end of the line (1, or 0.5
// with the hint). After a wrong move the puzzle can still be finished for practice.
import { useEffect, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import { Board } from "./Board";
import { IconBtn } from "./Icon";
import { SidePill } from "./Ui";
import { fromFen } from "../lib/position";
import type { PoolPuzzle } from "../lib/pool";
import type { Score } from "../lib/puzzleRating";

type Props = { pz: PoolPuzzle; packName: string; onRated?: (s: Score) => void; /** byPlayer: you played the line (not shown) */ onFinished?: (byPlayer: boolean) => void };

export function TrainingBoard({ pz, packName, onRated, onFinished }: Props) {
  const [done, setDone] = useState<string[]>([]); // moves of the line played so far
  const [sel, setSel] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);
  const [hint, setHint] = useState(false);
  const [shown, setShown] = useState(false);
  const rated = useRef<Score | null>(null);
  const [score, setScore] = useState<Score | null>(null);
  const side = new Chess(pz.fen).turn();
  const game = new Chess(pz.fen);
  for (const m of done) game.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
  const finished = done.length >= pz.line.length;
  const myTurn = !finished && game.turn() === side;
  const expected = pz.line[done.length];
  const lastMove = done.length ? done[done.length - 1] : pz.lead; // a hand-made line may have no lead ("")
  const targets = sel ? game.moves({ square: sel as Square, verbose: true }).map((m) => m.to as string) : [];

  const rate = (s: Score) => {
    if (rated.current !== null) return;
    rated.current = s;
    setScore(s);
    onRated?.(s);
  };
  // the reply in between your moves, and the line played out once the answer is shown
  useEffect(() => {
    if (finished) {
      rate(hint ? 0.5 : 1);
      onFinished?.(!shown);
      return;
    }
    if (myTurn && !shown) return;
    const t = setTimeout(() => setDone((d) => [...d, pz.line[d.length]]), shown ? 650 : 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, shown]);

  const tap = (sq: string) => {
    if (!myTurn || shown) return;
    if (sel && targets.includes(sq)) {
      const mv = game.moves({ square: sel as Square, verbose: true }).find((m) => m.to === sq)!;
      const uci = `${mv.from}${mv.to}${mv.promotion ? "q" : ""}`;
      setSel(null);
      const after = new Chess(game.fen());
      after.move(mv);
      const right = uci.slice(0, 4) === expected.slice(0, 4) || (pz.mateIn1 && after.isCheckmate());
      if (right) {
        setWrong(false);
        setDone((d) => [...d, pz.mateIn1 ? uci : expected]);
      } else {
        setWrong(true);
        rate(0);
      }
      return;
    }
    const p = game.get(sq as Square);
    setSel(p && p.color === side ? sq : null);
  };
  const show = () => {
    rate(0);
    setShown(true);
    setSel(null);
  };

  const status = finished
    ? score === 1
      ? "Solved."
      : score === 0.5
        ? "Solved with the hint."
        : "That's the line."
    : wrong
      ? "Not this one. Try another move."
      : myTurn
        ? done.length
          ? "Good. Keep going."
          : "Find the best move."
        : "…";
  return (
    <div className="puzzle training-board" data-puzzle={pz.id}>
      <p className="status">
        <SidePill a={side === "w"}>{side === "w" ? "White" : "Black"} to move</SidePill> {status}
      </p>
      <Board
        board={fromFen(game.fen())}
        orientation={side}
        onSquare={tap}
        selected={sel ?? (hint && myTurn && !shown ? expected.slice(0, 2) : null)}
        targets={targets}
        lastMove={lastMove ? [lastMove.slice(0, 2), lastMove.slice(2, 4)] : null}
      />
      {hint && !finished ? <p className="hint">Theme: {packName}. The highlighted piece moves next.</p> : null}
      {finished ? <p className="hint">Theme: {packName}{pz.rating ? ` · puzzle rated ${pz.rating}` : ""}</p> : null}
      {!finished && !shown ? (
        <div className="actions">
          <IconBtn icon="hint" onClick={() => setHint(true)} disabled={hint}>
            Hint
          </IconBtn>
          <button type="button" className="btn btn--ghost" onClick={show}>
            Show the answer
          </button>
        </div>
      ) : null}
    </div>
  );
}
