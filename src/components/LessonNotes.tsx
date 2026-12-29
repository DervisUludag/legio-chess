// Reading for each Learn stop ("Read more" under the exercise): the rules, tables and sources.
import { useMemo, useState } from "react";
import { Chess, type Square } from "chess.js";
import { Board } from "./Board";
import { FILES, fromFen, KIND_NAME, square, type Kind } from "../lib/position";

/** A board where you can move pieces of the side to move; returns the SAN of each move. */
export function TryBoard({ fen, onMove, highlight }: { fen: string; onMove?: (san: string, game: Chess) => void; highlight?: string[] }) {
  const [game, setGame] = useState(() => new Chess(fen));
  const [sel, setSel] = useState<string | null>(null);
  const targets = sel ? game.moves({ square: sel as Square, verbose: true }).map((m) => m.to as string) : highlight ?? [];
  const tap = (sq: string) => {
    if (sel && targets.includes(sq)) {
      const g = new Chess(game.fen());
      const m = g.move({ from: sel, to: sq, promotion: "q" });
      setGame(g);
      setSel(null);
      onMove?.(m.san, g);
      return;
    }
    const p = game.get(sq as Square);
    setSel(p && p.color === game.turn() ? sq : null);
  };
  return (
    <>
      <Board board={fromFen(game.fen())} onSquare={tap} selected={sel} targets={targets} />
      <button type="button" className="link" onClick={() => { setGame(new Chess(fen)); setSel(null); }}>
        Reset the board
      </button>
    </>
  );
}

const MOVE_TEXT: Record<Kind, string> = {
  K: "One square in any direction. It may never move into check.",
  Q: "Any number of squares in a straight line or along a diagonal: rook and bishop together.",
  R: "Any number of squares along a rank or a file.",
  B: "Any number of squares along a diagonal. It stays on its colour all game.",
  N: "An L-shape: two squares one way, one square sideways. The only piece that jumps over others.",
  P: "Forward one square (two from its start). It captures diagonally forward. On the last rank it promotes.",
};

export function MovesLesson() {
  const [kind, setKind] = useState<Kind>("N");
  const fen = kind === "P" ? "8/7k/8/8/8/3p1p2/4P3/K7 w - - 0 1" : kind === "K" ? "8/7k/8/8/3K4/8/8/8 w - - 0 1" : `8/7k/8/8/3${kind}4/8/8/K7 w - - 0 1`;
  const from = kind === "P" ? "e2" : "d4";
  const targets = useMemo(() => new Chess(fen).moves({ square: from as Square, verbose: true }).map((m) => m.to as string), [fen, from]);
  return (
    <div className="lesson">
      <div className="seg seg--wrap">
        {(["K", "Q", "R", "B", "N", "P"] as Kind[]).map((k) => (
          <button key={k} type="button" className={kind === k ? "seg__on" : ""} onClick={() => setKind(k)}>
            {KIND_NAME[k]}
          </button>
        ))}
      </div>
      <p>
        <strong>{KIND_NAME[kind]}:</strong> {MOVE_TEXT[kind]}
      </p>
      <Board board={fromFen(fen)} selected={from} targets={targets} />
      <p className="hint">
        {kind === "P" ? "The pawn on e2 can step to e3 or e4, or capture on d3 and f3." : `From d4 the ${KIND_NAME[kind].toLowerCase()} reaches ${targets.length} squares on an empty board.`}
      </p>
    </div>
  );
}

export function CastlingLesson() {
  const [msg, setMsg] = useState("Tap the king on e1, then g1 (short) or c1 (long).");
  const [msg2, setMsg2] = useState("Black's bishop attacks b1. Can White still castle long? Try it.");
  return (
    <div className="lesson">
      <p>
        Castling moves the king two squares toward a rook, and that rook jumps to the square the king just crossed. It is the only move in which you move two of
        your own pieces. FIDE counts it as a single king move.
      </p>
      <ul>
        <li>
          <strong>O-O</strong> (short): Kg1 + Rf1. <strong>O-O-O</strong> (long): Kc1 + Rd1.
        </li>
        <li>Lost for good if the king has moved, or for a rook that has moved.</li>
        <li>Not allowed right now if a piece stands in between, or if the king's square, the square it crosses, or the square it lands on is attacked.</li>
      </ul>
      <TryBoard fen="4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1" onMove={(san) => setMsg(san.startsWith("O-O") ? `${san}: that's castling. Reset and try the other side.` : `${san}: a normal king or rook move. That one loses the right to castle.`)} />
      <p className="status">{msg}</p>
      <h3>Only the king's squares count</h3>
      <TryBoard fen="4k3/8/8/8/4b3/8/8/R3K3 w Q - 0 1" onMove={(san) => setMsg2(san === "O-O-O" ? "O-O-O is legal: the rook may cross b1. Only e1, d1 and c1 must be safe." : `${san}. Reset and try castling long.`)} />
      <p className="status">{msg2}</p>
      <p className="source">Source: FIDE Laws of Chess (from 1 Jan 2023), art. 3.8.2. In a FEN, "-" in the castling field means no castling rights.</p>
    </div>
  );
}

/** En passant (Derviş, 28 Dec 2026: "it looked like a wrong move"): the rule, then try it on the board. */
export function EnPassantLesson() {
  const [msg, setMsg] = useState("Black's pawn just moved d7–d5, two squares, past your pawn on e5. Tap e5, then d6.");
  return (
    <div className="lesson" id="lesson-en-passant">
      <p>
        <strong>En passant</strong> ("in passing"): when a pawn moves two squares from its start and lands right beside an enemy pawn, that enemy pawn may take it
        as if it had moved only one square. The capturing pawn goes to the square the other pawn passed over, and the pawn that moved two squares is removed.
      </p>
      <ul>
        <li>Only a pawn can capture en passant, and only a pawn that has just moved two squares can be taken this way.</li>
        <li>It must be done at once, on the very next move; one move later the chance is gone.</li>
        <li>In notation it looks like any pawn capture: exd6 (some write "e.p." after it).</li>
      </ul>
      <TryBoard
        fen="4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1"
        highlight={["d6"]}
        onMove={(san, g) => setMsg(g.get("d5" as Square) ? `${san}: a normal move. Reset and take en passant: e5 to d6.` : `${san}: en passant. The pawn on d5 is gone although you moved to d6.`)}
      />
      <p className="status">{msg}</p>
      <p className="source">Source: FIDE Laws of Chess (from 1 Jan 2023), art. 3.7.3.1.</p>
    </div>
  );
}

export function NotationLesson() {
  const targetsList = useMemo(() => ["e4", "d5", "f7", "b1", "h8", "c3", "g6", "a5"], []);
  const [goal, setGoal] = useState(0);
  const [tapped, setTapped] = useState<string | null>(null);
  const [hits, setHits] = useState(0);
  const want = targetsList[goal % targetsList.length];
  return (
    <div className="lesson">
      <p>Every square has a name: its file (a–h, left to right for White) and its rank (1–8, from White's side).</p>
      <table className="values">
        <tbody>
          <tr><td>K Q R B N</td><td>king, queen, rook, bishop, knight. Pawns have no letter.</td></tr>
          <tr><td>Nf3</td><td>a knight moves to f3</td></tr>
          <tr><td>exd5</td><td>the e-pawn captures on d5 (x = captures)</td></tr>
          <tr><td>+ / #</td><td>check / checkmate</td></tr>
          <tr><td>O-O / O-O-O</td><td>short / long castling</td></tr>
          <tr><td>e8=Q</td><td>a pawn promotes to a queen</td></tr>
        </tbody>
      </table>
      <p className="status">
        Tap <strong>{want}</strong> · score {hits}
      </p>
      <Board
        board={{}}
        onSquare={(sq) => {
          setTapped(sq);
          if (sq === want) {
            setHits((h) => h + 1);
            setGoal((g) => g + 1);
          }
        }}
        selected={tapped}
      />
      <p className="hint">{tapped ? (tapped === targetsList[(goal - 1 + targetsList.length) % targetsList.length] ? `Yes, ${tapped}.` : `That was ${tapped}.`) : "Files a–h run along the bottom, ranks 1–8 up the side."}</p>
      <p className="hint">Board coordinates: {FILES.join(" ")} · {square(0, 0)} is White's bottom-left corner.</p>
    </div>
  );
}

export function ValuesLesson() {
  return (
    <div className="lesson">
      <p>Players count material with point values. Two systems come up all the time in our comments.</p>
      <table className="values">
        <thead>
          <tr>
            <th />
            <th>Classic</th>
            <th>Kaufman 1999</th>
          </tr>
        </thead>
        <tbody>
          <tr><td>Pawn</td><td>1</td><td>1</td></tr>
          <tr><td>Knight</td><td>3</td><td>3¼</td></tr>
          <tr><td>Bishop</td><td>3</td><td>3¼</td></tr>
          <tr><td>Rook</td><td>5</td><td>5</td></tr>
          <tr><td>Queen</td><td>9</td><td>9¾</td></tr>
          <tr><td>Bishop pair</td><td>–</td><td>+½ (average)</td></tr>
        </tbody>
      </table>
      <h3>Queen vs three minor pieces (CHS-007)</h3>
      <p>
        Classic: 9 vs 3 + 3 + 3 = 9, perfectly equal. Kaufman: 9¾ vs 3¼ × 3 + ½ for the bishop pair = 10¼. The minor pieces are half a pawn ahead. In the short
        they won by checkmate on move 76, and Stockfish's start evaluation at depth 22 was −1.51 for their side.
      </p>
      <p>Values are averages. The position decides the game.</p>
      <p className="source">
        Source: Larry Kaufman, "The Evaluation of Material Imbalances", Chess Life, March 1999. Kaufman later revised his values (2012): knight 3.5, bishop 3.5, rook
        5.25, two bishops 7.5, queen 10.
      </p>
    </div>
  );
}

export function EngineLesson() {
  return (
    <div className="lesson">
      <h3>Depth</h3>
      <p>Depth is how far Stockfish searches, in plies. One ply is one side's move, so depth 12 is six moves each.</p>
      <table className="values">
        <thead>
          <tr><th>Depth</th><th>Positions searched*</th></tr>
        </thead>
        <tbody>
          <tr><td>12</td><td>19,250</td></tr>
          <tr><td>20</td><td>561,898 (about 29× more)</td></tr>
          <tr><td>22</td><td>1,467,963</td></tr>
        </tbody>
      </table>
      <p className="hint">* Stockfish 19, normal start position, 1 thread, Hash 64 (our measurement, 25 Dec 2026). Some lines go deeper than the nominal depth; depth is a guide, not a wall.</p>
      <h3>Evaluation</h3>
      <ul>
        <li>Above 0 = White side better, below 0 = Black side better.</li>
        <li>Since Stockfish 15.1 (2022), +1.0 means about a 50 % chance to win, Stockfish against Stockfish.</li>
        <li>0.0 usually means a draw.</li>
      </ul>
      <p>Example: the Queen vs Two Rooks start (CHS-008) was +2.72 at depth 22. The queen side won.</p>
      <p className="source">Source: Stockfish FAQ and UCI docs (official-stockfish.github.io).</p>
    </div>
  );
}

