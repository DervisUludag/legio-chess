import { useState } from "react";
import { Board } from "./Board";
import { dailyPreset, PRESETS, type Preset } from "../lib/battles";
import { describe, fromFen, points } from "../lib/position";

type Props = {
  onOpen: (p: Preset) => void;
  onDaily: (p: Preset, guess: "A" | "B") => void;
  onBuild: () => void;
  onPlay: () => void;
  onLearn: () => void;
};

export function Home({ onOpen, onDaily, onBuild, onPlay, onLearn }: Props) {
  const { preset: daily, day } = dailyPreset();
  const board = fromFen(daily.fen);
  const key = `dwi3.daily.${day}`;
  const [guess, setGuess] = useState<"A" | "B" | null>(() => (localStorage.getItem(key) as "A" | "B" | null) ?? null);

  const pick = (g: "A" | "B") => {
    localStorage.setItem(key, g);
    setGuess(g);
    onDaily(daily, g);
  };

  return (
    <section className="view home">
      <header className="hero">
        <p className="kicker">Decide in 3</p>
        <h1>Who Wins?</h1>
        <p className="lead">Build two armies. Let Stockfish fight it out. Then try to beat it yourself.</p>
      </header>

      <article className="daily">
        <div className="daily__head">
          <span className="chip">Daily battle</span>
          <span className="daily__date">{new Date().toLocaleDateString(undefined, { day: "numeric", month: "short" })}</span>
        </div>
        <h2>{daily.title}</h2>
        <Board board={board} small />
        <p className="daily__q">Who wins? Make your guess, then watch the engine decide.</p>
        <div className="daily__choices">
          <button type="button" className={`btn${guess === "A" ? " btn--gold" : ""}`} onClick={() => pick("A")}>
            {daily.a}
            <small>
              {describe(board, "w")} · {points(board, "w")} pts
            </small>
          </button>
          <button type="button" className={`btn${guess === "B" ? " btn--gold" : ""}`} onClick={() => pick("B")}>
            {daily.b}
            <small>
              {describe(board, "b")} · {points(board, "b")} pts
            </small>
          </button>
        </div>
      </article>

      <div className="quick">
        <button type="button" className="quick__card" onClick={onBuild}>
          <strong>Build an army</strong>
          <span>Any pieces, live points counter</span>
        </button>
        <button type="button" className="quick__card" onClick={onPlay}>
          <strong>Play Stockfish</strong>
          <span>Normal chess, 10 levels</span>
        </button>
        <button type="button" className="quick__card" onClick={onLearn}>
          <strong>Learn</strong>
          <span>Rules, values, tactics</span>
        </button>
      </div>

      <h2 className="section-title">Battles from our videos</h2>
      <div className="presets">
        {PRESETS.map((p) => {
          const b = fromFen(p.fen);
          return (
            <button key={p.slug} type="button" className="preset" onClick={() => onOpen(p)}>
              <Board board={b} small />
              <span className="preset__title">{p.title}</span>
              <span className="preset__meta">
                {points(b, "w")} vs {points(b, "b")} pts · {p.episode}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
