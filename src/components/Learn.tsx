import { IconBtn } from "./Icon";
import { useReducer, useState } from "react";
import { ScreenHead } from "./ScreenHead";
import { ROMAN, ShortChip } from "./Ui";
import { CastlingLesson, EngineLesson, MovesLesson, NotationLesson, ValuesLesson } from "./LessonNotes";
import { AugurStop, BattleStop, CampStop, ForumStop, GateStop, MarchStop, OathStop, PayStop, SignalStop } from "./Stops";
import { BossPlay } from "./BossPlay";
import { CHAPTERS, chapterOpen, chapterStitches, chapterStops, LESSON_LIST, marchState, stitchesOf, type Lesson, type LessonId } from "../lib/progress";

/** The Alpine Pass (chapter I boss): K+Q+pawns vs K+pawns against Tiro, mate within 40 moves. */
const ALPS_FEN = "4k3/pp4pp/8/8/8/8/PP4PP/3QK3 w - - 0 1";

/**
 * Learn: Signifer's March (docs/MARCH_PLAN.md): five chapters of ten stops. Chapter I's first six stops sit on Astra's
 * valley map, stops VII–X continue below it as a road list until the chapter map arrives; chapters II–V show their
 * stops under fog. Stitches = real completion.
 * The daily puzzles (Seven Lamps) have their own screen (Puzzles in Lamps.tsx). Map coordinates come from the 390 × 702 art band (scripts/game-art.mjs).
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

export function Learn({ initial = null }: { initial?: LessonId | null }) {
  const [open, setOpenState] = useState<LessonId | null>(initial);
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const [locked, setLocked] = useState("");
  const setOpen = (id: LessonId | null) => {
    setOpenState(id);
    setLocked("");
    window.scrollTo(0, 0);
  };
  const states = marchState();
  const lesson = LESSON_LIST.find((l) => l.id === open);
  const curIdx = states.findIndex((s) => s.state === "current");
  const [chapter, setChapter] = useState(() => (curIdx >= 0 ? LESSON_LIST[curIdx].chapter : 1));

  if (lesson) {
    const id = lesson.id as LessonId;
    const k = chapterStops(lesson.chapter).indexOf(lesson);
    const n = stitchesOf(id).length;
    const passed = n >= lesson.pass;
    const i = LESSON_LIST.indexOf(lesson);
    const nx = LESSON_LIST[i + 1];
    const next = nx && nx.ready !== false ? nx : undefined;
    return (
      <section className="view learn">
        <ScreenHead
          lead={
            <IconBtn icon="back" label="Back to the map" tip="Back to the map" onClick={() => setOpen(null)} className="ibtn--plain iconbtn--back" />
          }
          title={
            <>
              {ROMAN[k]} · {lesson.stop}
            </>
          }
        />
        <p className="learn-task">
          <b>{lesson.title}.</b> {lesson.task}
        </p>
        <p className="stitch-line" aria-live="polite">
          {lesson.boss ? (
            <>
              <span className="boss-tag">Boss</span> {passed ? "Beaten" : `Chapter ${ROMAN[lesson.chapter - 1]} ends here: +${(lesson.bonus ?? 25) + 5} XP`}
            </>
          ) : (
            <>
              <StitchRow n={n} max={lesson.max} /> {n} of {lesson.max} stitches · {passed ? "stop done" : `${lesson.pass} to pass`}
            </>
          )}
        </p>
        {lesson.id === "moves" && <MarchStop onChange={refresh} />}
        {lesson.id === "castling" && <CampStop onChange={refresh} />}
        {lesson.id === "notation" && <SignalStop onChange={refresh} />}
        {lesson.id === "values" && <PayStop onChange={refresh} />}
        {lesson.id === "engine" && <AugurStop onChange={refresh} />}
        {lesson.id === "tactics" && <BattleStop onChange={refresh} />}
        {lesson.id === "forum" && <ForumStop onChange={refresh} />}
        {lesson.id === "gate" && <GateStop onChange={refresh} />}
        {lesson.id === "oath" && <OathStop onChange={refresh} />}
        {lesson.id === "alps" && <BossPlay id="alps" fen={ALPS_FEN} limit={40} onChange={refresh} />}
        {passed ? (
          <button type="button" className="btn btn--primary" onClick={() => setOpen(next ? next.id : null)}>
            <span>{next ? `Next stop · ${next.stop}` : lesson.boss ? `${CHAPTERS[lesson.chapter]?.name ?? "The map"} is open · back to the map` : "Back to the map"}</span> <span aria-hidden="true">→</span>
          </button>
        ) : null}
        {"short" in lesson && lesson.short ? (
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
        ) : null}
      </section>
    );
  }

  const stateOf = (l: Lesson) => states[LESSON_LIST.indexOf(l)];
  const stops = chapterStops(chapter);
  const total = stops.reduce((t, l) => t + stateOf(l).stitches, 0);
  const max = chapterStitches(chapter);
  const mapStops = stops.slice(0, SPOTS.length);
  const cur = mapStops.findIndex((l) => stateOf(l).state === "current");
  // the signifer stands on the current map stone, or the last one once the road continues below the map
  const token = cur >= 0 ? cur : mapStops.length - 1;
  // Continue: the first stop not passed in this chapter; once all pass, the first with stitches still to earn.
  const cont = stops.find((l) => stateOf(l).state === "current") ?? stops.find((l) => l.ready !== false && stateOf(l).stitches < l.max);
  const open_ = chapterOpen(chapter);
  const C = CHAPTERS[chapter - 1];
  const stopLabel = (l: Lesson, k: number) => {
    const st = stateOf(l).state;
    return `${ROMAN[k]} ${l.stop}${l.boss ? " (boss)" : ""}: ${st === "done" ? "done" : st === "current" ? "current stop" : l.ready === false ? "coming soon" : "locked"}, ${stateOf(l).stitches} of ${l.max} stitches`;
  };
  const tapStop = (l: Lesson) => {
    const k = LESSON_LIST.indexOf(l);
    const st = states[k].state;
    if (st !== "locked") return setOpen(l.id as LessonId);
    if (l.ready === false) return setLocked(`${l.stop} is coming soon.`);
    setLocked(`Finish ${LESSON_LIST[k - 1].stop} first.`);
  };

  return (
    <section className="view learn">
      <ScreenHead title="Learn" />
      <nav className="chapters" aria-label="Chapters">
        {CHAPTERS.map((c) => {
          const on = chapterOpen(c.n);
          return (
            <button
              key={c.n}
              type="button"
              className={`chapter-tab${chapter === c.n ? " chapter-tab--on" : ""}${on ? "" : " chapter-tab--locked"}`}
              aria-pressed={chapter === c.n}
              aria-label={`Chapter ${ROMAN[c.n - 1]}, ${c.name}${on ? "" : ", locked"}`}
              onClick={() => {
                setChapter(c.n);
                setLocked("");
              }}
            >
              <b>{ROMAN[c.n - 1]}</b>
              <span>{c.name}</span>
            </button>
          );
        })}
      </nav>
      {chapter === 1 ? (
        <div className="march" role="group" aria-label={`Signifer's March, chapter I, ${C.name}: stops I to VI`}>
          <img className="march__art" src="/game/march.webp" alt="" width={780} height={1404} />
          <h2 className="march__title">
            {C.name} <span>· {C.sub}</span>
          </h2>
          {SPOTS.map((p, i) =>
            stateOf(mapStops[i]).state === "locked" ? <span key={`f${i}`} className="march__fog" style={{ left: px(p.x), top: py(p.y) }} aria-hidden="true" /> : null,
          )}
          {SPOTS.map((p, i) => {
            const l = mapStops[i];
            const st = stateOf(l);
            const on = i === token && st.state !== "locked";
            const size = (64 / MAP_W) * 100 * p.k * (on ? 1.2 : 1);
            const art = st.state === "done" && !on ? "done" : st.state === "locked" ? "locked" : "on";
            return (
              <button
                key={l.id}
                type="button"
                className={`march__stop march__stop--${st.state}${on ? " march__stop--here" : ""}`}
                style={{ left: px(p.x), top: py(p.y), width: `${size}%` }}
                onClick={() => tapStop(l)}
                aria-label={stopLabel(l, i)}
              >
                <img src={`/game/stop-${i + 1}-${art}.webp`} alt="" draggable={false} />
              </button>
            );
          })}
          {SPOTS.map((p, i) => (
            <span
              key={`l${i}`}
              className={`march__label march__label--${stateOf(mapStops[i]).state}`}
              style={{ left: px(p.x + p.dx), top: py(p.y + 1) }}
              aria-hidden="true"
            >
              {mapStops[i].stop}
            </span>
          ))}
          <img
            className="march__knight"
            src="/game/signifer.webp"
            alt=""
            key={token}
            style={{
              left: px(SPOTS[token].x - 46),
              top: py(SPOTS[token].y - 116),
              width: px(104),
            }}
          />
        </div>
      ) : (
        <div className={`chapter-fog${open_ ? "" : " chapter-fog--locked"}`}>
          <h2 className="display-h">
            {C.name} <span className="dim">· {C.sub}</span>
          </h2>
          <p className="dim">
            {open_ ? "This chapter is being prepared. Its stops open soon." : `Beat ${chapterStops(chapter - 1).find((l) => l.boss)?.stop} to cross into ${C.name}.`}
          </p>
        </div>
      )}
      <ol className={`road${chapter === 1 ? " road--after-map" : " road--fog"}`} aria-label={chapter === 1 ? "The road continues: stops VII to X" : `${C.name}: ten stops`} start={chapter === 1 ? SPOTS.length + 1 : 1}>
        {(chapter === 1 ? stops.slice(SPOTS.length) : stops).map((l) => {
          const k = stops.indexOf(l);
          const st = stateOf(l);
          return (
            <li key={l.id} className={`road__stop road__stop--${st.state}${l.boss ? " road__stop--boss" : ""}${l.ready === false ? " road__stop--soon" : ""}`}>
              <button type="button" onClick={() => tapStop(l)} aria-label={stopLabel(l, k)}>
                <span className="road__stone" aria-hidden="true">
                  {ROMAN[k]}
                </span>
                <span className="road__text">
                  <b>{l.stop}</b>
                  <span className="dim">{l.ready === false ? l.title : l.boss ? `Boss · ${l.task}` : l.title}</span>
                </span>
                {st.state === "current" ? <img className="road__signifer" src="/game/signifer.webp" alt="" /> : null}
                {l.boss ? null : l.ready === false ? null : <StitchRow n={st.stitches} max={l.max} />}
              </button>
            </li>
          );
        })}
      </ol>
      <div className="march-foot">
        {locked ? (
          <p className="notice notice--inline" role="status">
            {locked}
          </p>
        ) : null}
        {chapter === 1 || open_ ? (
          <div className="banner-bar" aria-label={`${total} of ${max} stitches in ${C.name}`}>
            <span>
              {C.name} · {total} / {max} stitches
            </span>
            <StitchRow n={total} max={max} />
          </div>
        ) : null}
        {cont ? (
          <button type="button" className="btn btn--primary" onClick={() => setOpen(cont.id as LessonId)}>
            <span>
              {total === 0 && chapter === 1 ? "Start" : "Continue"} · {cont.stop}
            </span>{" "}
            <span aria-hidden="true">→</span>
          </button>
        ) : chapter === 1 ? (
          <p className="status">All {max} stitches of {C.name} earned. Tap any stop to replay it.</p>
        ) : null}
      </div>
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
