// The waving cloth (wave v2, src/lib/clothGL.ts, Astra's layers) for one Vexilla banner: a WebGL canvas in place of
// the still picture layers, under the DOM text. Only with "Animated banners" on, motion allowed and WebGL available;
// paused while off screen or the tab is hidden; rebuilt when the banner changes size. The still layers stay until the
// first frame is drawn, then cross-fade out (fully hidden: no second outline under the moving cloth).
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { loadManifest, loadSide, startCloth, webglOk } from "../lib/clothGL";
import { useWave } from "../lib/motion";

const MARGIN = 14; // CSS px of room around the picture for the sway

const reduceQuery = typeof window !== "undefined" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
const useReducedMotion = () =>
  useSyncExternalStore(
    (f) => {
      reduceQuery?.addEventListener("change", f);
      return () => reduceQuery?.removeEventListener("change", f);
    },
    () => Boolean(reduceQuery?.matches),
  );

let glOk: boolean | null = null;
/** Checked once per page. */
const glAvailable = () => (glOk ??= typeof document !== "undefined" && webglOk());
type Running = NonNullable<ReturnType<typeof startCloth>>;
/** For tests and films: every live cloth (frame(t) draws one exact frame). */
const live = new Set<Running>();
if (typeof window !== "undefined") (window as unknown as { __cloth?: Set<Running> }).__cloth = live;

export function ClothLayer({ i, host }: { i: 0 | 1; host: React.RefObject<HTMLDivElement | null> }) {
  const wave = useWave();
  const reduce = useReducedMotion();
  const on = wave && !reduce && glAvailable();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  // the banner's size (rebuild the cloth when it changes)
  useEffect(() => {
    const el = host.current;
    if (!on || !el) return;
    const ro = new ResizeObserver(([e]) => {
      const w = Math.round(e.contentRect.width);
      const h = Math.round(e.contentRect.height);
      setSize((s) => (s && s.w === w && s.h === h ? s : { w, h }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [on, host]);

  useEffect(() => {
    const el = host.current;
    const cv = canvas.current;
    if (!on || !el || !cv || !size || !size.w) return;
    let cloth: Running | null = null;
    let gone = false;
    let seen = true;
    const sync = () => {
      if (!cloth) return;
      if (seen && !document.hidden) cloth.play();
      else cloth.pause();
    };
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      sync();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    // a lost context (GPU reset, too many contexts): back to the still banner
    const lost = (e: Event) => {
      e.preventDefault();
      delete el.dataset.gl;
    };
    cv.addEventListener("webglcontextlost", lost);
    // the state is kept on the banner (data-cloth) for QA: loading, running or failed:<why>
    el.dataset.cloth = "loading";
    Promise.all([loadManifest(), loadSide(i ? "blue" : "red")])
      .then(([man, pics]) => {
        if (gone) return;
        cloth = startCloth(cv, man, i ? "blue" : "red", pics, { w: size.w, h: size.h, margin: MARGIN });
        if (!cloth) {
          el.dataset.cloth = "failed:no-context";
          return;
        }
        el.dataset.cloth = "running";
        live.add(cloth);
        // the first complete frame is drawn: cross-fade the still layers out and the canvas in
        // a data attribute, not a class: React rewrites className when the pick state changes
        requestAnimationFrame(() => {
          if (!gone) el.dataset.gl = "";
        });
        sync();
      })
      .catch((e: unknown) => {
        el.dataset.cloth = `failed:${String((e as Error)?.message ?? e).slice(0, 60)}`;
      });
    return () => {
      gone = true;
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      cv.removeEventListener("webglcontextlost", lost);
      delete el.dataset.gl;
      if (cloth) {
        live.delete(cloth);
        cloth.dispose();
      }
    };
  }, [on, size, i, host]);

  if (!on) return null;
  return <canvas ref={canvas} className="vex__cloth" style={{ left: -MARGIN, top: -MARGIN }} aria-hidden="true" />;
}
