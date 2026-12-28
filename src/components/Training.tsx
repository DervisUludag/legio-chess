// Rated training on the Puzzles screen (docs/PUZZLE_POOL_PLAN.md §5), under the Daily Puzzle and the Seven Lamps:
// the puzzle rating (provisional "?" while it settles, its band, the last 30 results), one Train button, Easier /
// Harder, and the theme packs with their counts at your band. Only index.json loads with the screen; a band file
// loads when you start training.
import { useEffect, useState } from "react";
import { Seg } from "./Ui";
import { TrainingBoard } from "./TrainingBoard";
import { bandFor, loadBand, loadIndex, pickNext, recordAttempt, toPuzzle, useTraining, type PoolIndex, type PoolPuzzle } from "../lib/pool";
import { RD_SETTLED, type Score } from "../lib/puzzleRating";
import { XP_RULES } from "../lib/xpRules";

export function Training() {
  const t = useTraining();
  const [ix, setIx] = useState<PoolIndex | null>(null);
  const [failed, setFailed] = useState(false);
  const [pack, setPack] = useState<number | null>(null);
  const [nudge, setNudge] = useState<-1 | 0 | 1>(0);
  const [pz, setPz] = useState<PoolPuzzle | null>(null);
  const [busy, setBusy] = useState(false);
  const [change, setChange] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  useEffect(() => {
    let live = true;
    loadIndex().then(
      (x) => live && setIx(x),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, []);
  if (failed) return null;
  if (!ix)
    return (
      <section className="training" aria-busy="true">
        <span className="orn-lab">Rated training</span>
        <div className="legion-skel" aria-hidden="true">
          <span />
          <span />
        </div>
      </section>
    );

  const rating = Math.round(t.r);
  const band = bandFor(ix, rating);
  const provisional = t.rd > RD_SETTLED;
  const next = async (skip: string[] = []) => {
    setBusy(true);
    setChange(null);
    setFinished(false);
    try {
      // the band of the target rating; a pack with nothing at this band looks in the neighbours too
      const goalBand = bandFor(ix, rating - 100 + nudge * 200);
      let rows = await loadBand(goalBand.n);
      if (pack !== null && !rows.some((r) => r[4] === pack)) {
        const near = ix.bands.filter((b) => Math.abs(b.n - goalBand.n) === 1 && (b.perPack[pack] ?? 0) > 0);
        for (const b of near) rows = rows.concat(await loadBand(b.n));
      }
      const row = pickNext(rows, t, { pack, nudge, skip });
      setPz(row ? toPuzzle(row) : null);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  const rated = (s: Score) => {
    if (!pz) return;
    const before = t.r;
    const after = recordAttempt(pz, s);
    setChange(Math.round(after.r - before));
  };
  const packName = (n: number) => ix.packs[n]?.name ?? "Tactics";

  return (
    <section className="training" aria-labelledby="training-title">
      <span className="orn-lab" id="training-title">
        Rated training
      </span>
      <div className="training__head">
        <div className="training__rating" aria-label={`Puzzle rating ${rating}${provisional ? ", provisional" : ""}, band ${band.name}`}>
          <b>
            {rating}
            {provisional ? "?" : ""}
          </b>
          <span className="play-card__key">{band.name}</span>
        </div>
        <Spark last={t.last} />
        <span className="dim training__n">{t.n} rated</span>
      </div>
      {pz ? (
        <>
          <TrainingBoard key={pz.id} pz={pz} packName={packName(pz.pack)} onRated={rated} onFinished={() => setFinished(true)} />
          <p className="training__change" aria-live="polite">
            {change === null ? "" : `Rating ${change >= 0 ? "+" : "−"}${Math.abs(change)} → ${Math.round(t.r)}`}
          </p>
          <div className="featured__go">
            <button type="button" className="btn btn--primary" onClick={() => void next([pz.id])} disabled={busy}>
              <span>{finished || change !== null ? "Next puzzle" : "Skip"}</span> <span aria-hidden="true">→</span>
            </button>
            <button type="button" className="btn" onClick={() => setPz(null)}>
              Stop
            </button>
          </div>
        </>
      ) : (
        <>
          <button type="button" className="btn btn--primary" onClick={() => void next()} disabled={busy}>
            <span>
              {busy ? "Loading…" : `Train · ${pack === null ? "all themes" : packName(pack)}`}
            </span>{" "}
            <span aria-hidden="true">→</span>
          </button>
          <Seg
            label="Difficulty"
            value={nudge}
            onChange={setNudge}
            options={[
              { id: -1, label: "Easier" },
              { id: 0, label: "Normal" },
              { id: 1, label: "Harder" },
            ]}
          />
          <span className="orn-lab">Theme packs</span>
          <div className="packs" role="radiogroup" aria-label="Theme packs">
            <button type="button" role="radio" aria-checked={pack === null} className={`pack${pack === null ? " pack--on" : ""}`} onClick={() => setPack(null)}>
              <b>All themes</b>
              <span className="dim">{band.count} at {band.name}</span>
            </button>
            {ix.packs.map((p, i) => {
              const n = band.perPack[i] ?? 0;
              if (!n) return null;
              return (
                <button key={p.id} type="button" role="radio" aria-checked={pack === i} className={`pack${pack === i ? " pack--on" : ""}`} onClick={() => setPack(i)}>
                  <b>{p.name}</b>
                  <span className="dim">
                    {n} at {band.name}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="dim training__note">
            Puzzles from the Lichess open database (CC0). Your first try at each puzzle counts for the rating; {XP_RULES.training} XP a solve, up to {XP_RULES.training * XP_RULES.trainingPerDay} XP a day.
          </p>
        </>
      )}
    </section>
  );
}

/** The last 30 results as tiny bars: full (solved), half (with the hint), a dot (missed). */
function Spark({ last }: { last: Score[] }) {
  if (!last.length) return <span className="training__spark training__spark--empty dim">No results yet</span>;
  return (
    <svg className="training__spark" viewBox={`0 0 ${last.length * 5} 16`} width={last.length * 5} height={16} role="img" aria-label={`Last ${last.length}: ${last.filter((s) => s > 0).length} solved`}>
      {last.map((s, i) => (
        <rect key={i} x={i * 5} y={s === 1 ? 0 : s === 0.5 ? 8 : 14} width={3} height={s === 1 ? 16 : s === 0.5 ? 8 : 2} rx={1} />
      ))}
    </svg>
  );
}
