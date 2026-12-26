import { useReducer, useState } from "react";
import { ROMAN, Seg, ShortChip } from "./Ui";
import { CastlingLesson, EngineLesson, MovesLesson, NotationLesson, ValuesLesson } from "./LessonNotes";
import { AugurStop, BattleStop, CampStop, MarchStop, PayStop, SignalStop } from "./Stops";
import { SevenLamps } from "./Lamps";
import { LESSONS, marchState, STITCH_TOTAL, stitchesOf, type LessonId } from "../lib/progress";

export type LearnSection = "march" | "lamps";

/**
 * Learn: Signifer's March (six stops on Astra's valley map, stitches = real completion) and
 * Seven Lamps (the daily puzzle). Map coordinates come from the 390 × 702 art band (scripts/game-art.mjs).
 */
const SPOTS = [
  { x: 86, y: 606, k: 1.04, dx: 87 },
  { x: 284, y: 528, k: 1, dx: -83 },
  { x: 112, y: 445, k: 1, dx: 82 },
  { x: 247, y: 346, k: 1.05, dx: -86 },
  { x: 96, y: 269, k: 0.88, dx: 79 },
  { x: 224, y: 218, k: 0.83, dx: 78 },
];
const MAP_W = 390;
const MAP_TOP = 58;
const MAP_H = 702;
const px = (x: number) => `${(x / MAP_W) * 100}%`;
const py = (y: number) => `${((y - MAP_TOP) / MAP_H) * 100}%`;

export function Learn({ initial = null, section: initialSection = "march" }: { initial?: LessonId | null; section?: LearnSection }) {
  const [section, setSection] = useState<LearnSection>(initialSection);
  const [open, setOpenState] = useState<LessonId | null>(initial);
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const [locked, setLocked] = useState("");
  const setOpen = (id: LessonId | null) => {
    setOpenState(id);
    setLocked("");
    window.scrollTo(0, 0);
  };
  const states = marchState();
  const lesson = LESSONS.find((l) => l.id === open);

  if (lesson) {
    const i = LESSONS.indexOf(lesson);
    const n = stitchesOf(lesson.id).length;
    const passed = n >= lesson.pass;
    const next = LESSONS[i + 1];
    return (
      <section className="view learn">
        <header className="screen-head">
          <button type="button" className="iconbtn iconbtn--back" onClick={() => setOpen(null)} aria-label="Back to the map">
            ←
          </button>
          <h1 className="screen-title">
            {ROMAN[i]} · {lesson.stop}
          </h1>
        </header>
        <p className="learn-task">
          <b>{lesson.title}.</b> {lesson.task}
        </p>
        <p className="stitch-line" aria-live="polite">
          <StitchRow n={n} max={lesson.max} /> {n} of {lesson.max} stitches · {passed ? "stop done" : `${lesson.pass} to pass`}
        </p>
        {lesson.id === "moves" && <MarchStop onChange={refresh} />}
        {lesson.id === "castling" && <CampStop onChange={refresh} />}
        {lesson.id === "notation" && <SignalStop onChange={refresh} />}
        {lesson.id === "values" && <PayStop onChange={refresh} />}
        {lesson.id === "engine" && <AugurStop onChange={refresh} />}
        {lesson.id === "tactics" && <BattleStop onChange={refresh} />}
        {passed ? (
          <button type="button" className="btn btn--primary" onClick={() => setOpen(next ? next.id : null)}>
            <span>{next ? `Next stop · ${next.stop}` : "Back to the map"}</span> <span aria-hidden="true">→</span>
          </button>
        ) : null}
        <details className="sheet">
          <summary>Read more ▾</summary>
          <div className="panel">
            {lesson.id === "moves" && <MovesLesson />}
            {lesson.id === "castling" && <CastlingLesson />}
            {lesson.id === "notation" && <NotationLesson />}
            {lesson.id === "values" && <ValuesLesson />}
            {lesson.id === "engine" && <EngineLesson />}
            {lesson.id === "tactics" && <p>Every puzzle was checked with Stockfish 19 (multipv 3): the solution is clearly the engine's best move.</p>}
            <div className="shortlink-row">
              <ShortChip code={lesson.short} />
            </div>
          </div>
        </details>
      </section>
    );
  }

  const total = states.reduce((s, x) => s + x.stitches, 0);
  const cur = states.findIndex((s) => s.state === "current");
  // Continue: the first stop not passed; once all pass, the first with stitches still to earn.
  const contIdx = cur >= 0 ? cur : states.findIndex((s, i) => s.stitches < LESSONS[i].max);
  const token = cur >= 0 ? cur : LESSONS.length - 1;

  return (
    <section className="view learn">
      <header className="screen-head screen-head--seg">
        <h1 className="sr-only">Learn</h1>
        <Seg
          label="Learn section"
          value={section}
          onChange={setSection}
          options={[
            { id: "march", label: "Signifer's March" },
            { id: "lamps", label: "Seven Lamps" },
          ]}
        />
      </header>
      {section === "lamps" ? (
        <SevenLamps />
      ) : (
        <>
          <div className="march" role="group" aria-label="Signifer's March: six stops">
            <img className="march__art" src="/game/march.webp" alt="" width={780} height={1404} />
            <h2 className="march__title">Signifer’s March</h2>
            {SPOTS.map((p, i) =>
              states[i].state === "locked" ? <span key={`f${i}`} className="march__fog" style={{ left: px(p.x), top: py(p.y) }} aria-hidden="true" /> : null,
            )}
            {SPOTS.map((p, i) => {
              const st = states[i];
              const l = LESSONS[i];
              const on = i === token && st.state !== "locked";
              const size = (64 / MAP_W) * 100 * p.k * (on ? 1.2 : 1);
              const art = st.state === "done" && !on ? "done" : st.state === "locked" ? "locked" : "on";
              return (
                <button
                  key={l.id}
                  type="button"
                  className={`march__stop march__stop--${st.state}${on ? " march__stop--here" : ""}`}
                  style={{ left: px(p.x), top: py(p.y), width: `${size}%` }}
                  onClick={() => (st.state === "locked" ? setLocked(`Finish ${LESSONS[i - 1].stop} first.`) : setOpen(l.id))}
                  aria-label={`${ROMAN[i]} ${l.stop}: ${st.state === "done" ? "done" : st.state === "current" ? "current stop" : "locked"}, ${st.stitches} of ${l.max} stitches`}
                >
                  <img src={`/game/stop-${i + 1}-${art}.webp`} alt="" draggable={false} />
                </button>
              );
            })}
            {SPOTS.map((p, i) => (
              <span
                key={`l${i}`}
                className={`march__label march__label--${states[i].state}`}
                style={{ left: px(p.x + p.dx), top: py(p.y + 1) }}
                aria-hidden="true"
              >
                {LESSONS[i].stop}
              </span>
            ))}
            <img
              className="march__knight"
              src="/game/signifer.webp"
              alt=""
              key={token}
              style={{
                left: px(SPOTS[token].x - 46),
                top: py(SPOTS[token].y - 126),
                width: px(104),
              }}
            />
            {locked ? (
              <p className="notice notice--inline" role="status">
                {locked}
              </p>
            ) : null}
            <div className="march__foot">
              <div className="banner-bar" aria-label={`${total} of ${STITCH_TOTAL} stitches`}>
                <span>
                  {total} / {STITCH_TOTAL} stitches
                </span>
                <StitchRow n={total} max={STITCH_TOTAL} />
              </div>
              {contIdx >= 0 ? (
                <button type="button" className="btn btn--primary" onClick={() => setOpen(LESSONS[contIdx].id)}>
                  <span>
                    {total === 0 ? "Start" : "Continue"} · {LESSONS[contIdx].stop}
                  </span>{" "}
                  <span aria-hidden="true">→</span>
                </button>
              ) : (
                <p className="status">All {STITCH_TOTAL} stitches earned. Tap any stop to replay it.</p>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}

/** Chevron stitches: gold for earned, faint for the rest. */
function StitchRow({ n, max }: { n: number; max: number }) {
  return (
    <span className="stitches" aria-hidden="true">
      {Array.from({ length: max }, (_, i) => (
        <i key={i} className={i < n ? "on" : ""} />
      ))}
    </span>
  );
}
