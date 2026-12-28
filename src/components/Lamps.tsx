import { useReducer, useState } from "react";
import { ScreenHead } from "./ScreenHead";
import { PuzzleBoard } from "./PuzzleBoard";
import { Training } from "./Training";

import { lampState, lightToday, solveExtra, type Lamp } from "../lib/lamps";
import { dailyPuzzle, PUZZLES } from "../lib/puzzles";

const DAY = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const LAMP_ART: Record<Lamp, string> = { gold: "lit", bronze: "hint", grey: "grey" };
const LAMP_WORD: Record<Lamp, string> = { gold: "gold, no hint", bronze: "bronze, hint used", grey: "grey, answer shown" };
const stars = (n: number) => "★".repeat(n) + "☆".repeat(3 - n);

/** One oil lamp (Astra's lucerna): body, and a flickering flame when lit. */
export function LampIcon({ lamp, i = 0, today }: { lamp: Lamp | null; i?: number; today?: boolean }) {
  return (
    <span className={`lamp${lamp ? ` lamp--${lamp}` : ""}${today ? " lamp--today" : ""}`}>
      <img className="lamp__body" src={`/game/lamp-${lamp ? LAMP_ART[lamp] : "off"}.webp`} alt="" draggable={false} />
      {lamp ? <img className={`lamp__flame lamp__flame--${i % 4}`} src={`/game/flame-${i % 4}.webp`} alt="" draggable={false} /> : null}
    </span>
  );
}

/**
 * Seven Lamps: the first solve of today's puzzle lights today's lamp. Hints and retries are
 * allowed; a missed day starts a new span, completed spans are kept as "best".
 */
export function SevenLamps() {
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const [extra, setExtra] = useState<string | null>(null);
  const st = lampState();
  const pz = dailyPuzzle();
  const extras = PUZZLES.filter((p) => p.id !== pz.id);
  const ex = extras.find((p) => p.id === extra);

  return (
    <div className="lamps">
      <div className="lamps__head">
        <b className="lamps__streak">{st.streak}</b>
        <span className="lab">Day streak</span>
        <span>
          Span {st.spans + (st.inSpan === 7 ? 0 : 1)} · {st.inSpan} of 7 lit
          {st.best ? ` · best ${st.best} span${st.best > 1 ? "s" : ""}` : ""}
        </span>
      </div>
      <ol className="lamps__shelf" aria-label="This span's seven lamps">
        {st.slots.map((s, i) => (
          <li key={s.key} aria-label={`${s.date.toDateString()}${s.today ? " (today)" : ""}: ${s.lamp ? LAMP_WORD[s.lamp] : "not lit"}`}>
            <LampIcon lamp={s.lamp} i={i} today={s.today} />
            <span className={`lamps__day${s.today ? " lamps__day--today" : ""}`}>{s.today ? "TODAY" : DAY[s.date.getDay()]}</span>
          </li>
        ))}
      </ol>
      <p className="lamps__legend dim">
        <i className="dot dot--gold" /> Gold · no hint <i className="dot dot--bronze" /> Bronze · hint <i className="dot dot--grey" /> Grey · answer shown
      </p>

      <article className="daily" aria-labelledby="daily-title">
        <span className="lab">
          Daily Puzzle · <span aria-label={`${pz.level} of 3 stars`}>{stars(pz.level)}</span>
        </span>
        <h3 id="daily-title" className="display-h">
          {pz.theme}
        </h3>
        {st.today ? (
          <p className="verdict verdict--ok">Today's lamp is lit ({LAMP_WORD[st.today]}). A new puzzle comes tomorrow; the extras below earn XP.</p>
        ) : (
          <PuzzleBoard
            key={`daily-${pz.id}`}
            pz={pz}
            onSolved={({ hinted }) => {
              lightToday(hinted ? "bronze" : "gold");
              refresh();
            }}
            onReveal={() => {
              lightToday("grey");
              refresh();
            }}
          />
        )}
      </article>

      <section className="extras" aria-labelledby="extras-title">
        <h3 id="extras-title" className="lab">
          Extra puzzles
        </h3>
        <p className="dim">They earn XP once each (10, or 5 with a hint) but don't light lamps.</p>
        <div className="seg seg--wrap">
          {extras.map((p) => (
            <button key={p.id} type="button" className={extra === p.id ? "seg__on" : ""} onClick={() => setExtra(extra === p.id ? null : p.id)}>
              {st.extras.includes(p.id) ? "✓ " : ""}
              {p.theme}
            </button>
          ))}
        </div>
        {ex ? (
          <PuzzleBoard
            key={`extra-${ex.id}`}
            pz={ex}
            onSolved={({ hinted }) => {
              solveExtra(ex.id, hinted);
              refresh();
            }}
          />
        ) : null}
      </section>
    </div>
  );
}

/** The puzzles screen (drawer "Puzzles", the Home card): the Daily Puzzle and Seven Lamps, then rated training. */
export function Puzzles() {
  return (
    <section className="view puzzles">
      <ScreenHead title="Puzzles" />
      <SevenLamps />
      <Training />
    </section>
  );
}
