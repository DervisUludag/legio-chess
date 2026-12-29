// Player avatars (Astra's set, design-lab/astra-avatars/; src/lib/avatars.ts): the portrait under the recolourable
// ring (inline, so CSS colour tints it: Army A red, Army B blue; no ring = neutral), and the "Change avatar" sheet
// (unlocked grid, locked ones greyed with a lock and the unlock condition, the Aquilifer row, a gold check on the
// chosen one).
import { useEffect, useRef } from "react";
import { IconBtn } from "./Icon";
import { useXp } from "../lib/xp";
import { isAquilifer } from "../lib/progress";
import { AVATARS, avatarDef, avatarName, avatarSrc, isUnlocked, markAvatarsSeen, setAvatar, unlockedCount, unlockText, useMyAvatar, type AvatarDef } from "../lib/avatars";

type Ring = "a" | "b" | null;

/** One portrait. size in CSS px; label = an accessible name (else decorative). */
export function Avatar({ id, size = 40, ring = null, label, className = "" }: { id?: string | null; size?: number; ring?: Ring; label?: string; className?: string }) {
  return (
    <span
      className={`avatar${ring ? ` avatar--${ring}` : ""}${className ? ` ${className}` : ""}`}
      style={{ width: size, height: size }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <img src={avatarSrc(id, size > 64)} alt="" width={size} height={size} draggable={false} />
      {ring ? (
        <svg className="avatar__ring" viewBox="0 0 256 256" fill="none" aria-hidden="true" focusable="false">
          <circle cx="128" cy="128" r="118" stroke="currentColor" strokeWidth="10" />
          <path d="M14 112A115 115 0 0 1 208 45" stroke="white" strokeOpacity=".32" strokeWidth="2" />
          <path d="M26 194A122 122 0 0 0 243 168" stroke="black" strokeOpacity=".35" strokeWidth="2" />
        </svg>
      ) : null}
    </span>
  );
}

/** The "Change avatar" sheet. */
export function AvatarPicker({ onClose }: { onClose: () => void }) {
  const { xp } = useXp();
  const aq = isAquilifer();
  const mine = useMyAvatar();
  const chosen = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    markAvatarsSeen(unlockedCount(xp, aq));
    chosen.current?.focus();
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [xp, aq, onClose]);
  const ranks = [...new Set(AVATARS.filter((a) => a.rankIndex >= 0).map((a) => a.rank))];
  const tile = (a: AvatarDef) => {
    const open = isUnlocked(a.id, xp, aq);
    const on = mine === a.id;
    return (
      <button
        key={a.id}
        ref={on ? chosen : undefined}
        type="button"
        role="radio"
        aria-checked={on}
        aria-disabled={!open}
        aria-label={`${avatarName(a.id)}${open ? "" : `, locked: ${unlockText(a).toLowerCase()}`}`}
        className={`av-tile${on ? " av-tile--on" : ""}${open ? "" : " av-tile--locked"}`}
        onClick={() => open && setAvatar(a.id)}
      >
        <span className="av-tile__pic">
          <Avatar id={a.id} size={64} />
          {open ? null : (
            <span className="av-tile__lock" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="5" y="11" width="14" height="10" rx="2" />
                <path d="M8 11V8a4 4 0 0 1 8 0v3" />
              </svg>
            </span>
          )}
          {on ? (
            <span className="av-tile__check" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
          ) : null}
        </span>
        <span className="av-tile__name">{a.rankIndex < 0 ? "Eagle-bearer" : a.label}</span>
        {open ? null : <span className="av-tile__need">{a.rankIndex < 0 ? "All 50 March stops" : `Unlock at ${a.rank}`}</span>}
      </button>
    );
  };
  return (
    <div className="modal modal--sheet av-modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal__body av-picker" role="dialog" aria-modal="true" aria-labelledby="av-h">
        <div className="modal__head">
          <h2 id="av-h">Choose an avatar</h2>
          <IconBtn icon="close" label="Close" onClick={onClose} className="ibtn--plain" />
        </div>
        <p className="dim av-picker__lead">
          Each rank opens three portraits; earlier ones stay. Your friends see it next to your name. Now: <b>{avatarName(mine)}</b>.
        </p>
        <div className="av-groups" role="radiogroup" aria-labelledby="av-h">
          {ranks.map((r) => (
            <section key={r} className="av-group" aria-label={r}>
              <h3 className="lab av-group__h">{r}</h3>
              <div className="av-row">{AVATARS.filter((a) => a.rank === r).map(tile)}</div>
            </section>
          ))}
          <section className="av-group av-group--title" aria-label="Aquilifer">
            <h3 className="lab av-group__h">Aquilifer</h3>
            <div className="av-row av-row--title">
              {tile(avatarDef("aquilifer"))}
              <p className="dim av-group__note">{aq ? "The eagle-bearer: all 50 stops of Signifer's March." : "Complete all 50 March stops."}</p>
            </div>
          </section>
        </div>
        <button type="button" className="btn btn--primary" onClick={onClose}>
          <span>Done</span>
        </button>
      </div>
    </div>
  );
}
