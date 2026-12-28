// Chapter I's map (Astra, design-lab/astra-march/, the historically fixed Italia): a 390 × 1400 portrait scroll from
// Rome up the via to the Alpine fort. Ten medallions on Astra's stop centres (route.json), each a native button in
// its state (locked / next / done / boss); the signifer stands above the current stop and walks the via to the next
// one after a pass (getPointAtLength, smoothstep, four poses every 100 ms); the mist covers the road ahead and moves
// up with him; a fade hides II · Gallia until the Alpine Pass is beaten, then lifts and the unlock card shows once.
// Reduced motion: no walk, no wipe, no auto-pan easing, no pulse (the final state at once).
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ROMAN } from "./Ui";
import type { Lesson, LessonState } from "../lib/progress";

const W = 390;
const H = 1400;
const BASE = "/march/italia/";
/** Astra's stop centres and distances along the via (route.json), stop 1 at the bottom. */
const ROUTE = [
  { x: 134, y: 1239, len: 0 },
  { x: 269, y: 1118, len: 196.448 },
  { x: 139, y: 995, len: 387.795 },
  { x: 264, y: 875, len: 572.634 },
  { x: 115, y: 751, len: 781.069 },
  { x: 248, y: 638, len: 968.465 },
  { x: 105, y: 503, len: 1172.963 },
  { x: 253, y: 392, len: 1372.056 },
  { x: 95, y: 287, len: 1573.613 },
  { x: 199, y: 178, len: 1737.137 },
];
const VIA =
  "M134,1239C135,1177,274,1200 269,1118C262,1057,141,1079 139,995C136,934,261,945 264,875C260,802,119,832 115,751C109,688,247,699 248,638C249,587,109,562 105,503C101,447,253,463 253,392C250,334,101,350 95,287C89,224,203,242 199,178";
const REST = 32; // the walker stands this far above the stop centre (tapering to 0 while walking)
const SEEN = "legio.marchSeen"; // the stop the walker last stood on (so a pass animates the walk once)
const UNLOCK_SEEN = "legio.marchUnlock2";
const pct = (v: number, of: number) => `${(v / of) * 100}%`;
const smooth = (t: number) => t * t * (3 - 2 * t);
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type StopView = { l: Lesson; state: LessonState; stitches: number };

export function ItaliaMap({ stops, onOpen, onLocked, onEnterNext }: { stops: StopView[]; onOpen: (l: Lesson) => void; onLocked: (l: Lesson, k: number) => void; onEnterNext: () => void }) {
  const cur = stops.findIndex((s) => s.state === "current");
  // the walker's stop: the current one, or the boss once everything is passed
  const here = cur >= 0 ? cur : stops.length - 1;
  const bossDone = stops[stops.length - 1].state === "done";
  const scroller = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [from] = useState(() => {
    const raw = localStorage.getItem(SEEN);
    const v = raw === null ? NaN : Number(raw);
    return Number.isInteger(v) && v >= 0 && v < here ? v : here;
  });
  const [walker, setWalker] = useState(() => ({ x: ROUTE[from].x, y: ROUTE[from].y - REST, frame: 0, flip: false, walking: false }));
  const [mistY, setMistY] = useState(ROUTE[from].y);
  const [unlock, setUnlock] = useState(false);
  const [lifted, setLifted] = useState(() => bossDone && localStorage.getItem(UNLOCK_SEEN) === "1");

  // open on the walker's stop (centred in the scroller)
  useLayoutEffect(() => {
    const s = scroller.current;
    const c = canvas.current;
    if (!s || !c) return;
    const y = (ROUTE[from].y / H) * c.offsetHeight;
    s.scrollTop = Math.max(0, y - s.clientHeight / 2);
  }, [from]);

  // the walk from the last seen stop to the current one, once per pass
  useEffect(() => {
    localStorage.setItem(SEEN, String(here));
    if (from === here) return;
    const p = path.current;
    if (!p || reduced()) {
      setWalker({ x: ROUTE[here].x, y: ROUTE[here].y - REST, frame: 0, flip: false, walking: false });
      setMistY(ROUTE[here].y);
      return;
    }
    const a = ROUTE[from].len;
    const b = ROUTE[here].len;
    const dur = 1200 * Math.max(1, here - from) ** 0.6;
    const t0 = performance.now();
    let raf = 0;
    let lastX = ROUTE[from].x;
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / dur);
      const d = a + (b - a) * smooth(t);
      const pt = p.getPointAtLength(d);
      const lift = REST * Math.abs(1 - 2 * smooth(t)) ** 3; // tapers to 0 mid-walk, back up on arrival
      const flip = pt.x < lastX - 0.01;
      lastX = pt.x;
      setWalker({ x: pt.x, y: pt.y - lift, frame: Math.floor((now - t0) / 100) % 4, flip, walking: t < 1 });
      setMistY(ROUTE[from].y + (ROUTE[here].y - ROUTE[from].y) * smooth(t));
      // keep him in view
      const s = scroller.current;
      const c = canvas.current;
      if (s && c) {
        const yy = (pt.y / H) * c.offsetHeight;
        if (yy < s.scrollTop + 80 || yy > s.scrollTop + s.clientHeight - 80) s.scrollTop = yy - s.clientHeight / 2;
      }
      if (t < 1) raf = requestAnimationFrame(step);
      else setWalker((w) => ({ ...w, frame: 0, flip: false, walking: false }));
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [from, here]);

  // the boss beaten: the fade over Gallia lifts, then the unlock card shows once
  useEffect(() => {
    if (!bossDone || localStorage.getItem(UNLOCK_SEEN) === "1") return;
    const t = setTimeout(() => setLifted(true), reduced() ? 0 : 300);
    const u = setTimeout(() => setUnlock(true), reduced() ? 0 : 1100);
    return () => {
      clearTimeout(t);
      clearTimeout(u);
    };
  }, [bossDone]);
  const closeUnlock = () => {
    localStorage.setItem(UNLOCK_SEEN, "1");
    setUnlock(false);
  };
  useEffect(() => {
    if (!unlock) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      localStorage.setItem(UNLOCK_SEEN, "1");
      setUnlock(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [unlock]);

  const sealOf = (k: number, st: LessonState) => `${BASE}seal-${k + 1}-${st === "done" ? "done" : st === "current" ? "next" : "locked"}.svg`;
  return (
    <div className="italia">
      <div className="italia__scroll" ref={scroller}>
        <div className={`italia__canvas${loaded ? "" : " italia__canvas--loading"}`} ref={canvas} role="group" aria-label="Chapter I, Italia: the road from Rome to the Alpine Pass">
          <img className="italia__base" src={`${BASE}base.webp`} alt="" width={780} height={2800} loading="lazy" decoding="async" onLoad={() => setLoaded(true)} />
          <svg className="italia__via" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
            <path ref={path} d={VIA} fill="none" stroke="none" />
          </svg>
          {/* the road ahead under mist (the wash ends 324 above the walker's stop, the soft edge 504 above) */}
          <div className="italia__wash" style={{ height: pct(Math.max(0, mistY - 324), H) }} aria-hidden="true" />
          <img className="italia__mist" src={`${BASE}mist.webp`} alt="" aria-hidden="true" style={{ top: pct(mistY - 504, H), height: pct(600, H) }} />
          <div className={`italia__gallia${lifted ? " italia__gallia--lifted" : ""}`} aria-hidden="true">
            <span>II · GALLIA</span>
          </div>
          <p className="italia__cartouche" aria-hidden="true">
            I · ITALIA
          </p>
          {stops.map((s, k) => {
            const p = ROUTE[k];
            const boss = Boolean(s.l.boss);
            const left = p.x > W / 2;
            return (
              <div key={s.l.id} className={`italia__stop italia__stop--${s.state}${boss ? " italia__stop--boss" : ""}`} style={{ left: pct(p.x, W), top: pct(p.y, H) }}>
                <button
                  type="button"
                  className="italia__seal"
                  onClick={() => (s.state === "locked" ? onLocked(s.l, k) : onOpen(s.l))}
                  aria-label={`${ROMAN[k]} ${s.l.stop}${boss ? " (boss)" : ""}: ${s.state === "done" ? "done" : s.state === "current" ? "current stop" : "locked"}, ${s.stitches} of ${s.l.max} stitches`}
                >
                  <img src={sealOf(k, s.state)} alt="" draggable={false} />
                </button>
                <span className={`italia__plate italia__plate--${left ? "left" : "right"}`} aria-hidden="true">
                  {s.l.stop}
                </span>
              </div>
            );
          })}
          <img
            className={`italia__walker${walker.walking ? " italia__walker--walking" : ""}`}
            src={`${BASE}signifer-${walker.frame}.svg`}
            alt=""
            aria-hidden="true"
            style={{ left: pct(walker.x - 32, W), top: pct(walker.y - 86, H), transform: walker.flip ? "scaleX(-1)" : undefined }}
          />
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {walker.walking ? "" : cur >= 0 ? `The signifer stands at ${ROMAN[here]}, ${stops[here].l.stop}.` : ""}
      </p>
      {unlock ? (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="unlock-title" onClick={(e) => e.target === e.currentTarget && closeUnlock()}>
          <div className="unlock-card">
            <img src={`${BASE}unlock.svg`} alt="" width={340} height={422} />
            <h2 id="unlock-title" className="sr-only">
              Chapter unlocked: II Gallia. Italia complete, 10 of 10 stops.
            </h2>
            <button
              type="button"
              className="unlock-card__go"
              autoFocus
              onClick={() => {
                closeUnlock();
                onEnterNext();
              }}
            >
              <span className="sr-only">Enter Gallia</span>
            </button>
            <button type="button" className="unlock-card__close" onClick={closeUnlock} aria-label="Close">
              ×
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
