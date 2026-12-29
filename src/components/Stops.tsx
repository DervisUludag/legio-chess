// The six exercises of Signifer's March. Each passed task earns one stitch (earnStitch).
import { useMemo, useState } from "react";
import { Chess, type Square } from "chess.js";
import { Board } from "./Board";
import { PuzzleBoard } from "./PuzzleBoard";
import { GLYPH } from "./Ui";
import { earnStitch, markPuzzle, stitchesOf, type LessonId } from "../lib/progress";
import { fromFen, KIND_NAME, type Kind } from "../lib/position";
import { MARCH_PUZZLES, PATH_PUZZLES, type Puzzle } from "../lib/puzzles";
import { BRITANNIA_ONE } from "../lib/britannia";
import { CLEARING, SQUARE } from "../lib/germania";

type StopProps = { onChange: () => void };

const useEarn = (id: LessonId, onChange: () => void) => (item: string) => {
  if (earnStitch(id, item)) onChange();
};

/** Small row of stitch marks for one task list. */
function Ticks({ items, have }: { items: { id: string; label: string }[]; have: string[] }) {
  return (
    <ul className="ticks" aria-label="Tasks">
      {items.map((t) => (
        <li key={t.id} className={have.includes(t.id) ? "on" : ""}>
          <i aria-hidden="true" />
          {t.label}
          <span className="sr-only">{have.includes(t.id) ? " (done)" : ""}</span>
        </li>
      ))}
    </ul>
  );
}

// I · The March: tap every square the piece reaches; one stitch per piece with no wrong tap.
const MARCH: Kind[] = ["N", "R", "B", "Q", "K"];
export function MarchStop({ onChange }: StopProps) {
  const earn = useEarn("moves", onChange);
  const have = stitchesOf("moves");
  const [k, setK] = useState(() => {
    const n = MARCH.findIndex((x) => !have.includes(x));
    return n < 0 ? 0 : n;
  });
  const kind = MARCH[k];
  const fen = kind === "K" ? "8/7k/8/8/3K4/8/8/8 w - - 0 1" : `8/7k/8/8/3${kind}4/8/8/K7 w - - 0 1`;
  const all = useMemo(() => new Chess(fen).moves({ square: "d4" as Square, verbose: true }).map((m) => m.to as string), [fen]);
  const [found, setFound] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string[]>([]);
  const complete = found.length === all.length;
  const clean = complete && wrong.length === 0;
  const tap = (sq: string) => {
    if (complete || sq === "d4" || found.includes(sq)) return;
    if (all.includes(sq)) {
      const f = [...found, sq];
      setFound(f);
      if (f.length === all.length && wrong.length === 0) earn(kind);
    } else if (!wrong.includes(sq)) setWrong([...wrong, sq]);
  };
  const go = (n: number) => {
    setK(n % MARCH.length);
    setFound([]);
    setWrong([]);
  };
  return (
    <div className="lesson">
      <Ticks items={MARCH.map((x) => ({ id: x, label: KIND_NAME[x] }))} have={stitchesOf("moves")} />
      <p className="status">
        Where can the <b>{KIND_NAME[kind].toLowerCase()}</b> land? Tap every square ({found.length} of {all.length}).
      </p>
      <Board
        board={fromFen(fen)}
        onSquare={tap}
        selected="d4"
        targets={found}
        drag={false}
        lastMove={wrong.length ? [wrong[wrong.length - 1], wrong[wrong.length - 1]] : null}
      />
      {wrong.length && !complete ? (
        <p className="verdict verdict--no">
          {wrong[wrong.length - 1]}: the {KIND_NAME[kind].toLowerCase()} can't reach it. Keep going.
        </p>
      ) : null}
      {complete ? (
        <p className={`verdict ${clean ? "verdict--ok" : ""}`}>
          {clean
            ? `All ${all.length} squares, no wrong tap: a stitch for the ${KIND_NAME[kind].toLowerCase()}.`
            : `All found, with ${wrong.length} wrong tap${wrong.length > 1 ? "s" : ""}. Try again for the stitch.`}
        </p>
      ) : null}
      {complete ? (
        <div className="actions">
          {!clean ? (
            <button type="button" className="btn" onClick={() => go(k)}>
              Try again
            </button>
          ) : null}
          <button type="button" className="btn btn--gold" onClick={() => go(k + 1)}>
            Next piece: {KIND_NAME[MARCH[(k + 1) % MARCH.length]]}
          </button>
        </div>
      ) : null}
    </div>
  );
}

// II · The Camp: castle short, castle long, then the blocked case.
const CAMP_TASKS = [
  { id: "short", label: "Castle short (O-O)" },
  { id: "long", label: "Castle long (O-O-O)" },
  { id: "blocked", label: "The blocked side" },
];
export function CampStop({ onChange }: StopProps) {
  const earn = useEarn("castling", onChange);
  const have = stitchesOf("castling");
  const blockedStage = have.includes("short") && have.includes("long");
  const fen = blockedStage ? "4kr2/8/8/8/8/8/8/R3K2R w KQ - 0 1" : "4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1";
  const [game, setGame] = useState(() => new Chess(fen));
  const [sel, setSel] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [shownFen, setShownFen] = useState(fen);
  if (shownFen !== fen) {
    setShownFen(fen);
    setGame(new Chess(fen));
    setSel(null);
  }
  const targets = sel ? game.moves({ square: sel as Square, verbose: true }).map((m) => m.to as string) : [];
  const tap = (sq: string) => {
    if (sel && targets.includes(sq)) {
      const g = new Chess(game.fen());
      const m = g.move({ from: sel, to: sq });
      setGame(g);
      setSel(null);
      if (m.san === "O-O") {
        earn("short");
        setMsg("O-O: the king went to g1 and the rook jumped to f1.");
      } else if (m.san === "O-O-O") {
        earn(blockedStage ? "blocked" : "long");
        setMsg(
          blockedStage
            ? "Right: O-O-O is legal. Short castling was not: the king would cross f1, and the rook on f8 attacks it."
            : "O-O-O: the king went to c1 and the rook jumped to d1.",
        );
      } else setMsg(`${m.san}: a normal move, and it loses the right to castle with that piece. Reset and try again.`);
      return;
    }
    if (blockedStage && sel === "e1" && sq === "g1") {
      setMsg("Not allowed: the king would cross f1, and Black's rook on f8 attacks it. Try the other side.");
      return;
    }
    const p = game.get(sq as Square);
    setSel(p && p.color === game.turn() ? sq : null);
  };
  const reset = () => {
    setGame(new Chess(fen));
    setSel(null);
    setMsg("");
  };
  const next = !have.includes("short")
    ? "Castle short: tap the king on e1, then g1."
    : !have.includes("long")
      ? "Now castle long: king e1 to c1. (Reset the board first.)"
      : "Black's rook watches the f-file. Castle on the side you can.";
  return (
    <div className="lesson">
      <Ticks items={CAMP_TASKS} have={have} />
      <p className="status">{next}</p>
      <Board board={fromFen(game.fen())} onSquare={tap} selected={sel} targets={targets} />
      {msg ? <p className="verdict">{msg}</p> : null}
      <button type="button" className="link" onClick={reset}>
        Reset the board
      </button>
    </div>
  );
}

// III · The Signal: three rounds, three right in a row = one stitch.
const SIGNAL = [
  {
    id: "squares",
    label: "Squares",
    fen: "8/8/8/8/8/8/8/8 w - - 0 1",
    qs: [
      ["Tap e4", "e4"],
      ["Tap b6", "b6"],
      ["Tap g2", "g2"],
    ],
  },
  {
    id: "moves",
    label: "Moves",
    fen: "8/8/8/8/8/8/8/8 w - - 0 1",
    qs: [
      ["Nf3: where does the knight land?", "f3"],
      ["exd5: where does the pawn capture?", "d5"],
      ["Qh5: where does the queen go?", "h5"],
    ],
  },
  {
    id: "castling",
    label: "Castling",
    fen: "4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1",
    qs: [
      ["O-O: where does White's king land?", "g1"],
      ["O-O-O: where does White's king land?", "c1"],
      ["O-O: where does the rook land?", "f1"],
    ],
  },
] as const;
export function SignalStop({ onChange }: StopProps) {
  const earn = useEarn("notation", onChange);
  const have = stitchesOf("notation");
  const [r, setR] = useState(() => {
    const n = SIGNAL.findIndex((x) => !have.includes(x.id));
    return n < 0 ? 0 : n;
  });
  const [q, setQ] = useState(0);
  const [last, setLast] = useState<{ sq: string; ok: boolean } | null>(null);
  const round = SIGNAL[r];
  const finished = q >= round.qs.length;
  const tap = (sq: string) => {
    if (finished) return;
    const ok = sq === round.qs[q][1];
    setLast({ sq, ok });
    if (ok) {
      if (q + 1 === round.qs.length) earn(round.id);
      setQ(q + 1);
    } else setQ(0);
  };
  const go = (n: number) => {
    setR(n % SIGNAL.length);
    setQ(0);
    setLast(null);
  };
  return (
    <div className="lesson">
      <Ticks items={SIGNAL.map((x) => ({ id: x.id, label: x.label }))} have={have} />
      <p className="status">
        {finished ? (
          "Three in a row: a stitch."
        ) : (
          <>
            {round.qs[q][0]} <span className="dim">· {q} of 3 in a row</span>
          </>
        )}
      </p>
      <Board board={fromFen(round.fen)} onSquare={tap} selected={last?.ok ? last.sq : null} lastMove={last && !last.ok ? [last.sq, last.sq] : null} />
      {last && !last.ok && !finished ? <p className="verdict verdict--no">That was {last.sq}. The count starts again.</p> : null}
      <p className="hint">Files a–h run along the bottom, ranks 1–8 up the side.</p>
      {finished ? (
        <button type="button" className="btn btn--gold" onClick={() => go(r + 1)}>
          Next round: {SIGNAL[(r + 1) % SIGNAL.length].label}
        </button>
      ) : null}
    </div>
  );
}

/** A three-way question with one sentence of feedback. */
function Choice({ q, options, answer, why, onRight }: { q: React.ReactNode; options: string[]; answer: string; why: string; onRight: () => void }) {
  const [pick, setPick] = useState<string | null>(null);
  return (
    <div className="choice">
      <div className="choice__q">{q}</div>
      <div className="choice__opts" role="group">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            className={`btn${pick === o ? (o === answer ? " btn--gold" : " btn--danger") : ""}`}
            disabled={pick === answer}
            onClick={() => {
              setPick(o);
              if (o === answer) onRight();
            }}
          >
            {o}
          </button>
        ))}
      </div>
      {pick ? <p className={`verdict ${pick === answer ? "verdict--ok" : "verdict--no"}`}>{pick === answer ? why : "Not quite. Try again."}</p> : null}
    </div>
  );
}

const army = (s: string) => (
  <span className="army">
    {s.split("").map((k, i) => (
      <span key={i} aria-hidden="true">
        {GLYPH[k as Kind]}
      </span>
    ))}
  </span>
);

// IV · The Pay: which army has more points?
export function PayStop({ onChange }: StopProps) {
  const earn = useEarn("values", onChange);
  const have = stitchesOf("values");
  const qs = [
    {
      id: "q-vs-3",
      label: "Queen vs 3 minors",
      q: (
        <>
          Classic points. White: {army("Q")} a queen. Black: {army("BBN")} two bishops and a knight.
        </>
      ),
      answer: "Equal",
      why: "Equal: 9 against 3 + 3 + 3 = 9.",
    },
    {
      id: "2r-vs-q",
      label: "2 rooks vs queen",
      q: (
        <>
          Classic points. White: {army("RR")} two rooks. Black: {army("Q")} a queen.
        </>
      ),
      answer: "White",
      why: "White: 5 + 5 = 10 against 9.",
    },
    {
      id: "kaufman",
      label: "Kaufman",
      q: (
        <>
          Kaufman points (1999): knight and bishop 3¼, queen 9¾, the bishop pair +½. White: {army("Q")}. Black: {army("BBN")}.
        </>
      ),
      answer: "Black",
      why: "Black: 3¼ × 3 + ½ = 10¼ against 9¾. Values are averages; the position decides the game.",
    },
  ];
  return (
    <div className="lesson">
      <Ticks items={qs} have={have} />
      {qs.map((x) => (
        <Choice key={x.id} q={x.q} options={["White", "Black", "Equal"]} answer={x.answer} why={x.why} onRight={() => earn(x.id)} />
      ))}
    </div>
  );
}

// V · The Augur: read an evaluation.
export function AugurStop({ onChange }: StopProps) {
  const earn = useEarn("engine", onChange);
  const have = stitchesOf("engine");
  const qs = [
    {
      id: "plus",
      label: "+2.7",
      q: (
        <>
          Stockfish says <b className="lab">+2.7</b>. Who is ahead?
        </>
      ),
      answer: "White",
      why: "White: above 0 means White is better, here by almost three pawns.",
    },
    {
      id: "small",
      label: "−0.3",
      q: (
        <>
          Stockfish says <b className="lab">−0.3</b>. Who is ahead?
        </>
      ),
      answer: "About equal",
      why: "About equal: below 0 leans to Black, but a third of a pawn is a small edge.",
    },
    {
      id: "mate",
      label: "−M4",
      q: (
        <>
          Stockfish says <b className="lab">−M4</b>. Who is ahead?
        </>
      ),
      answer: "Black",
      why: "Black: M means mate, and the minus sign means Black mates in 4.",
    },
  ];
  return (
    <div className="lesson">
      <Ticks items={qs} have={have} />
      {qs.map((x) => (
        <Choice key={x.id} q={x.q} options={["White", "Black", "About equal"]} answer={x.answer} why={x.why} onRight={() => earn(x.id)} />
      ))}
    </div>
  );
}

// VI · The Battle: the five checked puzzles, resuming at the first unsolved.
export function BattleStop({ onChange }: StopProps) {
  const earn = useEarn("tactics", onChange);
  const have = stitchesOf("tactics");
  const [i, setI] = useState(() => {
    const n = PATH_PUZZLES.findIndex((p) => !have.includes(p.id));
    return n < 0 ? 0 : n;
  });
  const [solved, setSolved] = useState(false);
  const pz = PATH_PUZZLES[i];
  return (
    <div className="lesson">
      <Ticks items={PATH_PUZZLES.map((p, n) => ({ id: p.id, label: `${n + 1}. ${p.theme}` }))} have={have} />
      <PuzzleBoard
        key={pz.id}
        pz={pz}
        onSolved={() => {
          markPuzzle(pz.id);
          earn(pz.id);
          setSolved(true);
        }}
      />
      {solved || have.includes(pz.id) ? (
        <button
          type="button"
          className="btn btn--gold"
          onClick={() => {
            setI((i + 1) % PATH_PUZZLES.length);
            setSolved(false);
          }}
        >
          Next puzzle
        </button>
      ) : null}
    </div>
  );
}

// VII–IX (The Forum, The Gate, The Oath): three positions each, one stitch per solve (the answer shown earns none).
function PuzzleSet({ id, puzzles, onChange, intro }: { id: LessonId; puzzles: Puzzle[]; onChange: () => void; intro?: React.ReactNode }) {
  const earn = useEarn(id, onChange);
  const have = stitchesOf(id);
  const [i, setI] = useState(() => {
    const n = puzzles.findIndex((p) => !have.includes(p.id));
    return n < 0 ? 0 : n;
  });
  const [solved, setSolved] = useState(false);
  const pz = puzzles[i];
  return (
    <div className="lesson">
      {intro}
      <Ticks items={puzzles.map((p, n) => ({ id: p.id, label: `${n + 1}. ${p.theme}` }))} have={have} />
      <PuzzleBoard
        key={pz.id}
        pz={pz}
        onSolved={() => {
          earn(pz.id);
          setSolved(true);
        }}
      />
      {solved || have.includes(pz.id) ? (
        <button
          type="button"
          className="btn btn--gold"
          onClick={() => {
            setI((i + 1) % puzzles.length);
            setSolved(false);
          }}
        >
          Next position
        </button>
      ) : null}
    </div>
  );
}

export const ForumStop = ({ onChange }: StopProps) => <PuzzleSet id="forum" puzzles={MARCH_PUZZLES.forum} onChange={onChange} />;
export const GateStop = ({ onChange }: StopProps) => (
  <PuzzleSet
    id="gate"
    puzzles={MARCH_PUZZLES.gate}
    onChange={onChange}
    intro={
      <ol className="gate-ways" aria-label="Three ways out of check">
        <li>
          <b>Move</b> the king to a safe square.
        </li>
        <li>
          <b>Block</b> the line with a piece.
        </li>
        <li>
          <b>Capture</b> the piece that gives check.
        </li>
      </ol>
    }
  />
);
export const OathStop = ({ onChange }: StopProps) => <PuzzleSet id="oath" puzzles={MARCH_PUZZLES.oath} onChange={onChange} />;
export const BridgeStop = ({ onChange }: StopProps) => (
  <PuzzleSet
    id="rhine-bridge"
    puzzles={MARCH_PUZZLES.bridge}
    onChange={onChange}
    intro={
      <ol className="gate-ways" aria-label="How to count">
        <li>Count who attacks the piece and who defends it.</li>
        <li>Capture with your cheapest attacker first.</li>
        <li>Add up what you give and what you get.</li>
      </ol>
    }
  />
);

/** XXI · The Crossing: before you move, scan the forcing moves (src/lib/britannia.ts). */
export const CrossingStop = ({ onChange }: StopProps) => (
  <PuzzleSet
    id="crossing"
    puzzles={BRITANNIA_ONE}
    onChange={onChange}
    intro={
      <ol className="gate-ways" aria-label="Forcing moves, in order">
        <li>
          <b>Checks:</b> every check, even the ones that look silly.
        </li>
        <li>
          <b>Captures:</b> every capture, and what comes back.
        </li>
        <li>
          <b>Threats:</b> a quiet move that attacks something.
        </li>
      </ol>
    }
  />
);

/** XLIII · The Square and XLIV · The Clearing: king-and-pawn tasks (src/lib/germania.ts). */
export const SquareStop = ({ onChange }: StopProps) => (
  <PuzzleSet
    id="square"
    puzzles={SQUARE}
    onChange={onChange}
    intro={
      <ol className="gate-ways" aria-label="The rule of the square">
        <li>Draw a square from the pawn to its last rank (from its start square, count from the next rank: it may step two).</li>
        <li>If the king can step inside it, he catches the pawn. If not, the pawn queens.</li>
      </ol>
    }
  />
);
export const ClearingStop = ({ onChange }: StopProps) => (
  <PuzzleSet
    id="clearing"
    puzzles={CLEARING}
    onChange={onChange}
    intro={
      <ol className="gate-ways" aria-label="The opposition">
        <li>The opposition: the kings face each other with one square between, on a file or a rank.</li>
        <li>Whoever has to move then must step aside, and the other king walks through.</li>
      </ol>
    }
  />
);
