import { useMemo, useState } from "react";
import { Chess, type Square } from "chess.js";
import { Board } from "./Board";
import { Logo, ROMAN, ShortChip } from "./Ui";
import { LESSONS, lessonState, markLesson, markPuzzle, puzzlesSolved, type LessonId } from "../lib/progress";
import { PUZZLES } from "../lib/puzzles";
import { FILES, fromFen, KIND_NAME, square, type Kind } from "../lib/position";

export function Learn({ onSettings, initial = null }: { onSettings?: () => void; initial?: LessonId | null }) {
  const [open, setOpenState] = useState<LessonId | null>(() => {
    if (initial) markLesson(initial);
    return initial;
  });
  const setOpen = (id: LessonId | null) => {
    if (id) markLesson(id);
    setOpenState(id);
    window.scrollTo(0, 0);
  };
  const lesson = LESSONS.find((l) => l.id === open);
  if (!lesson) {
    const states = LESSONS.map((l) => lessonState(l.id, PUZZLES.length));
    const doneCount = states.filter((x) => x.state === "done").length;
    const current = states.findIndex((x) => x.state !== "done");
    return (
      <section className="view learn">
        <header className="screen-head">
          <Logo />
          <h1 className="screen-title">Learn</h1>
        </header>
        <p className="learn-sub">
          <b>
            {doneCount} of {LESSONS.length} done
          </b>
          {current >= 0 ? ` · lesson ${ROMAN[current]} ${states[current].state === "progress" ? "in progress" : "up next"}` : " · all lessons done"}
        </p>
        <div className="progress" aria-hidden="true">
          {states.map((x, i) => (
            <i key={i} className={x.state === "done" ? "done" : i === current ? "on" : ""} />
          ))}
        </div>
        <div className="badge-list">
          {LESSONS.map((l, i) => {
            const st = states[i];
            const acc = ACCENTS[i % ACCENTS.length];
            const status =
              st.state === "done"
                ? l.id === "tactics"
                  ? `Done · ${PUZZLES.length} of ${PUZZLES.length} puzzles`
                  : "Done"
                : st.state === "progress"
                  ? `Continue · puzzle ${Math.min(PUZZLES.length, st.solved + 1)} of ${PUZZLES.length}`
                  : l.id === "tactics"
                    ? `Start · ${PUZZLES.length} puzzles`
                    : "Start";
            return (
              <button
                key={l.id}
                type="button"
                className={`badge-row badge-row--${st.state}`}
                style={{ ["--en" as string]: acc.en, ["--dot" as string]: acc.dot }}
                onClick={() => setOpen(l.id)}
              >
                <span className="badge-wrap">
                  <span className="badge">
                    <span>{ROMAN[i]}</span>
                  </span>
                  {st.state === "done" ? <Seal /> : null}
                  {st.state === "progress" ? <span className="badge-progress" style={{ ["--p" as string]: `${(st.solved / PUZZLES.length) * 100}%` }} /> : null}
                </span>
                <span className="badge-text">
                  <strong>{l.title}</strong>
                  <span className="dim">{l.blurb}</span>
                  <span className="badge-status">
                    <i />
                    {status}
                  </span>
                </span>
                <span className="badge-go" aria-hidden="true">
                  ›
                </span>
              </button>
            );
          })}
        </div>
        {onSettings ? (
          <button type="button" className="btn" onClick={onSettings}>
            Settings, theme and credits
          </button>
        ) : null}
      </section>
    );
  }
  return (
    <section className="view learn">
      <button type="button" className="btn btn--back" onClick={() => setOpen(null)}>
        ← All lessons
      </button>
      <h1 className="display-h">{lesson.title}</h1>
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
  return (
    <div className="shortlink-row">
      <ShortChip code={code} />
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
        <li>Above 0 = White side better, below 0 = Black side better.</li>
        <li>Since Stockfish 15.1 (2022), +1.0 means about a 50 % chance to win, Stockfish against Stockfish.</li>
        <li>0.0 usually means a draw.</li>
      </ul>
      <p>Example: the Queen vs Two Rooks start (CHS-008) was +2.72 at depth 22. The queen side won.</p>
      <p className="source">Source: Stockfish FAQ and UCI docs (official-stockfish.github.io).</p>
    </div>
  );
}

function TacticsLesson() {
  // Resume at the first puzzle not solved yet.
  const [i, setI] = useState(() => {
    const solved = puzzlesSolved();
    const n = PUZZLES.findIndex((p) => !solved.includes(p.id));
    return n < 0 ? 0 : n;
  });
  const [result, setResult] = useState<"right" | "wrong" | null>(null);
  const [solvedFen, setSolvedFen] = useState<string | null>(null);
  const [reveal, setReveal] = useState(false);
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
        markPuzzle(pz.id);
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
    setReveal(false);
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
      {/* The engine check names the answer, so it shows only after a correct move (or on request after a miss). */}
      {result === "right" || reveal ? <p className="hint">Checked by Stockfish 19: {pz.check}</p> : null}
      {result === "wrong" && !reveal ? (
        <button type="button" className="link" onClick={() => setReveal(true)}>
          Show the answer
        </button>
      ) : null}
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

/** One enamel accent per lesson (Fable, learn/NOTES.md): bronze, oxblood, steel, gold, wine, ink. */
const ACCENTS = [
  { en: "linear-gradient(180deg,#8A6231 0%,#6E4B22 46%,#4A3014 50%,#5F411D 100%)", dot: "#6E4B22" },
  { en: "linear-gradient(180deg,#B02A40 0%,#8F1C2E 46%,#6E1322 50%,#7A1727 100%)", dot: "#8F1C2E" },
  { en: "linear-gradient(180deg,#6B7683 0%,#56606B 46%,#3E464F 50%,#4C555F 100%)", dot: "#56606B" },
  { en: "linear-gradient(180deg,#9A7410 0%,#7A5A08 46%,#553E04 50%,#6A4E06 100%)", dot: "#7A5A08" },
  { en: "linear-gradient(180deg,#6A1B45 0%,#4A0F2A 46%,#33091C 50%,#3E0C23 100%)", dot: "#4A0F2A" },
  { en: "linear-gradient(180deg,#343C4C 0%,#1F2430 46%,#12151D 50%,#191D27 100%)", dot: "#1F2430" },
];

function Seal() {
  return (
    <span className="seal" aria-label="Done">
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <defs>
          <linearGradient id="sealg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFF9DC" />
            <stop offset=".5" stopColor="#EBC95A" />
            <stop offset="1" stopColor="#C99A1E" />
          </linearGradient>
        </defs>
        <circle cx="12" cy="12" r="11" fill="url(#sealg)" stroke="#6E5208" strokeWidth="1" />
        <path d="M6.8 12.4l3.4 3.4 7-7.4" fill="none" stroke="#1A0A0B" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
