// Learn › Lessons (Derviş, option A, 28 Dec 2026): everything Learn had before the March took it over, back as
// its own section. The lessons (the reading and the try-it boards of LessonNotes.tsx, the tactics practice),
// each with its short, then the Chess Explained shorts as cards (links.ts; no URL yet: "coming soon").
import { useState, type ReactNode } from "react";
import { Chess, type Square } from "chess.js";
import { Board } from "./Board";
import { IconBtn } from "./Icon";
import { ScreenHead } from "./ScreenHead";
import { ROMAN, ShortChip } from "./Ui";
import { CastlingLesson, EngineLesson, EnPassantLesson, MovesLesson, NotationLesson, ValuesLesson } from "./LessonNotes";
import { SHORTS } from "../lib/links";
import { fromFen } from "../lib/position";
import { markPuzzle, marchState, puzzlesSolved, LESSON_LIST, type LessonId } from "../lib/progress";
import { PATH_PUZZLES } from "../lib/puzzles";

/** The lessons (titles and blurbs as Learn had them before the March, 26 Dec 2026). */
const NOTES = [
  { id: "moves", title: "How the pieces move", blurb: "Tap a piece and see every square it reaches.", short: "CAR-01" },
  { id: "castling", title: "Castling", blurb: "The one move with two pieces. Try both sides.", short: "EXP-03" },
  { id: "enpassant", title: "En passant", blurb: "The pawn capture that looks wrong, but isn't.", short: "" },
  { id: "notation", title: "Chess notation", blurb: "Read moves like Nf3, exd5 and O-O.", short: "CAR-01" },
  { id: "values", title: "Piece values: classic vs Kaufman", blurb: "Why a queen is worth 9, and why 9 vs 9 isn't always equal.", short: "CHS-016" },
  { id: "engine", title: "Stockfish: depth and eval", blurb: "What depth 12 and +2.7 really mean.", short: "EXP-02" },
  { id: "tactics", title: "Tactics: fork, pin, skewer, discovery", blurb: "Five puzzles, checked by Stockfish.", short: "CHS-015" },
] as const;
type NoteId = (typeof NOTES)[number]["id"];

/** The Chess Explained shorts, each with the lesson that goes deeper. */
const EXPLAINED: { code: string; blurb: string; lesson: NoteId }[] = [
  { code: "CHS-016", blurb: "Two ways to count an army, and when they disagree.", lesson: "values" },
  { code: "EXP-02", blurb: "What the engine's depth means, and why deeper is slower.", lesson: "engine" },
  { code: "EXP-03", blurb: "The rules of castling in under a minute.", lesson: "castling" },
];

/** One enamel accent per lesson (Fable, learn/NOTES.md): bronze, oxblood, steel, gold, wine, ink. */
const ACCENTS = [
  { en: "linear-gradient(180deg,#8A6231 0%,#6E4B22 46%,#4A3014 50%,#5F411D 100%)", dot: "#6E4B22" },
  { en: "linear-gradient(180deg,#B02A40 0%,#8F1C2E 46%,#6E1322 50%,#7A1727 100%)", dot: "#8F1C2E" },
  { en: "linear-gradient(180deg,#6B7683 0%,#56606B 46%,#3E464F 50%,#4C555F 100%)", dot: "#56606B" },
  { en: "linear-gradient(180deg,#9A7410 0%,#7A5A08 46%,#553E04 50%,#6A4E06 100%)", dot: "#7A5A08" },
  { en: "linear-gradient(180deg,#6A1B45 0%,#4A0F2A 46%,#33091C 50%,#3E0C23 100%)", dot: "#4A0F2A" },
  { en: "linear-gradient(180deg,#343C4C 0%,#1F2430 46%,#12151D 50%,#191D27 100%)", dot: "#1F2430" },
];

export function Lessons({ head }: { head: ReactNode }) {
  // a link from a game ("En passant: … Learn more") opens its lesson directly
  const [open, setOpenState] = useState<NoteId | null>(() => {
    const want = sessionStorage.getItem("legio.lessonNote");
    sessionStorage.removeItem("legio.lessonNote");
    return NOTES.some((n) => n.id === want) ? (want as NoteId) : null;
  });
  const setOpen = (id: NoteId | null) => {
    setOpenState(id);
    window.scrollTo(0, 0);
  };
  const note = NOTES.find((n) => n.id === open);
  if (note) {
    return (
      <section className="view learn learn--lessons">
        <ScreenHead
          lead={<IconBtn icon="back" label="All lessons" tip="All lessons" onClick={() => setOpen(null)} className="ibtn--plain iconbtn--back" />}
          title={note.title}
        />
        {note.id === "moves" && <MovesLesson />}
        {note.id === "castling" && <CastlingLesson />}
        {note.id === "enpassant" && <EnPassantLesson />}
        {note.id === "notation" && <NotationLesson />}
        {note.id === "values" && <ValuesLesson />}
        {note.id === "engine" && <EngineLesson />}
        {note.id === "tactics" && <TacticsLesson />}
        {note.short ? <ShortLine code={note.short} /> : null}
      </section>
    );
  }
  const states = marchState();
  // a lesson with a March stop shows it (en passant has none)
  const marchOf = (id: string) => {
    const k = LESSON_LIST.findIndex((l) => l.id === (id as LessonId));
    return k < 0 ? null : { stop: LESSON_LIST[k].stop, k, done: states[k].state === "done" };
  };
  return (
    <section className="view learn learn--lessons">
      {head}
      <div className="badge-list" role="list" aria-label="Lessons">
        {NOTES.map((l, i) => {
          const acc = ACCENTS[i % ACCENTS.length];
          const m = marchOf(l.id);
          return (
            <div role="listitem" key={l.id}>
              <button type="button" className={`badge-row${m?.done ? " badge-row--done" : ""}`} style={{ ["--en" as string]: acc.en, ["--dot" as string]: acc.dot }} onClick={() => setOpen(l.id)}>
                <span className="badge-wrap">
                  <span className="badge">
                    <span>{ROMAN[i]}</span>
                  </span>
                </span>
                <span className="badge-text">
                  <strong>{l.title}</strong>
                  <span className="dim">{l.blurb}</span>
                  {m ? (
                    <span className="badge-status">
                      <i />
                      March {ROMAN[m.k]} · {m.stop}
                      {m.done ? " · done" : ""}
                    </span>
                  ) : null}
                </span>
                <span className="badge-go" aria-hidden="true">
                  ›
                </span>
              </button>
            </div>
          );
        })}
      </div>
      <h2 className="lab explained-h" id="explained-h">
        Chess Explained · the shorts
      </h2>
      <ul className="explained" aria-labelledby="explained-h">
        {EXPLAINED.map((e) => {
          const s = SHORTS[e.code];
          const lesson = NOTES.find((n) => n.id === e.lesson)!;
          return (
            <li key={e.code} className="explained__card">
              <span className="explained__code">{e.code}</span>
              <strong>{s?.title ?? e.code}</strong>
              <span className="dim">{e.blurb}</span>
              <span className="explained__acts">
                {s?.url ? (
                  <a className="short-chip" href={s.url} target="_blank" rel="noreferrer">
                    <span>Watch the short</span> <span aria-hidden="true">↗</span>
                  </a>
                ) : (
                  <span className="explained__soon">Short coming soon</span>
                )}
                <button type="button" className="link" onClick={() => setOpen(lesson.id)}>
                  Read the lesson
                </button>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The short under a lesson: the chip when it is public, else its name and "coming soon". */
function ShortLine({ code }: { code: string }) {
  const s = SHORTS[code];
  if (s?.url)
    return (
      <div className="shortlink-row">
        <ShortChip code={code} />
      </div>
    );
  return (
    <p className="hint explained__soon-line">
      The short: {s?.title ?? code} ({code}), coming soon.
    </p>
  );
}

const INTRO: Record<string, string> = {
  Fork: "A fork attacks two or more targets with one piece.",
  Pin: "A pin stops a piece from moving because something more valuable stands behind it.",
  Skewer: "A skewer attacks a valuable piece; when it moves, you take what was behind it.",
  "Discovered check": "Move one piece out of the way, and another piece gives check.",
};

/** The tactics lesson as it was (26 Dec 2026): five Stockfish-checked puzzles, resume at the first unsolved one. */
function TacticsLesson() {
  const [i, setI] = useState(() => {
    const solved = puzzlesSolved();
    const n = PATH_PUZZLES.findIndex((p) => !solved.includes(p.id));
    return n < 0 ? 0 : n;
  });
  const [result, setResult] = useState<"right" | "wrong" | null>(null);
  const [solvedFen, setSolvedFen] = useState<string | null>(null);
  const [reveal, setReveal] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const pz = PATH_PUZZLES[i];
  const game = new Chess(pz.fen);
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
  };
  return (
    <div className="lesson">
      <div className="seg seg--wrap">
        {PATH_PUZZLES.map((p, n) => (
          <button key={p.id} type="button" className={n === i ? "seg__on" : ""} onClick={() => go(n)}>
            {n + 1}. {p.theme}
          </button>
        ))}
      </div>
      <p>
        <strong>{pz.theme}.</strong> {INTRO[pz.theme]}
      </p>
      <p className="status">{pz.prompt}</p>
      <Board board={fromFen(solvedFen ?? pz.fen)} onSquare={tap} selected={sel} targets={targets} />
      {result === "right" ? <p className="verdict verdict--ok">Correct! {pz.explain}</p> : null}
      {result === "wrong" ? <p className="verdict verdict--no">Not this time. Try another move.</p> : null}
      {/* the engine check names the answer, so it shows only after a correct move (or on request after a miss) */}
      {result === "right" || reveal ? <p className="hint">Checked by Stockfish 19: {pz.check}</p> : null}
      {result === "wrong" && !reveal ? (
        <button type="button" className="link" onClick={() => setReveal(true)}>
          Show the answer
        </button>
      ) : null}
      <div className="actions">
        {i < PATH_PUZZLES.length - 1 ? (
          <button type="button" className="btn" onClick={() => go(i + 1)}>
            Next puzzle
          </button>
        ) : null}
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            setResult(null);
            setSolvedFen(null);
          }}
        >
          Try again
        </button>
      </div>
    </div>
  );
}
