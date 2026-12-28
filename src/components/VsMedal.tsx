// The VS medallion between the banners, in motion (Astra, design-lab/astra-vs/; Derviş approved all five, 28 Dec 2026):
//   A idle     the outer ring turns (20 s a turn), a glint sweeps every 7 s: Home, the editor, the result
//   D tension  a faint shimmer travels between the banners through the coin: Home while nothing is picked
//   B pick     a pick flips the coin to that army's face and back to VS, with a small spark burst (Home)
//   C start    one heartbeat and a soft ring when the fight starts (Home and the editor); the caller waits ≤ 280 ms
//   E result   the coin turns to the winner's face (the split face for a draw) and stays, with a glow
// Transforms and opacity only; the motion runs only with html[data-wave] ("Animated banners & medallion") and
// prefers-reduced-motion: no-preference, pauses off screen and while the tab is hidden. Static fallbacks: the VS face,
// and on a result the winner's face at once. Decorative (aria-hidden); the banners keep the input. Layers that only
// one moment needs (the backs, the sparks, the pulse, the halo, the shimmer) load when that moment comes.
import { useEffect, useRef, useState } from "react";
import { vsMotion } from "../lib/motion";

const L = "/vs/";
export type VsResult = "A" | "B" | "draw";


type Props = {
  /** Home's guess: a change flips the coin (B); none yet = the tension shimmer (D) when `waiting` is set. */
  pick?: "A" | "B" | null;
  /** D only where a pick is expected (Home). */
  waiting?: boolean;
  /** Bump to play the fight-start heartbeat (C) once. */
  start?: number;
  /** The result screen (E): the winner's face, or the split face for a draw. */
  result?: VsResult;
};

export function VsMedal({ pick = null, waiting = false, start = 0, result }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [flip, setFlip] = useState<"A" | "B" | null>(null);
  const [beat, setBeat] = useState(false);
  const [last, setLast] = useState(pick);
  const [lastStart, setLastStart] = useState(start);
  // B: a new pick (not the one restored on mount) plays one flip. Set during render (derived state), so the DOM
  // never passes through an in-between state; the timer ends it.
  if (pick !== last) {
    setLast(pick);
    setFlip(pick && vsMotion() ? pick : null);
  }
  useEffect(() => {
    if (!flip) return;
    const t = setTimeout(() => setFlip(null), 820);
    return () => clearTimeout(t);
  }, [flip, last]);
  // C: once per bump (derived during render as for B)
  if (start !== lastStart) {
    setLastStart(start);
    setBeat(vsMotion());
  }
  useEffect(() => {
    if (!beat) return;
    const t = setTimeout(() => setBeat(false), 820);
    return () => clearTimeout(t);
  }, [beat, lastStart]);
  // the pick's backs and sparks: fetched once the page is idle, so the first flip never shows a blank face
  useEffect(() => {
    if (!waiting || result) return;
    const t = setTimeout(() => ["red", "blue", "spark", "mote", "pulse", "shimmer"].forEach((n) => (new Image().src = `${L}${n}.webp`)), 1200);
    return () => clearTimeout(t);
  }, [waiting, result]);
  // pause off screen
  useEffect(() => {
    const el = host.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) delete el.dataset.off;
      else el.dataset.off = "";
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const back = result ? (result === "draw" ? "draw" : result === "A" ? "red" : "blue") : flip === "B" ? "blue" : flip ? "red" : null;
  const cls = [
    "vs-medal",
    "vs-die",
    result ? `is-result is-${back}` : "is-idle",
    !result && waiting && !pick ? "is-waiting" : "",
    flip ? "is-picking" : "",
    flip === "B" ? "is-blue" : "",
    beat ? "is-starting" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const img = (n: string, c = `vs-${n}`) => <img className={c} src={`${L}${n}.webp`} alt="" draggable={false} />;
  return (
    <div className={cls} ref={host} aria-hidden="true" data-state={result ? `result-${result}` : flip ? `pick-${flip}` : beat ? "start" : waiting && !pick ? "waiting" : "idle"}>
      <div className="vs-body">
        {img("shadow")}
        {result ? img("halo") : null}
        {beat ? img("pulse") : null}
        <div className="vs-flip">
          {img("edge")}
          <div className="vs-front">
            {img("vs", "vs-face")}
            {img("ring")}
            {img("light")}
            <div className="vs-mask">
              <img className="vs-sweep" src={`${L}glint.webp`} alt="" draggable={false} />
              {waiting && !pick && !result ? <img className="vs-cross" src={`${L}glint.webp`} alt="" draggable={false} /> : null}
            </div>
          </div>
          {back ? (
            <div className="vs-back">
              {img(back, "vs-face")}
              {img("ring")}
              {img("light")}
            </div>
          ) : null}
        </div>
      </div>
      {waiting && !pick && !result ? img("shimmer", "vs-ray") : null}
      {flip ? (
        <div className="vs-burst">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <img key={i} className="vs-spark" src={`${L}${i === 1 || i === 4 || i === 7 ? "spark" : "mote"}.webp`} alt="" draggable={false} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
