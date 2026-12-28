// A small "+N XP" toast for every award (Derviş, 28 Dec 2026), from one place: lib/xp.ts tells its listeners about
// each award, so every source shows it, now and later. Awards in the same moment (0.3 s) add up into one toast ("+30 XP" for a
// stitch and its stop). Top centre, clear of the bottom toasts and the tab bar; polite live region.
import { useEffect, useRef, useState } from "react";
import { onAward } from "../lib/xp";

export function XpToast() {
  const [shown, setShown] = useState<{ xp: number; t: string; id: number } | null>(null);
  const acc = useRef<{ xp: number; t: string; at: number } | null>(null);
  useEffect(
    () =>
      onAward((t, xp) => {
        const now = Date.now();
        // the same moment only (a stitch and its stop are paid in one call): measured from the group's first award
        const prev = acc.current && now - acc.current.at < 300 ? acc.current : null;
        acc.current = { xp: (prev?.xp ?? 0) + xp, t, at: prev ? prev.at : now };
        setShown({ xp: acc.current.xp, t: acc.current.t, id: now });
      }),
    [],
  );
  useEffect(() => {
    if (!shown) return;
    const k = setTimeout(() => setShown(null), 2600);
    return () => clearTimeout(k);
  }, [shown]);
  return (
    <div className="xp-toast-region" role="status" aria-live="polite">
      {shown ? (
        <div className="xp-toast" key={shown.id}>
          <b>+{shown.xp} XP</b>
          <span>{shown.t}</span>
        </div>
      ) : null}
    </div>
  );
}
