import { IconBtn } from "./Icon";
import { useEffect, useReducer, useState, type ReactNode } from "react";
import { ScreenHead } from "./ScreenHead";
import { ROMAN, Seg, ShortChip } from "./Ui";
import { SevenLamps } from "./Lamps";
import { Training } from "./Training";
import { Lessons } from "./LearnLessons";
import { SEC_KEY, savedSec, type LearnSec } from "../lib/learnSec";
import { CastlingLesson, EngineLesson, MovesLesson, NotationLesson, ValuesLesson } from "./LessonNotes";
import { AugurStop, BattleStop, BridgeStop, CampStop, ClearingStop, CrossingStop, ForumStop, GateStop, MarchStop, OathStop, PayStop, SignalStop, SquareStop } from "./Stops";
import { GERMANIA_FENS as GF } from "../lib/germania";
import { BossPlay } from "./BossPlay";
import { MarchMap, unlockSeen } from "./MarchMap";
import { AlesiaBoss, FogStop, PharosBoss, PoolStopView, SiegeStop, ThamesBoss } from "./MarchPool";
import { MARCH_POOL } from "../lib/marchPool";
import { AQUILIFER, CHAPTERS, chapterOpen, isAquilifer, chapterStitches, chapterStops, LESSON_LIST, marchState, stitchesOf, type Lesson, type LessonId } from "../lib/progress";
import { XP_RULES } from "../lib/xpRules";

const GREW_KEY = "legio.marchGrew";
const OLD_SIX = ["moves", "castling", "notation", "values", "engine", "tactics"];

/** "Finish Italia: 4 stops left, then beat the Alpine Pass." for a locked chapter. */
function lockedLine(n: number): string {
  const prev = chapterStops(n - 1);
  const st = marchState();
  const left = prev.filter((l) => !l.boss && st[LESSON_LIST.indexOf(l)].state !== "done").length;
  const boss = prev.find((l) => l.boss)?.stop ?? "the boss";
  const name = CHAPTERS[n - 2].name;
  return left ? `Finish ${name}: ${left} stop${left === 1 ? "" : "s"} left, then beat ${boss}.` : `Beat ${boss} to cross into ${CHAPTERS[n - 1].name}.`;
}

/** The Alpine Pass (chapter I boss): K+Q+pawns vs K+pawns against Tiro, mate within 40 moves. */
const ALPS_FEN = "4k3/pp4pp/8/8/8/8/PP4PP/3QK3 w - - 0 1";
/** XXVI · The Shore Road: K + 2R vs K, the lone king in the middle; the ladder mates in well under 12. */
const LADDER_FEN = "8/8/8/4k3/8/8/8/RR4K1 w - - 0 1";

/**
 * Learn is a hub (Derviş, option A, 28 Dec 2026): [ March ][ Puzzles ][ Lessons ] under the title. The last section
 * is remembered (legio.learnSec); ?view=learn&sec=march|puzzles|lessons and the drawer rows open one directly.
 * March = the campaign below; Puzzles = the Daily Puzzle, Seven Lamps and rated training; Lessons = the six
 * lessons and the Chess Explained shorts (LearnLessons.tsx).
 */
export function Learn({ initial = null, section, onSection }: { initial?: LessonId | null; section?: LearnSec; onSection?: (s: LearnSec) => void }) {
  const [sec, setSecState] = useState<LearnSec>(() => (initial ? "march" : section ?? savedSec()));
  const setSec = (s: LearnSec) => {
    setSecState(s);
    onSection?.(s);
  };
  // the section shown last (a tap, a deep link or the drawer) is the one Learn opens on next time
  useEffect(() => localStorage.setItem(SEC_KEY, sec), [sec]);
  const head = (
    <>
      <ScreenHead title="Learn" />
      <div className="learn-hub">
        <Seg
          label="Learn section"
          value={sec}
          onChange={setSec}
          options={[
            { id: "march", label: "March" },
            { id: "puzzles", label: "Puzzles" },
            { id: "lessons", label: "Lessons" },
          ]}
        />
      </div>
    </>
  );
  if (sec === "puzzles")
    return (
      <section className="view learn puzzles learn--puzzles">
        {head}
        <SevenLamps />
        <Training />
      </section>
    );
  if (sec === "lessons") return <Lessons head={head} />;
  return <March initial={initial} head={head} />;
}

/**
 * The March: Signifer's March (docs/MARCH_PLAN.md): five chapters of ten stops. Chapter I is Astra's Italia map
 * (MarchMap, the walking signifer and the mist), chapters II–IV too; V lists its stops until its map exists.
 * Stitches = real completion. The daily puzzles (Seven Lamps) are Learn › Puzzles.
 */
function March({ initial = null, head }: { initial?: LessonId | null; head: ReactNode }) {
  const [open, setOpenState] = useState<LessonId | null>(initial);
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const [locked, setLocked] = useState("");
  const setOpen = (id: LessonId | null) => {
    // a locked stop never opens, whatever button asked (Codex QA L07)
    if (id) {
      const k = LESSON_LIST.findIndex((l) => l.id === id);
      if (k >= 0 && marchState()[k].state === "locked") return;
    }
    setOpenState(id);
    setLocked("");
    window.scrollTo(0, 0);
  };
  const states = marchState();
  const lesson = LESSON_LIST.find((l) => l.id === open);
  const curIdx = states.findIndex((s) => s.state === "current");
  // the current stop's chapter, except right after the Alpine Pass: Italia first, where Gallia's unlock card plays
  // (the same for Alesia, the Thames and the Pharos: their chapter first, where the next chapter's card plays)
  const [chapter, setChapter] = useState<number>(() =>
    stitchesOf("alps").length && !unlockSeen(1) ? 1 : stitchesOf("alesia").length && !unlockSeen(2) ? 2 : stitchesOf("thames").length && !unlockSeen(3) ? 3 : stitchesOf("pharos").length && !unlockSeen(4) ? 4 : stitchesOf("eagles").length && !unlockSeen(5) ? 5 : curIdx >= 0 ? LESSON_LIST[curIdx].chapter : 1,
  );
  // existing players: the six old stops were all of Italia; tell them once that it grew
  const [grew, setGrew] = useState(() => localStorage.getItem(GREW_KEY) !== "1" && OLD_SIX.every((x) => states[LESSON_LIST.findIndex((l) => l.id === x)].state === "done") && !stitchesOf("alps").length);

  if (lesson) {
    const id = lesson.id as LessonId;
    const k = LESSON_LIST.indexOf(lesson); // stops are numbered straight through (Gallia's seals read XI–XX)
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
              <span className="boss-tag">Boss</span> {passed ? "Beaten" : `Chapter ${ROMAN[lesson.chapter - 1]} ends here: +${(lesson.bonus ?? XP_RULES.stopDone) + XP_RULES.stitch} XP`}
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
        {MARCH_POOL[lesson.id] ? <PoolStopView key={lesson.id} id={id} onChange={refresh} /> : null}
        {lesson.id === "rhine-bridge" && <BridgeStop onChange={refresh} />}
        {lesson.id === "alesia" && <AlesiaBoss onChange={refresh} />}
        {lesson.id === "crossing" && <CrossingStop onChange={refresh} />}
        {lesson.id === "fog" && <FogStop onChange={refresh} />}
        {lesson.id === "shore-road" && <BossPlay id="shore-road" fen={LADDER_FEN} limit={12} practice winText="The road is swept." drawText="A stalemate: leave the king a square while you close in." onChange={refresh} />}
        {lesson.id === "thames" && <ThamesBoss onChange={refresh} />}
        {lesson.id === "siege-lines" && <SiegeStop onChange={refresh} />}
        {lesson.id === "pharos" && <PharosBoss onChange={refresh} />}
        {lesson.id === "rhine" && <BossPlay id="rhine" fen={GF.rhine} limit={10} practice winText="The Rhine is crossed." drawText="A stalemate: always leave the king a square while the queen closes in." onChange={refresh} />}
        {lesson.id === "vetera" && <BossPlay id="vetera" fen={GF.vetera} limit={16} practice winText="The box is closed." drawText="A stalemate: give the king a square, then shrink the box." loseText="" onChange={refresh} />}
        {lesson.id === "square" && <SquareStop onChange={refresh} />}
        {lesson.id === "clearing" && <ClearingStop onChange={refresh} />}
        {lesson.id === "ems" && <BossPlay id="ems" fen={GF.ems} limit={20} goal="promote" practice winText="Across the ford." drawText="Keep your king in front of the pawn, and take the opposition." onChange={refresh} />}
        {lesson.id === "philidor" && <BossPlay id="philidor" fen={GF.philidor} side="b" limit={20} goal="hold" practice stockfish={{ movetime: 600, name: "Stockfish" }} winText="Philidor's line holds." loseText="Keep the rook on the sixth rank until the pawn steps there, then check from behind." onChange={refresh} />}
        {lesson.id === "weser" && <BossPlay id="weser" fen={GF.weser} limit={80} practice stockfish={{ movetime: 100, skill: 4, name: "Stockfish (level 3)" }} winText="The extra piece did the work." drawText="A draw throws away the extra piece: keep pawns on the board." loseText="Trade pieces, not pawns, and keep your king safe." onChange={refresh} />}
        {lesson.id === "eagles" && <BossPlay id="eagles" fen={GF.lucena} limit={30} goal="promote" stockfish={{ movetime: 1500, skill: 20, name: "Stockfish" }} winText="The eagle is home." drawText="A draw: the bridge was not built. Rook to the fourth rank, then shelter the king." loseText="Build the bridge: rook to the fourth rank, king out, then block the checks." onChange={refresh} />}
        {passed ? (
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => {
              // a boss: back to its chapter's map, where the next chapter's unlock plays
              if (lesson.boss) {
                setChapter(lesson.chapter);
                return setOpen(null);
              }
              setOpen(next ? next.id : null);
            }}
          >
            <span>{lesson.boss ? (lesson.chapter < CHAPTERS.length ? `${CHAPTERS[lesson.chapter as 1 | 2 | 3 | 4].name} is open · back to the map` : "The march is complete · back to the map") : next ? `Next stop · ${next.stop}` : "Back to the map"}</span> <span aria-hidden="true">→</span>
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
  const passed = stops.filter((l) => stateOf(l).state === "done").length;
  // Continue: the first stop not passed in this chapter; once all pass, the first with stitches still to earn.
  const open_ = chapterOpen(chapter);
  // never a locked stop, and nothing in a locked chapter (Codex QA L07: Continue opened Germania's stops early)
  const cont = open_ ? (stops.find((l) => stateOf(l).state === "current") ?? stops.find((l) => l.ready !== false && stateOf(l).state !== "locked" && stateOf(l).stitches < l.max)) : undefined;
  // chapters with Astra's map (the others list their stops under fog until theirs exist)
  const mapped = chapter >= 1 && chapter <= 5;
  const C = CHAPTERS[chapter - 1];
  const stopLabel = (l: Lesson) => {
    const st = stateOf(l).state;
    return `${ROMAN[LESSON_LIST.indexOf(l)]} ${l.stop}${l.boss ? " (boss)" : ""}: ${st === "done" ? "done" : st === "current" ? "current stop" : l.ready === false ? "coming soon" : "locked"}, ${stateOf(l).stitches} of ${l.max} stitches`;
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
      {head}
      {grew ? (
        <p className="notice notice--inline march-grew" role="status">
          <span>
            <b>Italia grew:</b> 4 new stops and a boss have been added.
          </span>
          <button type="button" className="link link--inline" onClick={() => (localStorage.setItem(GREW_KEY, "1"), setGrew(false))}>
            Got it
          </button>
        </p>
      ) : null}
      {isAquilifer() ? (
        <p className="march-ribbon" role="note">
          <span className="orn-lab">{AQUILIFER}</span>
          <span>All 50 stops · the eagles are home</span>
        </p>
      ) : null}
      <nav className={`chapters${isAquilifer() ? " chapters--gold" : ""}`} aria-label="Chapters">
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
      {mapped && !open_ ? (
        <div className="chapter-fog chapter-fog--locked">
          <h2 className="display-h">
            {C.name} <span className="dim">· {C.sub}</span>
          </h2>
          <p className="dim">{lockedLine(chapter)}</p>
        </div>
      ) : null}
      {mapped ? (
        <MarchMap
          key={chapter}
          chapter={chapter as 1 | 2 | 3 | 4 | 5}
          open={open_}
          stops={stops.map((l) => ({ l, state: stateOf(l).state, stitches: stateOf(l).stitches }))}
          onOpen={(l) => setOpen(l.id as LessonId)}
          onLocked={(l) => tapStop(l)}
          onEnterNext={() => {
            // after the last chapter, "Campaigns": back to the start to replay any stop
            setChapter(chapter < CHAPTERS.length ? chapter + 1 : 1);
            setLocked("");
          }}
        />
      ) : (
        <div className={`chapter-fog${open_ ? " chapter-fog--open" : " chapter-fog--locked"}`}>
          <h2 className="display-h">
            {C.name} <span className="dim">· {C.sub}</span>
          </h2>
          <p className="dim">{open_ ? (stops.some((l) => l.ready !== false) ? `${stops.length} stops. ${stops.find((l) => l.boss)?.stop} waits at the end.` : "This chapter is being prepared. Its stops open soon.") : lockedLine(chapter)}</p>
        </div>
      )}
      {mapped ? null : (
      <ol className={`road${open_ ? "" : " road--fog"}`} aria-label={`${C.name}: ten stops`}>
        {stops.map((l) => {
          const st = stateOf(l);
          return (
            <li key={l.id} className={`road__stop road__stop--${st.state}${l.boss ? " road__stop--boss" : ""}${l.ready === false ? " road__stop--soon" : ""}`}>
              <button type="button" onClick={() => tapStop(l)} aria-label={stopLabel(l)}>
                <span className="road__stone" aria-hidden="true">
                  {ROMAN[LESSON_LIST.indexOf(l)]}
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
      )}
      <div className="march-foot">
        {locked ? (
          <p className="notice notice--inline" role="status">
            {locked}
          </p>
        ) : null}
        {mapped || open_ ? (
          <div className="march-strip" aria-label={`Chapter ${ROMAN[chapter - 1]}, ${C.name}: ${passed} of ${stops.length} stops passed, ${total} of ${max} stitches`}>
            <span className="march-strip__ch">
              {ROMAN[chapter - 1]} · {C.name}
            </span>
            <span className="march-strip__chev" aria-hidden="true">
              {stops.map((l) => (
                <i key={l.id} className={stateOf(l).state === "done" ? "on" : ""} />
              ))}
            </span>
            <span className="march-strip__n">
              {passed} / {stops.length} stops
            </span>
          </div>
        ) : null}
        {cont ? (
          <button type="button" className="btn btn--primary" onClick={() => setOpen(cont.id as LessonId)}>
            <span>
              {total === 0 && chapter === 1 ? "Start" : "Continue"} · {cont.stop}
            </span>{" "}
            <span aria-hidden="true">→</span>
          </button>
        ) : mapped && open_ ? (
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
