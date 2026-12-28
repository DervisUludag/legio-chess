// March stops built on line puzzles (src/lib/marchPool.ts from the rated pool, src/lib/britannia.ts by hand): a fixed
// set per stop, one stitch for each one you play to the end yourself ("Show the answer" earns none). They don't touch
// the training rating. Alesia, chapter II's boss: the pool combination first, then the game from its last position
// against the Miles bot. The Thames, chapter III's boss: a famous mate in three.
import { useEffect, useState } from "react";
import { TrainingBoard } from "./TrainingBoard";
import { BossPlay } from "./BossPlay";
import { loadBand, toPuzzle, type PoolPuzzle } from "../lib/pool";
import { ALESIA, MARCH_POOL } from "../lib/marchPool";
import { FOG, THAMES, type LinePuzzle } from "../lib/britannia";
import { PHAROS, SIEGE } from "../lib/aegyptus";
import { bossTriesLeft, earnStitch, spendBossTry, stitchesOf, type LessonId } from "../lib/progress";
import { BEGINNERS } from "../lib/bot";
import { Chess } from "chess.js";

function usePool(bands: number[], ids: string[]): PoolPuzzle[] | null | "error" {
  const [list, setList] = useState<PoolPuzzle[] | null | "error">(null);
  const key = `${bands.join(",")}|${ids.join(",")}`;
  useEffect(() => {
    let live = true;
    Promise.all(bands.map(loadBand))
      .then((all) => {
        const rows = all.flat();
        const found = ids.map((id) => rows.find((r) => r[0] === id)).filter((r) => r !== undefined);
        if (live) setList(found.length === ids.length ? found.map(toPuzzle) : "error");
      })
      .catch(() => live && setList("error"));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return list;
}

export function PoolStopView({ id, onChange }: { id: LessonId; onChange: () => void }) {
  const cfg = MARCH_POOL[id];
  const list = usePool(cfg.bands, cfg.ids);
  if (list === "error") return <p className="notice">These puzzles could not load. Check the connection and try again.</p>;
  if (!list)
    return (
      <div className="legion-skel" aria-hidden="true">
        <span />
        <span />
      </div>
    );
  return <LineSet id={id} list={list} theme={cfg.theme} intro={cfg.intro} onChange={onChange} />;
}

/**
 * A stop's fixed set of line puzzles (pool or hand-made): one stitch for each one you play to the end yourself
 * ("Show the answer" earns none); a hand-made one may carry its own prompt.
 */
export function LineSet({ id, list, theme, intro, onChange }: { id: LessonId; list: (PoolPuzzle & { prompt?: string })[]; theme: string; intro?: string[]; onChange: () => void }) {
  const have = stitchesOf(id);
  const [i, setI] = useState(() => {
    const n = list.findIndex((p) => !have.includes(p.id));
    return n < 0 ? 0 : n;
  });
  const [done, setDone] = useState(false);
  const pz = list[i];
  return (
    <div className="lesson">
      {intro ? (
        <ul className="gate-ways">
          {intro.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      ) : null}
      <ul className="ticks" aria-label="Tasks">
        {list.map((x, n) => (
          <li key={x.id} className={have.includes(x.id) ? "on" : ""}>
            <i aria-hidden="true" />
            {n + 1}. {theme}
            <span className="sr-only">{have.includes(x.id) ? " (done)" : ""}</span>
          </li>
        ))}
      </ul>
      {pz.prompt ? <p className="learn-task">{pz.prompt}</p> : null}
      <TrainingBoard
        key={pz.id}
        pz={pz}
        packName={theme}
        onFinished={(byPlayer) => {
          setDone(true);
          if (byPlayer && earnStitch(id, pz.id)) onChange();
        }}
      />
      {done || have.includes(pz.id) ? (
        <button
          type="button"
          className="btn btn--gold"
          onClick={() => {
            setI((i + 1) % list.length);
            setDone(false);
          }}
        >
          Next position
        </button>
      ) : null}
    </div>
  );
}

/** XXV · The Fog: three hand-made smothered mates (src/lib/britannia.ts). */
export const FogStop = ({ onChange }: { onChange: () => void }) => (
  <LineSet id="fog" list={FOG} theme="Smothered mate" intro={["A smothered mate: the king's own pieces fill every square around him.", "One knight check is then enough. Often the queen is given first, to fill the last square."]} onChange={onChange} />
);

/** A boss that is one famous line (three tries a day until solved; "Show the answer" ends the try). */
function LineBoss({ id, pz, packName, winText, after, onChange }: { id: LessonId; pz: LinePuzzle; packName: string; winText: string; after: string; onChange: () => void }) {
  const beaten = stitchesOf(id).length > 0;
  const [tries, setTries] = useState(() => bossTriesLeft(id));
  const [phase, setPhase] = useState<"ready" | "play" | "missed" | "won">("ready");
  const n = Math.ceil(pz.line.length / 2);
  const begin = () => {
    if (!beaten) {
      if (tries <= 0) return;
      spendBossTry(id);
      setTries(bossTriesLeft(id));
    }
    setPhase("play");
  };
  if (phase === "play" || phase === "won")
    return (
      <div className="lesson boss">
        <p className="status">{phase === "won" ? winText : pz.prompt}</p>
        <TrainingBoard
          pz={pz}
          packName={packName}
          onFinished={(byPlayer) => {
            if (byPlayer && earnStitch(id, "win")) onChange();
            setPhase(byPlayer ? "won" : "missed");
          }}
        />
        {phase === "won" ? <p className="hint">{after}</p> : null}
      </div>
    );
  return (
    <div className="lesson boss">
      <p className="status">
        {phase === "missed"
          ? "The answer was shown: this try is over."
          : beaten
            ? "Beaten. Replay it any time."
            : tries > 0
              ? `Mate in ${["one", "two", "three", "four"][n - 1] ?? n}. ${tries} of 3 tries left today.`
              : "No tries left today. Come back tomorrow."}
      </p>
      <button type="button" className="btn btn--primary" onClick={begin} disabled={!beaten && tries <= 0}>
        <span>{beaten ? "Replay the boss" : phase === "missed" ? "Try again" : "Start the boss"}</span> <span aria-hidden="true">→</span>
      </button>
    </div>
  );
}

/** XXX · The Thames (chapter III boss): Réti–Tartakower, Vienna 1910, mate in three. */
export const ThamesBoss = ({ onChange }: { onChange: () => void }) => (
  <LineBoss id="thames" pz={THAMES} packName="Double check" winText="Mate. The crossing is yours." after="9.Qd8+! Kxd8 10.Bg5+ is a double check (bishop and rook). After 10…Kc7 11.Bd8# (10…Ke8 11.Rd8#)." onChange={onChange} />
);

/** XL · The Pharos (chapter IV boss): the Immortal Game's finish, mate in three. */
export const PharosBoss = ({ onChange }: { onChange: () => void }) => (
  <LineBoss id="pharos" pz={PHAROS} packName="Sacrifice for mate" winText="Mate. The lighthouse is yours." after="21.Nxg7+ Kd8 22.Qf6+! Nxf6 23.Be7#. Anderssen gave both rooks, a bishop and the queen; two knights and a bishop did the rest." onChange={onChange} />
);

/** XXXVIII · The Siege Lines: hold the draw (src/lib/aegyptus.ts). */
export const SiegeStop = ({ onChange }: { onChange: () => void }) => (
  <LineSet id="siege-lines" list={SIEGE} theme="Hold the draw" intro={["Lost on the board? A draw still counts.", "Look for a perpetual check (checks that never stop), a trade into a drawn ending, or a stalemate (no legal move, not in check)."]} onChange={onChange} />
);

/** Alesia: the combination (one try a start), then the conversion against the Miles bot within 40 moves. */
export function AlesiaBoss({ onChange }: { onChange: () => void }) {
  const list = usePool(ALESIA.bands, [ALESIA.id]);
  const beaten = stitchesOf("alesia").length > 0;
  const [tries, setTries] = useState(() => bossTriesLeft("alesia"));
  const [phase, setPhase] = useState<"ready" | "combo" | "missed" | "game">("ready");
  if (list === "error") return <p className="notice">The boss could not load. Check the connection and try again.</p>;
  if (!list) return <div className="legion-skel" aria-hidden="true"><span /></div>;
  const pz = list[0];
  const after = new Chess(pz.fen);
  for (const m of pz.line) after.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
  const begin = () => {
    if (!beaten) {
      if (tries <= 0) return;
      spendBossTry("alesia");
      setTries(bossTriesLeft("alesia"));
    }
    setPhase("combo");
  };
  if (phase === "game")
    return (
      <>
        <p className="status">Part 2 · the ring is broken. Now win it: checkmate the Miles bot within 40 moves.</p>
        <BossPlay id="alesia" fen={after.fen()} side={after.turn() === "w" ? "b" : "w"} winText="The ring is broken. Gallia is yours." drawText="A draw doesn't break the ring." limit={40} bot={BEGINNERS[1]} free autostart onRetry={() => setPhase("ready")} onChange={onChange} />
      </>
    );
  if (phase === "combo")
    return (
      <>
        <p className="status">Part 1 · find the combination.</p>
        <TrainingBoard pz={pz} packName="Skewer" onFinished={(byPlayer) => setPhase(byPlayer ? "game" : "missed")} />
      </>
    );
  return (
    <div className="lesson boss">
      <p className="status">
        {phase === "missed"
          ? "The answer was shown: this try is over."
          : beaten
            ? "Beaten. Replay it any time."
            : tries > 0
              ? `Two parts: the combination, then the win. ${tries} of 3 tries left today.`
              : "No tries left today. Come back tomorrow."}
      </p>
      <button type="button" className="btn btn--primary" onClick={begin} disabled={!beaten && tries <= 0}>
        <span>{beaten ? "Replay the boss" : phase === "missed" ? "Try again" : "Start the boss"}</span> <span aria-hidden="true">→</span>
      </button>
    </div>
  );
}
