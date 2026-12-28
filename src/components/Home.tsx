import { useEffect, useState, type ReactNode } from "react";
import { Logo, ShortChip, budgetOf } from "./Ui";
import { Vexillum, VsMedal } from "./Vexillum";
import { usePointsSystem } from "../lib/values";
import { PRESETS, type Preset } from "../lib/battles";
import { dailyBattle, untilText, utcDay } from "../lib/schedule";
import { Icon, IconBtn } from "./Icon";
import { fromFen } from "../lib/position";
import { lampState } from "../lib/lamps";
import { dailyPuzzle } from "../lib/puzzles";
import { LampIcon } from "./Lamps";
import { RankBadge } from "./Rank";
import { BATTLE_SHORTS } from "../lib/links";

type Props = {
  /** Runs the featured battle at once (2 fast games). guess: the viewer's pick, if any. */
  onWatch: (p: Preset, guess: "A" | "B" | null) => void;
  onEdit: (p: Preset) => void;
  /** Opens Puzzles (the Daily Puzzle). */
  onPuzzle: () => void;
  /** The Play card, right under Today's battle. */
  play?: ReactNode;
};

const DAY_MS = 86400000;

/**
 * The countdown medallion at the top right of Today's battle (Derviş, 27 Dec 2026): a gold-rimmed plaque with the
 * hourglass and the time left; the rim fills with the part of the battle's day already gone. The sand turns once a
 * minute (static under reduced motion). On a video day it reads "Short today" with the time left.
 */
function NextBadge({ left, start, now, video }: { left: number; start: number; now: number; video: boolean }) {
  const t = untilText(left);
  const done = Math.min(1, Math.max(0, (now - start) / DAY_MS));
  const spoken = t.replace(/ h$/, " hours").replace(/ min$/, " minutes");
  return (
    <div className={`next-badge${video ? " next-badge--video" : ""}`} role="timer" aria-label={video ? `Short today, ${spoken} left` : `New battle in ${spoken}`} title={video ? "Short today" : "New battle in"} style={{ ["--done" as string]: `${(done * 360).toFixed(1)}deg` }}>
      <span className="next-badge__lab" aria-hidden="true">
        {video ? "Short today" : "New in"}
      </span>
      <span className="next-badge__disc" aria-hidden="true">
        <Icon id="drawer-soon" />
        <b>{t}</b>
      </span>
    </div>
  );
}

/** Home: today's battle first; the other battles from the shorts below it, one tap each. */
export function Home({ onWatch, onEdit, onPuzzle, play }: Props) {
  const lamps = lampState();
  const pz = dailyPuzzle();
  // the clock ticks each minute: the countdown, and the battle itself changes at its end
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);
  const { preset: daily, key, endsAt, video } = dailyBattle(now);
  const board = fromFen(daily.fen);
  const budget = budgetOf(board);
  // the pick belongs to one battle period (its key); a new period starts with no pick
  const [picked, setPicked] = useState<{ key: string; g: "A" | "B" | null }>(() => ({ key, g: (localStorage.getItem(key) as "A" | "B" | null) ?? null }));
  const guess = picked.key === key ? picked.g : ((localStorage.getItem(key) as "A" | "B" | null) ?? null);
  const pick = (g: "A" | "B") => {
    const next = guess === g ? null : g;
    if (next) localStorage.setItem(key, next);
    else localStorage.removeItem(key);
    setPicked({ key, g: next });
  };
  const shortUrl = video ? BATTLE_SHORTS[video.slug] : "";
  usePointsSystem();

  return (
    <section className="view home">
      <header className="masthead masthead--row">
        <Logo size="lg" />
        <h1 className="masthead__title" aria-label="Legio Chess">
          <span className="word-legio">Legio</span>
          <span className="word-chess">Chess</span>
        </h1>
        <RankBadge inline />
      </header>
      <div className="hair" />

      <article className="featured" aria-labelledby="featured-title">
        <div className="featured__head">
          <div className="featured__titles">
            <span className="orn-lab">Today's battle</span>
            <h2 id="featured-title" className="display-h">
              {daily.title}
            </h2>
          </div>
          <NextBadge left={endsAt - now} start={video ? endsAt - DAY_MS : utcDay(now) * DAY_MS} now={now} video={Boolean(video)} />
        </div>
        {shortUrl ? (
          <a className="short-chip short-chip--new" href={shortUrl} target="_blank" rel="noreferrer">
            New short today <span aria-hidden="true">▶</span>
          </a>
        ) : null}
        <div className="duel duel--vex">
          <Vexillum board={board} side="w" name={daily.a} budget={budget} lit={guess === "A"} seal={guess === "A"} onClick={() => pick("A")} pressed={guess === "A"} verb="Pick" />
          <Vexillum board={board} side="b" name={daily.b} budget={budget} lit={guess === "B"} seal={guess === "B"} onClick={() => pick("B")} pressed={guess === "B"} verb="Pick" />
          <VsMedal />
        </div>
        {/* the pick shows on the banner itself (glow, seal, the cloth swells); before it, an engraved cue */}
        <p className={`pick-cue${guess ? " pick-cue--off" : ""}`} aria-hidden={guess ? true : undefined}>
          <span className="pick-cue__text">Who wins? · Tap a flag</span>
        </p>
        <span className="sr-only" aria-live="polite">
          {guess ? `Your pick: ${guess === "A" ? daily.a : daily.b}` : ""}
        </span>
        <div className="featured__go">
          <button type="button" className="btn btn--primary" onClick={() => onWatch(daily, guess)}>
            <span>Watch the fight</span> <span aria-hidden="true">→</span>
          </button>
          <IconBtn icon="edit" label="Edit armies" tip="Edit armies" onClick={() => onEdit(daily)} />
        </div>
        {video ? null : <ShortChip slug={daily.slug} />}
      </article>

      {play}

      <button type="button" className="lamp-card" onClick={onPuzzle}>
        <LampIcon lamp={lamps.today} />
        <span className="lamp-card__text">
          <span className="orn-lab">Daily Puzzle</span>
          <b>{lamps.today ? "Lamp lit. Well done." : pz.theme}</b>
          <span className="dim">
            {lamps.inSpan} of 7 lamps lit · {lamps.streak}-day streak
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
