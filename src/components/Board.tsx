import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { createPortal } from "react-dom";
import { FILES, square, type Board as BoardMap } from "../lib/position";
import { pieceSet, pieceUrl, usePieceSet } from "../lib/pieces";
import { useMoveBy } from "../lib/moveBy";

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
  /** false: no drag-and-drop on this board (boards whose targets are not moves). */
  drag?: boolean;
};

const COLOR_WORD = { w: "white", b: "black" } as const;
const KIND_WORD: Record<string, string> = { K: "king", Q: "queen", R: "rook", B: "bishop", N: "knight", P: "pawn" };
/**
 * What a screen reader says for a square (Codex QA L16): "e2, white pawn"; a legal destination adds what it is,
 * "e4, move", "d5, black pawn, capture", "d6, capture en passant". (data-label keeps the short "e2 wP" for tests.)
 */
function squareName(sq: string, piece: string | undefined, target: boolean, ep: boolean): string {
  const who = piece ? `, ${COLOR_WORD[piece[0] as "w" | "b"]} ${KIND_WORD[piece[1]]}` : "";
  const what = target ? (piece ? ", capture" : ep ? ", capture en passant" : ", move") : "";
  return `${sq}${who}${what}`;
}

/** Pointer moves shorter than this are a tap. */
const SLOP = 6;

type Drag = { sig: string; from: string; piece: string; x: number; y: number; size: number; over: string | null; touch: boolean };
type Press = { sig: string; sq: string; x: number; y: number; id: number; deferred: boolean; touch: boolean };

/**
 * Board in the C5 style: flat frame with the coordinates on it (1–8, a–h), named squares.
 *
 * Drag-and-drop (28 Dec 2026): on boards that show move targets, a press on a piece selects it through the same
 * onSquare handler as a tap; when the pointer then travels more than SLOP px while that piece is selected and has
 * targets, the piece follows it (lifted, 1.3×, raised above the finger on touch). Dropping on a target calls
 * onSquare(target), so every screen's own move check (engine, online, Daily, puzzles, March) is unchanged;
 * anywhere else it snaps back. A position change mid-drag cancels it. Settings › Move by: Tap · Drag · Both.
 * Keyboard (Tab + Enter) keeps the click path.
 */
export function Board({ board, orientation = "w", onSquare, selected, targets, lastMove, check, small, marks = [], tone, drag: dragOk = true }: Props) {
  usePieceSet();
  const mode = useMoveBy();
  const tgs = targets ?? [];
  const ranks = orientation === "w" ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const files = orientation === "w" ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  // the pointer path runs on move boards only (they pass targets); others keep plain clicks
  const pointer = Boolean(onSquare) && targets !== undefined && dragOk && !small;
  const canDrag = pointer && mode !== "tap";

  const gridRef = useRef<HTMLDivElement>(null);
  const press = useRef<Press | null>(null);
  const skipClick = useRef(false);
  const [dragging, setDragging] = useState<Drag | null>(null);
  const [snap, setSnap] = useState<{ home: string; piece: string; x: number; y: number; size: number; tx: number; ty: number } | null>(null);
  // the latest props for the pointer handlers
  const live = useRef({ selected, tgs, board, onSquare });
  useLayoutEffect(() => {
    live.current = { selected, tgs, board, onSquare };
  });
  const sig = Object.keys(board)
    .sort()
    .map((k) => k + board[k])
    .join();
  // the position changed under the finger (the opponent moved, a new puzzle) or the selection moved on: the drag
  // is dropped quietly (derived here, so no effect has to reset it)
  const drag = dragging && dragging.sig === sig && selected === dragging.from ? dragging : null;
  useEffect(() => {
    if (!snap) return;
    const t = setTimeout(() => setSnap(null), 170);
    return () => clearTimeout(t);
  }, [snap]);

  const squareAt = (x: number, y: number): string | null => {
    const el = gridRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (x < r.left || x >= r.right || y < r.top || y >= r.bottom) return null;
    const c = Math.floor(((x - r.left) / r.width) * 8);
    const w = Math.floor(((y - r.top) / r.height) * 8);
    return square(files[c], ranks[w]);
  };
  const centreOf = (sq: string) => {
    const el = gridRef.current!;
    const r = el.getBoundingClientRect();
    const s = r.width / 8;
    const fi = files.indexOf(FILES.indexOf(sq[0]));
    const ri = ranks.indexOf(Number(sq[1]) - 1);
    return { x: r.left + (fi + 0.5) * s, y: r.top + (ri + 0.5) * s, size: s };
  };

  const down = (e: RPointerEvent<HTMLDivElement>) => {
    if (!pointer || (e.pointerType === "mouse" && e.button !== 0)) return;
    const sq = squareAt(e.clientX, e.clientY);
    if (!sq) return;
    skipClick.current = true;
    const { selected: sel, tgs: t, onSquare: on } = live.current;
    // a press on the piece that is already selected waits: a tap there keeps the screen's toggle, a drag lifts it
    const deferred = sel === sq;
    // Drag only: a tap on a target square does not move (the piece must be carried there)
    const blocked = mode === "drag" && Boolean(sel) && t.includes(sq);
    press.current = { sig, sq, x: e.clientX, y: e.clientY, id: e.pointerId, deferred, touch: e.pointerType !== "mouse" };
    if (canDrag) e.currentTarget.setPointerCapture?.(e.pointerId);
    if (!deferred && !blocked) on?.(sq);
  };
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId || !canDrag || p.sig !== sig) return;
    if (drag) {
      setDragging({ ...drag, x: e.clientX, y: e.clientY, over: squareAt(e.clientX, e.clientY) });
      return;
    }
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < SLOP) return;
    const { selected: sel, tgs: t, board: b } = live.current;
    const piece = b[p.sq];
    if (!piece || sel !== p.sq || !t.length) return;
    const { size } = centreOf(p.sq);
    setDragging({ sig, from: p.sq, piece, x: e.clientX, y: e.clientY, size, over: squareAt(e.clientX, e.clientY), touch: p.touch });
  };
  const up = (e: RPointerEvent<HTMLDivElement>) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    press.current = null;
    // the click after this press (if any) comes before a timeout; with pointer capture it may not reach a square
    setTimeout(() => (skipClick.current = false), 0);
    if (drag) {
      const to = squareAt(e.clientX, e.clientY);
      setDragging(null);
      if (to && to !== drag.from && live.current.tgs.includes(to)) live.current.onSquare?.(to);
      else {
        const c = centreOf(drag.from);
        setSnap({ home: drag.from, piece: drag.piece, x: drag.x, y: drag.y - (drag.touch ? drag.size * 0.6 : 0), size: c.size, tx: c.x, ty: c.y });
      }
      return;
    }
    setDragging(null);
    if (p.deferred && p.sig === sig) live.current.onSquare?.(p.sq);
  };
  const cancel = () => {
    press.current = null;
    skipClick.current = false;
    if (drag) {
      const c = centreOf(drag.from);
      setSnap({ home: drag.from, piece: drag.piece, x: drag.x, y: drag.y, size: c.size, tx: c.x, ty: c.y });
    }
    setDragging(null);
  };

  // an en passant target is an empty square, but it is a capture: drawn as one (Codex QA L09)
  const epCapture = (sq: string) => Boolean(selected && board[selected]?.[1] === "P" && sq[0] !== selected[0] && !board[sq]);
  const grid = (
    <div
      ref={gridRef}
      className={`board${onSquare ? " board--interactive" : ""}${canDrag ? " board--drag" : ""}${drag ? " board--dragging" : ""}${tone ? ` board--tone-${tone}` : ""}`}
      role="grid"
      aria-label="Chess board"
      onPointerDown={pointer ? down : undefined}
      onPointerMove={pointer ? move : undefined}
      onPointerUp={pointer ? up : undefined}
      onPointerCancel={pointer ? cancel : undefined}
    >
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
            drag?.from === sq || snap?.home === sq ? "sq--drag-from" : "",
            drag && drag.over === sq && drag.over !== drag.from ? (tgs.includes(sq) ? "sq--drag-over" : "sq--drag-over sq--drag-no") : "",
          ].join(" ");
          return (
            <button
              key={sq}
              type="button"
              className={cls}
              data-sq={sq}
              onClick={
                onSquare
                  ? () => {
                      // a pointer press already went through onSquare; the click that follows it is skipped
                      if (skipClick.current) {
                        skipClick.current = false;
                        return;
                      }
                      onSquare(sq);
                    }
                  : undefined
              }
              aria-label={squareName(sq, piece, tgs.includes(sq), epCapture(sq))}
              data-label={`${sq}${piece ? ` ${piece}` : ""}`}
              aria-pressed={onSquare ? selected === sq : undefined}
              tabIndex={onSquare ? 0 : -1}
            >
              {piece ? <img className={`piece piece--${piece[0]} piece--${pieceSet()}`} src={pieceUrl(piece)} alt={piece} draggable={false} /> : null}
              {tgs.includes(sq) ? <span className={piece || epCapture(sq) ? "target target--capture" : "target"} /> : null}
              {!tgs.includes(sq) && marks.includes(sq) ? <span className="target target--mark" /> : null}
            </button>
          );
        }),
      )}
      {drag || snap
        ? createPortal(
            drag ? (
              <img
                className={`piece piece--${drag.piece[0]} piece--${pieceSet()} drag-ghost`}
                src={pieceUrl(drag.piece)}
                alt=""
                aria-hidden="true"
                style={{
                  width: drag.size,
                  height: drag.size,
                  left: drag.x,
                  top: drag.y - (drag.touch ? drag.size * 0.6 : 0),
                }}
              />
            ) : (
              <SnapBack {...snap!} />
            ),
            document.body,
          )
        : null}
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

/** The dropped piece gliding back to its square (≈150 ms), then the real piece shows again. */
function SnapBack({ piece, x, y, size, tx, ty }: { home: string; piece: string; x: number; y: number; size: number; tx: number; ty: number }) {
  const [home, setHome] = useState(false);
  useEffect(() => {
    const r = requestAnimationFrame(() => setHome(true));
    return () => cancelAnimationFrame(r);
  }, []);
  return (
    <img
      className={`piece piece--${piece[0]} piece--${pieceSet()} drag-ghost drag-ghost--snap${home ? " drag-ghost--home" : ""}`}
      src={pieceUrl(piece)}
      alt=""
      aria-hidden="true"
      style={{ width: size, height: size, left: home ? tx : x, top: home ? ty : y }}
    />
  );
}
