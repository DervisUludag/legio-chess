import { useEffect, useRef } from "react";
import { Logo } from "./Ui";
import { CHANNEL } from "../lib/links";
import { RANKS, rankImg, rankProgress, useXp } from "../lib/xp";

type Props = { open: boolean; onClose: () => void; onSettings: (section: string | null) => void; onPuzzles: () => void };

/**
 * Side drawer (menu button, top left): settings, themes, pieces, credits and source, the channel,
 * Puzzles (Seven Lamps), and the place where future add-ons live (Watch), so the tab bar stays at four tabs.
 */
export function Drawer({ open, onClose, onSettings, onPuzzles }: Props) {
  const { xp } = useXp();
  const { i } = rankProgress(xp);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLElement>("button, a")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <div className={`drawer${open ? " drawer--open" : ""}`} aria-hidden={!open}>
      <div className="drawer__scrim" onClick={onClose} />
      <div className="drawer__panel" id="drawer" role="dialog" aria-modal="true" aria-label="Menu" ref={panel}>
        <div className="drawer__head">
          <Logo />
          <span className="drawer__brand">
            <span className="word-legio">Legio</span> <span className="word-chess">Chess</span>
          </span>
          <button type="button" className="iconbtn" onClick={onClose} aria-label="Close the menu">
            ×
          </button>
        </div>
        <div className="drawer__rank">
          <img src={rankImg(i)} alt="" />
          <span>
            <b>{RANKS[i].name}</b>
            <span className="dim">{xp.toLocaleString("en-US")} XP</span>
          </span>
        </div>
        <nav className="drawer__list" aria-label="More">
          <button type="button" onClick={onPuzzles} tabIndex={open ? 0 : -1}>
            Puzzles <em>Seven Lamps</em>
          </button>
          <button type="button" onClick={() => onSettings("themes")} tabIndex={open ? 0 : -1}>
            Themes
          </button>
          <button type="button" onClick={() => onSettings("pieces")} tabIndex={open ? 0 : -1}>
            Pieces
          </button>
          <button type="button" onClick={() => onSettings(null)} tabIndex={open ? 0 : -1}>
            Settings
          </button>
          <button type="button" onClick={() => onSettings("credits")} tabIndex={open ? 0 : -1}>
            Credits &amp; source
          </button>
          {CHANNEL.url ? (
            <a href={CHANNEL.url} target="_blank" rel="noreferrer" tabIndex={open ? 0 : -1}>
              ▶ Watch the shorts
            </a>
          ) : (
            <span className="drawer__soon">
              ▶ Watch the shorts <em>Link coming soon</em>
            </span>
          )}
          <span className="drawer__sep">Coming soon</span>
          <span className="drawer__soon">
            Watch <em>Coming soon</em>
          </span>
        </nav>
      </div>
    </div>
  );
}
