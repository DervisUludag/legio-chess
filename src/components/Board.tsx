import { FILES, square, type Board as BoardMap } from "../lib/position";
import { pieceSet, pieceUrl, usePieceSet } from "../lib/pieces";

type Props = {
  board: BoardMap;
  /** "w": White at the bottom. */
  orientation?: "w" | "b";
  onSquare?: (sq: string) => void;
  selected?: string | null;
  targets?: string[];
  lastMove?: [string, string] | null;
  check?: string | null;
  small?: boolean;
  /** Squares drawn with the soft "you can place here" marker (army editor). */
  marks?: string[];
  /** Army editor: "b" draws the selection ring in the blue army ink (editing Black). */
  tone?: "a" | "b";
};

/** Board in the C5 style: flat frame with the coordinates on it (1–8, a–h), named squares. */
export function Board({ board, orientation = "w", onSquare, selected, targets = [], lastMove, check, small, marks = [], tone }: Props) {
  usePieceSet();
  const ranks = orientation === "w" ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const files = orientation === "w" ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  const grid = (
    <div className={`board${onSquare ? " board--interactive" : ""}${tone ? ` board--tone-${tone}` : ""}`} role="grid" aria-label="Chess board">
      {ranks.map((rank) =>
        files.map((file) => {
          const sq = square(file, rank);
          const piece = board[sq];
          const dark = (file + rank) % 2 === 0;
          const cls = [
            "sq",
            dark ? "sq--dark" : "sq--light",
            selected === sq ? "sq--selected" : "",
            lastMove && (lastMove[0] === sq || lastMove[1] === sq) ? "sq--last" : "",
            check === sq ? "sq--check" : "",
          ].join(" ");
          return (
            <button
              key={sq}
              type="button"
              className={cls}
              onClick={onSquare ? () => onSquare(sq) : undefined}
              aria-label={`${sq}${piece ? ` ${piece}` : ""}`}
              aria-pressed={onSquare ? selected === sq : undefined}
              tabIndex={onSquare ? 0 : -1}
            >
              {piece ? <img className={`piece piece--${piece[0]} piece--${pieceSet()}`} src={pieceUrl(piece)} alt={piece} draggable={false} /> : null}
              {targets.includes(sq) ? <span className={piece ? "target target--capture" : "target"} /> : null}
              {!targets.includes(sq) && marks.includes(sq) ? <span className="target target--mark" /> : null}
            </button>
          );
        }),
      )}
    </div>
  );
  if (small) return <div className="frame frame--small">{grid}</div>;
  return (
    <div className="frame">
      <div className="frame__ranks" aria-hidden="true">
        {ranks.map((r) => (
          <i key={r}>{r + 1}</i>
        ))}
      </div>
      {grid}
      <div className="frame__files" aria-hidden="true">
        {files.map((f) => (
          <i key={f}>{FILES[f]}</i>
        ))}
      </div>
    </div>
  );
}
