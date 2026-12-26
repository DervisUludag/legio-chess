import { useMemo, useState } from "react";
import { Chess, type Square } from "chess.js";
import { Board } from "./Board";
import { PUZZLES } from "../lib/puzzles";
import { CHANNEL, SHORTS } from "../lib/links";
import { FILES, fromFen, KIND_NAME, square, type Kind } from "../lib/position";

type LessonId = "moves" | "castling" | "notation" | "values" | "engine" | "tactics";

const LESSONS: { id: LessonId; title: string; blurb: string; short: string }[] = [
  { id: "moves", title: "How the pieces move", blurb: "Tap a piece and see every square it reaches.", short: "CAR-01" },
  { id: "castling", title: "Castling", blurb: "The one move with two pieces. Try both sides.", short: "EXP-03" },
  { id: "notation", title: "Chess notation", blurb: "Read moves like Nf3, exd5 and O-O.", short: "CAR-01" },
  { id: "values", title: "Piece values: classic vs Kaufman", blurb: "Why 9 vs 9 isn't always equal.", short: "CHS-016" },
  { id: "engine", title: "Stockfish: depth and eval", blurb: "What depth 12 and +2.7 really mean.", short: "EXP-02" },
  { id: "tactics", title: "Tactics: fork, pin, skewer, discovery", blurb: "Five puzzles, checked by Stockfish.", short: "CHS-015" },
];

export function Learn() {
  const [open, setOpen] = useState<LessonId | null>(null);
  const lesson = LESSONS.find((l) => l.id === open);
  if (!lesson) {
    return (
      <section className="view learn">
        <div className="titlebar">
          <h1>Learn</h1>
        </div>
        <div className="lessons">
          {LESSONS.map((l, i) => (
            <button key={l.id} type="button" className="lesson-card" onClick={() => setOpen(l.id)}>
              <span className="lesson-card__n">{String(i + 1).padStart(2, "0")}</span>
              <strong>{l.title}</strong>
              <span>{l.blurb}</span>
            </button>
          ))}
        </div>
      </section>
    );
  }
  return (
    <section className="view learn">
      <button type="button" className="link back" onClick={() => setOpen(null)}>
        ← All lessons
      </button>
      <div className="titlebar">
        <h1>{lesson.title}</h1>
      </div>
      {lesson.id === "moves" && <MovesLesson />}
      {lesson.id === "castling" && <CastlingLesson />}
      {lesson.id === "notation" && <NotationLesson />}
      {lesson.id === "values" && <ValuesLesson />}
      {lesson.id === "engine" && <EngineLesson />}
      {lesson.id === "tactics" && <TacticsLesson />}
      <ShortLink code={lesson.short} />
    </section>
  );
}

function ShortLink({ code }: { code: string }) {
  const s = SHORTS[code];
  const text = `Watch the short: ${s?.title ?? code} (${code})`;
  return (
    <div className="shortlink">
      <span className="chip">From the channel</span>
      {s?.url ? (
        <a href={s.url} target="_blank" rel="noreferrer">
          {text} ↗
        </a>
      ) : (
        <span>
          {text} · on {CHANNEL.name}
        </span>
      )}
    </div>
  );
}

/** A board where you can move pieces of the side to move; returns the SAN of each move. */
function TryBoard({ fen, onMove, highlight }: { fen: string; onMove?: (san: string, game: Chess) => void; highlight?: string[] }) {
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

function MovesLesson() {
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

function CastlingLesson() {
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

function NotationLesson() {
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

function ValuesLesson() {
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
        Classic: 9 vs 3 + 3 + 3 = 9, perfectly equal. Kaufman: 9¾ vs 3¼ × 3 + ½ for the bishop pair = 10¼. The minor pieces are half a pawn ahead. In our video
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

function EngineLesson() {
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
        <li>+ means White is better, − means Black is better.</li>
        <li>Since Stockfish 15.1 (2022), +1.0 means about a 50 % chance to win, Stockfish against Stockfish.</li>
        <li>0.0 usually means a draw.</li>
      </ul>
      <p>Example: the Queen vs Two Rooks start (CHS-008) was +2.72 at depth 22. The queen side won.</p>
      <p className="source">Source: Stockfish FAQ and UCI docs (official-stockfish.github.io).</p>
    </div>
  );
}

function TacticsLesson() {
  const [i, setI] = useState(0);
  const [result, setResult] = useState<"right" | "wrong" | null>(null);
  const [solvedFen, setSolvedFen] = useState<string | null>(null);
  const [key, setKey] = useState(0);
  const pz = PUZZLES[i];
  const intro: Record<string, string> = {
    Fork: "A fork attacks two or more targets with one piece.",
    Pin: "A pin stops a piece from moving because something more valuable stands behind it.",
    Skewer: "A skewer attacks a valuable piece; when it moves, you take what was behind it.",
    "Discovered check": "Move one piece out of the way, and another piece gives check.",
  };
  const game = new Chess(pz.fen);
  const [sel, setSel] = useState<string | null>(null);
  const targets = sel ? game.moves({ square: sel as Square, verbose: true }).map((m) => m.to as string) : [];
  const tap = (sq: string) => {
    if (result === "right") return;
    if (sel && targets.includes(sq)) {
      const right = pz.solution.includes(`${sel}${sq}`);
      setResult(right ? "right" : "wrong");
      if (right) {
        const after = new Chess(pz.fen);
        after.move({ from: sel, to: sq, promotion: "q" });
        setSolvedFen(after.fen());
      }
      setSel(null);
      return;
    }
    const p = game.get(sq as Square);
    setSel(p && p.color === game.turn() ? sq : null);
  };
  const go = (n: number) => {
    setI(n);
    setResult(null);
    setSolvedFen(null);
    setSel(null);
    setKey((k) => k + 1);
  };
  return (
    <div className="lesson" key={key}>
      <div className="seg seg--wrap">
        {PUZZLES.map((p, n) => (
          <button key={p.id} type="button" className={n === i ? "seg__on" : ""} onClick={() => go(n)}>
            {n + 1}. {p.theme}
          </button>
        ))}
      </div>
      <p>
        <strong>{pz.theme}.</strong> {intro[pz.theme]}
      </p>
      <p className="status">{pz.prompt}</p>
      <Board board={fromFen(solvedFen ?? pz.fen)} onSquare={tap} selected={sel} targets={targets} />
      {result === "right" ? <p className="verdict verdict--ok">Correct! {pz.explain}</p> : null}
      {result === "wrong" ? <p className="verdict verdict--no">Not this time. Try another move.</p> : null}
      <p className="hint">Checked by Stockfish 19: {pz.check}</p>
      <div className="actions">
        {i < PUZZLES.length - 1 ? (
          <button type="button" className="btn" onClick={() => go(i + 1)}>
            Next puzzle
          </button>
        ) : null}
        <button type="button" className="btn btn--ghost" onClick={() => { setResult(null); setSolvedFen(null); }}>
          Try again
        </button>
      </div>
    </div>
  );
}
