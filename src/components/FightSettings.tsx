// Fight settings shared by the editor and the battle screen: the quick bar of three chips (number of games,
// engine strength or exact depth, watch speed), always visible above Watch the fight. Each chip shows its value;
// a tap opens a small popover under the bar with the choices, a choice saves at once and closes it (Derviş,
// 27 Dec 2026: the settings in the open, one tap). Values live in src/lib/fight.ts.
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./Icon";
import type { IconId } from "../lib/icons";
import { DEPTHS, SIM_SPEEDS, WATCH_SPEEDS } from "../lib/engine";
import { GAME_COUNTS, setFight, speedLabel, useFight, type Fight, type SpeedId } from "../lib/fight";

type Which = "count" | "speed" | "watch";

/** Three chips + their popover. Without value/onChange it reads and writes the fight store. */
export function QuickBar({ value, onChange }: { value?: Fight; onChange?: (patch: Partial<Fight>) => void }) {
  const stored = useFight();
  const f = value ?? stored;
  const change = onChange ?? setFight;
  const [open, setOpen] = useState<Which | null>(null);
  const bar = useRef<HTMLDivElement>(null);
  const uid = useId();
  const chipOf = (id: Which) => document.getElementById(`${uid}-${id}`);
  const [caret, setCaret] = useState(0);

  useEffect(() => {
    if (!open) return;
    const chip = document.getElementById(`${uid}-${open}`);
    const box = bar.current;
    if (chip && box) setCaret(chip.offsetLeft + chip.offsetWidth / 2);
    box?.querySelector<HTMLElement>(".quick-pop [aria-checked=true]")?.focus();
    const close = (back = true) => {
      setOpen(null);
      if (back) chip?.focus();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const onDown = (e: PointerEvent) => !box?.contains(e.target as Node) && close(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open, uid]);

  const pick = (patch: Partial<Fight>, keepOpen = false) => {
    change(patch);
    if (!keepOpen) {
      const chip = open ? chipOf(open) : null;
      setOpen(null);
      chip?.focus();
    }
  };
  const strength = f.speed === "depth" ? `Depth ${f.depth}` : SIM_SPEEDS.find((s) => s.id === f.speed)!.label;
  const chip = (id: Which, glyph: IconId, text: string, label: string) => (
    <button
      id={`${uid}-${id}`}
      type="button"
      className={`quick-chip${open === id ? " quick-chip--open" : ""}`}
      aria-haspopup="true"
      aria-expanded={open === id}
      aria-controls={open === id ? `${uid}-pop` : undefined}
      aria-label={label}
      onClick={() => setOpen(open === id ? null : id)}
    >
      <Icon id={glyph} />
      <span>{text}</span>
    </button>
  );
  const opt = <T extends string | number>(group: string, items: { id: T; label: string }[], cur: T, onPick: (v: T) => void) => (
    <div className="quick-opts" role="radiogroup" aria-label={group}>
      {items.map((o) => (
        <button key={String(o.id)} type="button" role="radio" aria-checked={o.id === cur} className={o.id === cur ? "on" : ""} onClick={() => onPick(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );

  return (
    <div className="quick" ref={bar}>
      <div className="quick-bar" role="group" aria-label="Fight settings">
        {chip("count", "tab-battle", `${f.count} games`, `Number of games: ${f.count}. Change`)}
        {chip("speed", "speed-fast", strength, `Engine strength: ${speedLabel(f)}. Change`)}
        {chip("watch", "fast-forward-x4", `${f.watch / 1000} s`, `Watch speed: ${f.watch / 1000} s between moves. Change`)}
      </div>
      {open ? (
        <div className="quick-pop" id={`${uid}-pop`} style={{ ["--caret" as string]: `${caret}px` }}>
          {open === "count" ? (
            <>
              <span className="field-label">Number of games · colours swap every game</span>
              {opt("Number of games", GAME_COUNTS.map((n) => ({ id: n as number, label: String(n) })), f.count, (count) => pick({ count }))}
            </>
          ) : open === "speed" ? (
            <>
              <span className="field-label">Engine strength · how hard each side thinks per move</span>
              {opt(
                "Engine strength",
                [...SIM_SPEEDS.map((s) => ({ id: s.id as SpeedId, label: s.label })), { id: "depth" as SpeedId, label: "Depth…" }],
                f.speed,
                (speed) => pick({ speed }, speed === "depth"),
              )}
              {f.speed === "depth" ? (
                <>
                  <span className="field-label">Exact depth (plies)</span>
                  {opt("Exact depth (plies)", DEPTHS.map((d) => ({ id: d as number, label: String(d) })), f.depth, (depth) => pick({ depth }))}
                  <p className="dim">20 and 22 are near full strength but can take several seconds per move on a phone.</p>
                </>
              ) : null}
            </>
          ) : (
            <>
              <span className="field-label">Watch speed · time between the moves you see</span>
              {opt("Watch speed", WATCH_SPEEDS.map((w) => ({ id: w as number, label: `${w / 1000} s` })), f.watch, (watch) => pick({ watch }))}
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
