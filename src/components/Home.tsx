import { useState } from "react";
import { Flag, Logo, ShortChip, budgetOf, fmtPts, pointsOf } from "./Ui";
import { usePointsSystem } from "../lib/values";
import { dailyPreset, PRESETS, type Preset } from "../lib/battles";
import { fromFen } from "../lib/position";
import { lampState } from "../lib/lamps";
import { dailyPuzzle } from "../lib/puzzles";
import { LampIcon } from "./Lamps";
import { BATTLE_SHORTS } from "../lib/links";

type Props = {
  /** Runs the featured battle at once (2 fast games). guess: the viewer's pick, if any. */
  onWatch: (p: Preset, guess: "A" | "B" | null) => void;
  onEdit: (p: Preset) => void;
  /** Opens Puzzles (the Daily Puzzle). */
  onPuzzle: () => void;
};

/** Home: today's battle first; the other battles from the shorts below it, one tap each. */
export function Home({ onWatch, onEdit, onPuzzle }: Props) {
  const lamps = lampState();
  const pz = dailyPuzzle();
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
  const pw = pointsOf(board, "w");
  const pb = pointsOf(board, "b");

  return (
    <section className="view home">
      <header className="masthead">
        <h1 className="masthead__title" aria-label="Legio Chess">
          <span className="word-legio">Legio</span>
          <br />
          <span className="word-chess">Chess</span>
        </h1>
        <Logo size="lg" />
      </header>
      <div className="hair" />

      <article className="featured" aria-labelledby="featured-title">
        <span className="lab">Today's battle</span>
        <h2 id="featured-title" className="display-h">
          {daily.title}
        </h2>
        <div className="duel">
          <div className="rod" />
          <button type="button" className={`duel__side${guess === "A" ? " duel__side--guess" : ""}`} onClick={() => pick("A")} aria-pressed={guess === "A"} aria-label={`Pick ${daily.a}`}>
            <div className="duel__flag">
              <Flag board={board} side="w" budget={budget} banner />
            </div>
            <span className="duel__name">
              <span>{daily.a}</span>
              <b>{fmtPts(pw)}</b>
            </span>
          </button>
          <button type="button" className={`duel__side${guess === "B" ? " duel__side--guess" : ""}`} onClick={() => pick("B")} aria-pressed={guess === "B"} aria-label={`Pick ${daily.b}`}>
            <div className="duel__flag">
              <Flag board={board} side="b" budget={budget} banner />
            </div>
            <span className="duel__name">
              <span>{daily.b}</span>
              <b>{fmtPts(pb)}</b>
            </span>
          </button>
          <span className="vs">vs</span>
        </div>
        <p className="dim note">{guess ? `Your pick: ${guess === "A" ? daily.a : daily.b}` : "Who wins? Tap a flag to pick."}</p>
        <button type="button" className="btn btn--primary" onClick={() => onWatch(daily, guess)}>
          <span>Watch the fight</span> <span aria-hidden="true">→</span>
        </button>
        <button type="button" className="link link--small" onClick={() => onEdit(daily)}>
          Edit armies
        </button>
        <ShortChip slug={daily.slug} />
      </article>

      <button type="button" className="lamp-card" onClick={onPuzzle}>
        <LampIcon lamp={lamps.today} />
        <span className="lamp-card__text">
          <span className="lab">Daily Puzzle · {lamps.streak}-day streak</span>
          <b>{lamps.today ? "Lamp lit. Well done." : pz.theme}</b>
          <span className="dim">
            {lamps.inSpan} of 7 lamps lit
          </span>
        </span>
        <span className="badge-go" aria-hidden="true">
          ›
        </span>
      </button>

      <section className="watchlist" aria-labelledby="watchlist-title">
        <h2 id="watchlist-title" className="lab">
          All battles
        </h2>
        <ul>
          {PRESETS.filter((p) => p.slug !== daily.slug).map((p) => (
            <li key={p.slug}>
              <button type="button" className="watchlist__go" onClick={() => onWatch(p, null)} aria-label={`Watch ${p.title}`}>
                <span className="watchlist__title">{p.title}</span>
                <span className="watchlist__play" aria-hidden="true">
                  ▶
                </span>
              </button>
              {BATTLE_SHORTS[p.slug] ? (
                <a className="watchlist__edit watchlist__short" href={BATTLE_SHORTS[p.slug]} target="_blank" rel="noreferrer" aria-label={`Watch the short: ${p.title}`}>
                  Short
                </a>
              ) : null}
              <button type="button" className="link link--inline watchlist__edit" onClick={() => onEdit(p)} aria-label={`Edit ${p.title}`}>
                Edit
              </button>
            </li>
          ))}
        </ul>
      </section>
    </section>
  );
}
