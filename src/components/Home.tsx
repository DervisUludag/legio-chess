import { useState } from "react";
import { Board } from "./Board";
import { Flag, Logo, ShortChip, Standards, budgetOf, fmtPts, pointsOf, savedLevel } from "./Ui";
import { usePointsSystem } from "../lib/values";
import { dailyPreset, PRESETS, type Preset } from "../lib/battles";
import { fromFen } from "../lib/position";
import { LESSON_COUNT, lessonsDone, nextLesson } from "../lib/progress";

type Props = {
  onOpen: (p: Preset) => void;
  /** Runs the featured battle at once (2 fast games). guess: the viewer's pick, if any. */
  onWatch: (p: Preset, guess: "A" | "B" | null) => void;
  onEdit: (p: Preset) => void;
  onPlay: (level: number) => void;
  onLearn: () => void;
  onSettings: () => void;
};

export function Home({ onOpen, onWatch, onEdit, onPlay, onLearn, onSettings }: Props) {
  const { preset: daily, day } = dailyPreset();
  const board = fromFen(daily.fen);
  const budget = budgetOf(board);
  const key = `dwi3.daily.${day}`;
  const [guess, setGuess] = useState<"A" | "B" | null>(() => (localStorage.getItem(key) as "A" | "B" | null) ?? null);
  const pick = (g: "A" | "B") => {
    const next = guess === g ? null : g;
    if (next) localStorage.setItem(key, next);
    else localStorage.removeItem(key);
    setGuess(next);
  };
  usePointsSystem();
  const level = savedLevel();
  const done = lessonsDone();
  const next = nextLesson();
  const pw = pointsOf(board, "w");
  const pb = pointsOf(board, "b");

  return (
    <section className="view home">
      <header className="masthead">
        <span className="masthead__kicker">Decide in 3</span>
        <h1 className="masthead__title" aria-label="Legio Chess">
          <span className="word-legio">Legio</span>
          <br />
          <span className="word-chess">Chess</span>
        </h1>
        <Logo size="lg" />
        <button type="button" className="iconbtn masthead__settings" onClick={onSettings} aria-label="Settings and theme">
          ⚙
        </button>
      </header>
      <p className="tagline">Raise two armies. Let the engine judge.</p>
      <div className="hair" />

      <article className="featured" aria-labelledby="featured-title">
        <div className="row-between">
          <span className="lab">Daily battle</span>
          <span className="dim">{pw === pb ? `${fmtPts(pw)} pts a side` : `${fmtPts(pw)} vs ${fmtPts(pb)} pts`}</span>
        </div>
        <h2 id="featured-title" className="display-h">
          {daily.title}
        </h2>
        <p className="dim">
          {daily.about}
        </p>

        <div className="duel">
          <div className="rod" />
          <button type="button" className={`duel__side${guess === "A" ? " duel__side--guess" : ""}`} onClick={() => pick("A")} aria-pressed={guess === "A"} aria-label={`Guess ${daily.a} wins`}>
            <div className="duel__flag">
              <Flag board={board} side="w" budget={budget} banner />
            </div>
            <span className="duel__name">
              <span>{daily.a}</span>
              <b>{fmtPts(pw)} pts</b>
            </span>
          </button>
          <button type="button" className={`duel__side${guess === "B" ? " duel__side--guess" : ""}`} onClick={() => pick("B")} aria-pressed={guess === "B"} aria-label={`Guess ${daily.b} wins`}>
            <div className="duel__flag">
              <Flag board={board} side="b" budget={budget} banner />
            </div>
            <span className="duel__name">
              <span>{daily.b}</span>
              <b>{fmtPts(pb)} pts</b>
            </span>
          </button>
          <span className="vs">vs</span>
        </div>
        <p className="dim note">{guess ? `Your guess: ${guess === "A" ? daily.a : daily.b}. ` : "Tap a flag to guess (optional). "}Stockfish plays both sides.</p>
        <button type="button" className="btn btn--primary" onClick={() => onWatch(daily, guess)}>
          <span>Watch Stockfish fight (2 games)</span> <span aria-hidden="true">→</span>
        </button>
        <button type="button" className="btn" onClick={() => onEdit(daily)}>
          Edit armies
        </button>
        <ShortChip code={daily.episode} />
      </article>

      <section className="block">
        <div className="hair" />
        <button type="button" className="block__head" onClick={() => onPlay(level)}>
          <h3>Play</h3>
          <span className="chev">Difficulty {level}/10</span>
        </button>
        <Standards level={level} onPick={onPlay} />
      </section>

      <section className="block">
        <div className="hair" />
        <button type="button" className="block__head" onClick={onLearn}>
          <h3>Learn</h3>
          <span className="chev">
            {done.length >= LESSON_COUNT ? "All lessons done" : `Lesson ${done.length + 1} of ${LESSON_COUNT}`}
          </span>
        </button>
        <div className="progress" aria-hidden="true">
          {Array.from({ length: LESSON_COUNT }, (_, i) => (
            <i key={i} className={i < done.length ? "done" : i === done.length ? "on" : ""} />
          ))}
        </div>
        {next ? <p className="dim">Next: {next}</p> : null}
      </section>

      <section className="block">
        <div className="hair" />
        <div className="block__head block__head--static">
          <h3>Battles</h3>
          <span className="dim">Ready-made armies</span>
        </div>
        <div className="presets">
          {PRESETS.map((p) => {
            const b = fromFen(p.fen);
            return (
              <button key={p.slug} type="button" className="preset" onClick={() => onOpen(p)}>
                <Board board={b} small />
                <span className="preset__title">{p.title}</span>
                <span className="preset__meta">
                  {fmtPts(pointsOf(b, "w"))} vs {fmtPts(pointsOf(b, "b"))} pts
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </section>
  );
}
