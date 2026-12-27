import { IconBtn } from "./Icon";
import { SidePill } from "./Ui";
import { useState } from "react";
import { Chess, type Square } from "chess.js";
import { Board } from "./Board";
import { fromFen } from "../lib/position";
import { HINT_THEME, type Puzzle } from "../lib/puzzles";

export type SolveInfo = { hinted: boolean; revealed: boolean };

/**
 * One puzzle with the hint ladder: a wrong move resets the position ("Not this one"). After 2 misses
 * a Hint button appears (first the theme, then the piece); after 3 misses, "Show the answer".
 */
export function PuzzleBoard({ pz, onSolved, onReveal }: { pz: Puzzle; onSolved?: (info: SolveInfo) => void; onReveal?: () => void }) {
  const [sel, setSel] = useState<string | null>(null);
  const [misses, setMisses] = useState(0);
  const [hints, setHints] = useState(0);
  const [result, setResult] = useState<"right" | "wrong" | null>(null);
  const [solvedFen, setSolvedFen] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const game = new Chess(pz.fen);
  const done = result === "right" || revealed;
  const targets = sel ? game.moves({ square: sel as Square, verbose: true }).map((m) => m.to as string) : [];
  const from = pz.solution[0].slice(0, 2);
  const to = pz.solution[0].slice(2, 4);

  const tap = (sq: string) => {
    if (done) return;
    if (sel && targets.includes(sq)) {
      const right = pz.solution.includes(`${sel}${sq}`);
      setSel(null);
      if (right) {
        const after = new Chess(pz.fen);
        after.move({ from: sel, to: sq, promotion: "q" });
        setSolvedFen(after.fen());
        setResult("right");
        onSolved?.({ hinted: hints > 0, revealed: false });
      } else {
        setResult("wrong");
        setMisses((m) => m + 1);
      }
      return;
    }
    const p = game.get(sq as Square);
    setSel(p && p.color === game.turn() ? sq : null);
    if (result === "wrong") setResult(null);
  };

  const reveal = () => {
    setRevealed(true);
    onReveal?.();
  };

  const hintSquare = hints >= 2 && !sel && !done ? from : null;
  return (
    <div className="puzzle">
      <p className="status">
        <PuzzlePrompt text={pz.prompt} />
      </p>
      <Board
        board={fromFen(solvedFen ?? pz.fen)}
        onSquare={tap}
        selected={revealed && !solvedFen ? from : (sel ?? hintSquare)}
        targets={revealed && !solvedFen ? [to] : targets}
      />
      {result === "right" ? <p className="verdict verdict--ok">Correct! {pz.explain}</p> : null}
      {revealed && result !== "right" ? <p className="verdict">The answer: the marked move. {pz.explain}</p> : null}
      {result === "wrong" && !revealed ? <p className="verdict verdict--no">Not this one. The position is back; try again.</p> : null}
      {hints >= 1 && !done ? <p className="hint">{HINT_THEME[pz.theme]}</p> : null}
      {hints >= 2 && !done ? <p className="hint">The highlighted piece makes the move.</p> : null}
      {done ? <p className="hint">Checked by Stockfish 19: {pz.check}</p> : null}
      {!done && misses >= 2 ? (
        <div className="actions">
          {misses >= 2 && hints < 2 ? (
            <IconBtn icon="hint" onClick={() => setHints((h) => h + 1)}>
              {hints === 0 ? "Hint" : "Another hint"}
            </IconBtn>
          ) : null}
          {misses >= 3 ? (
            <button type="button" className="btn btn--ghost" onClick={reveal}>
              Show the answer
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** "White to move. Attack two things at once." → [▸ White to move] Attack two things at once. */
function PuzzlePrompt({ text }: { text: string }) {
  const m = text.match(/^(White|Black) to move\.?\s*(.*)$/);
  if (!m) return <>{text}</>;
  return (
    <>
      <SidePill a={m[1] === "White"}>{m[1]} to move</SidePill> {m[2]}
    </>
  );
}
