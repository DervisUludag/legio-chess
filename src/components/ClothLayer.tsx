// The waving cloth (wave v2, src/lib/clothGL.ts, Astra's layers) for one Vexilla banner: a WebGL canvas in place of
// the still picture layers, under the DOM text. Only with "Animated banners" on, motion allowed and WebGL available;
// paused while off screen or the tab is hidden; rebuilt when the banner changes size. The still layers stay until the
// first frame is drawn, then cross-fade out (fully hidden: no second outline under the moving cloth).
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { loadManifest, loadSide, ROOM_UNITS, startCloth, webglOk } from "../lib/clothGL";
import { useWave } from "../lib/motion";

/** CSS px of canvas room around the banner: the glow's reach plus the sway (ROOM_UNITS banner units). */
const margin = (w: number) => Math.ceil((ROOM_UNITS * w) / 180);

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

/** Marks the banner element (a DOM side effect of the cloth's effect): data-cloth = state, data-gl = canvas shown. */
function mark(el: HTMLElement, key: "cloth" | "gl", value: string | null) {
  if (value === null) delete el.dataset[key];
  else el.dataset[key] = value;
}

/** The pick glow is drawn in the scene (it waves with the cloth), at the theme's strength (--vex-glow). */
function glowOf(el: Element | null): number {
  const v = parseFloat(getComputedStyle(el ?? document.documentElement).getPropertyValue("--vex-glow"));
  return Number.isFinite(v) ? v : 1;
}

export function ClothLayer({ i, host, lit }: { i: 0 | 1; host: React.RefObject<HTMLDivElement | null>; lit: boolean }) {
  const wave = useWave();
  const reduce = useReducedMotion();
  const on = wave && !reduce && glAvailable();
  const canvas = useRef<HTMLCanvasElement>(null);
  const running = useRef<Running | null>(null);
  const litRef = useRef(lit);
  useEffect(() => {
    litRef.current = lit;
    running.current?.setGlow(lit ? glowOf(host.current) : 0);
  }, [lit, host]);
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
      mark(el, "gl", null);
    };
    cv.addEventListener("webglcontextlost", lost);
    // the state is kept on the banner (data-cloth) for QA: loading, running or failed:<why>
    mark(el, "cloth", "loading");
    Promise.all([loadManifest(), loadSide(i ? "blue" : "red")])
      .then(([man, pics]) => {
        if (gone) return;
        cloth = startCloth(cv, man, i ? "blue" : "red", pics, { w: size.w, h: size.h, margin: margin(size.w) });
        if (!cloth) {
          mark(el, "cloth", "failed:no-context");
          return;
        }
        mark(el, "cloth", "running");
        running.current = cloth;
        cloth.setGlow(litRef.current ? glowOf(el) : 0, true);
        live.add(cloth);
        // the first complete frame is drawn: cross-fade the still layers out and the canvas in
        // a data attribute, not a class: React rewrites className when the pick state changes
        requestAnimationFrame(() => {
          if (!gone) mark(el, "gl", "");
        });
        sync();
      })
      .catch((e: unknown) => {
        mark(el, "cloth", `failed:${String((e as Error)?.message ?? e).slice(0, 60)}`);
      });
    return () => {
      gone = true;
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      cv.removeEventListener("webglcontextlost", lost);
      mark(el, "gl", null);
      if (cloth) {
        live.delete(cloth);
        cloth.dispose();
      }
      running.current = null;
    };
  }, [on, size, i, host]);

  if (!on) return null;
  const m = size ? margin(size.w) : 0;
  return <canvas ref={canvas} className="vex__cloth" style={{ left: -m, top: -m }} aria-hidden="true" />;
}
