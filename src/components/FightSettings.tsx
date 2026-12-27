// Fight settings shared by the editor and the battle screen: the controls (number of games, engine
// strength or exact depth, watch speed, the engine note), the "⚙ Options · 2 games · fast · 0.25 s ›"
// row and the bottom sheet the row opens (editor). Values live in src/lib/fight.ts.
import { useEffect, useRef, useState } from "react";
import { EngineInfo } from "./EngineInfo";
import { Icon, IconBtn } from "./Icon";
import { Seg } from "./Ui";
import { DEPTHS, SIM_SPEEDS, WATCH_SPEEDS } from "../lib/engine";
import { fightSummary, GAME_COUNTS, setFight, useFight, type Fight, type SpeedId } from "../lib/fight";

export function FightControls({ value, onChange }: { value: Fight; onChange: (patch: Partial<Fight>) => void }) {
  return (
    <div className="panel sim-settings">
      <span className="field-label">Number of games · colours swap every game</span>
      <Seg label="Number of games" value={value.count} onChange={(count) => onChange({ count })} options={GAME_COUNTS.map((n) => ({ id: n, label: String(n) }))} />
      <span className="field-label">Engine strength · how hard each side thinks per move</span>
      <Seg
        label="Engine strength"
        value={value.speed}
        onChange={(speed) => onChange({ speed })}
        options={[...SIM_SPEEDS.map((sp) => ({ id: sp.id as SpeedId, label: sp.label })), { id: "depth" as SpeedId, label: "Depth…" }]}
      />
      {value.speed === "depth" ? (
        <>
          <Seg label="Exact depth (plies)" value={value.depth} onChange={(depth) => onChange({ depth })} options={DEPTHS.map((d) => ({ id: d, label: String(d) }))} />
          <p className="dim">Exact depth per move. 20 and 22 are near full strength but can take several seconds per move on a phone.</p>
        </>
      ) : null}
      <span className="field-label">Watch speed · time between the moves you see</span>
      <Seg label="Watch speed" value={value.watch} onChange={(watch) => onChange({ watch })} options={WATCH_SPEEDS.map((w) => ({ id: w, label: `${w / 1000} s` }))} />
      <EngineInfo />
    </div>
  );
}

/** The editor's settings row: shows the live summary and opens the settings sheet. */
export function FightRow() {
  const fight = useFight();
  const [open, setOpen] = useState(false);
  const row = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={row}
        type="button"
        className="fight-row"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="fight-sheet"
        aria-label={`Fight settings: ${fightSummary(fight)}`}
        onClick={() => setOpen(true)}
      >
        <Icon id="options" />
        <span>
          <b>Options</b> <span className="dim">· {fightSummary(fight)}</span>
        </span>
        <span className="fight-row__go" aria-hidden="true">
          ›
        </span>
      </button>
      {open ? (
        <FightSheet
          onClose={() => {
            setOpen(false);
            row.current?.focus();
          }}
        />
      ) : null}
    </>
  );
}

function FightSheet({ onClose }: { onClose: () => void }) {
  const fight = useFight();
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = body.current;
    el?.querySelector<HTMLElement>("[role=radio][aria-checked=true], button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab" || !el) return;
      // focus trap: Tab and Shift+Tab stay inside the sheet
      const f = [...el.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], [tabindex]:not([tabindex='-1'])")].filter((x) => x.offsetParent);
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="modal modal--sheet" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal__body fight-sheet" id="fight-sheet" role="dialog" aria-modal="true" aria-labelledby="fight-sheet-title" ref={body}>
        <div className="modal__head">
          <h2 id="fight-sheet-title">Fight settings</h2>
          <IconBtn icon="close" label="Close the fight settings" onClick={onClose} className="ibtn--plain" />
        </div>
        <FightControls value={fight} onChange={setFight} />
        <button type="button" className="btn btn--sm" onClick={onClose}>
          Done · {fightSummary(fight)}
        </button>
      </div>
    </div>
  );
}
