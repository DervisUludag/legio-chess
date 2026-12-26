import { FILES, square, type Board as BoardMap } from "../lib/position";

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
};

export function Board({ board, orientation = "w", onSquare, selected, targets = [], lastMove, check, small }: Props) {
  const ranks = orientation === "w" ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const files = orientation === "w" ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  return (
    <div className={`board${small ? " board--small" : ""}${onSquare ? " board--interactive" : ""}`} role="grid" aria-label="Chess board">
      {ranks.map((rank, ri) =>
        files.map((file, fi) => {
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
            <button key={sq} type="button" className={cls} onClick={onSquare ? () => onSquare(sq) : undefined} aria-label={`${sq}${piece ? ` ${piece}` : ""}`} tabIndex={onSquare ? 0 : -1}>
              {piece ? <img className="piece" src={`/pieces/${piece}.svg`} alt={piece} draggable={false} /> : null}
              {targets.includes(sq) ? <span className={piece ? "target target--capture" : "target"} /> : null}
              {fi === 0 && !small ? <span className="coord coord--rank">{rank + 1}</span> : null}
              {ri === 7 && !small ? <span className="coord coord--file">{FILES[file]}</span> : null}
            </button>
          );
        }),
      )}
    </div>
  );
}
