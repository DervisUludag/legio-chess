import { useEffect, useRef, useState } from "react";
import { Logo } from "./Ui";
import { IconBtn } from "./Icon";
import { CHANNEL } from "../lib/links";
import { signOutCloud, useCloud } from "../lib/cloud";
import { useSocial } from "../lib/social";
import { RANKS, rankImg, rankProgress, useXp } from "../lib/xp";

export type NavTarget = "home" | "build" | "play" | "learn" | "puzzles" | "friends";
type Props = { open: boolean; current: string; onClose: () => void; onNav: (t: NavTarget) => void; onSettings: (section: string | null) => void; onIcons: () => void };

const TABS: { id: NavTarget; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "build", label: "Battle" },
  { id: "play", label: "Play" },
  { id: "learn", label: "Learn" },
];

/**
 * Side drawer (menu button, top left): the four tab destinations (current one in gold), then
 * Signifer's March and Puzzles, settings, themes, pieces, credits and source, the channel, and
 * the place where future add-ons live (Watch), so the tab bar stays at four tabs.
 */
export function Drawer({ open, current, onClose, onNav, onSettings, onIcons }: Props) {
  const { xp } = useXp();
  const cloud = useCloud();
  const { i } = rankProgress(xp);
  const panel = useRef<HTMLDivElement>(null);
  const { connected } = useSocial();
  const [toast, setToast] = useState("");
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);
  const p = cloud.profile;
  const shownName = p?.username ?? (cloud.email ? cloud.email.split("@")[0] : "your account");
  // a Pages preview has no Worker, so the save server never answers: say why sign-in is missing
  const preview = cloud.status === "off" && /\.pages\.dev$/.test(location.hostname);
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
          <IconBtn icon="close" label="Close the menu" onClick={onClose} className="ibtn--plain" />
          <span className="drawer__brand">
            <span className="word-legio">Legio</span> <span className="word-chess">Chess</span>
          </span>
          <img className="drawer__coin" src={rankImg(i)} alt="" />
          <Logo />
        </div>
        <div className="drawer__rank">
          <img src={rankImg(i)} alt="" />
          <span>
            <b>{RANKS[i].name}</b>
            <span className="dim">{xp.toLocaleString("en-US")} XP</span>
          </span>
        </div>
        <div className="drawer__toast" role="status" aria-live="polite">
          {toast ? <p className="verdict verdict--ok">{toast}</p> : null}
        </div>
        {cloud.status === "signed-in" ? (
          <div className="drawer__account">
            <p className="drawer__acct-name">
              <span className={`dot${connected ? " dot--on" : ""}`} aria-hidden="true" />
              <span>
                Signed in as <b>{shownName}</b>
                {connected ? <span className="sr-only"> (online)</span> : null}
              </span>
            </p>
            <span className="drawer__acct-acts">
              {!p?.username ? (
                <button type="button" className="link link--inline" onClick={() => onNav("friends")} tabIndex={open ? 0 : -1}>
                  Choose a username
                </button>
              ) : null}
              <button
                type="button"
                className="btn btn--sm"
                tabIndex={open ? 0 : -1}
                onClick={async () => {
                  await signOutCloud();
                  setToast("Signed out · your progress stays on this device");
                }}
              >
                Sign out
              </button>
            </span>
          </div>
        ) : cloud.status === "off" || cloud.status === "loading" ? (
          preview ? <p className="drawer__account drawer__account--note dim">Preview build: sign-in is off here.</p> : null
        ) : (
          <button type="button" className="drawer__account drawer__account--out" onClick={() => onSettings("account")} tabIndex={open ? 0 : -1}>
            <b>Sign in</b> <em>save your progress</em>
          </button>
        )}
        <nav className="drawer__list" aria-label="More">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`drawer__tab${current === t.id ? " drawer__tab--on" : ""}`}
              aria-current={current === t.id ? "page" : undefined}
              onClick={() => onNav(t.id)}
              tabIndex={open ? 0 : -1}
            >
              {t.label}
            </button>
          ))}
          <span className="drawer__rule" aria-hidden="true" />
          <button type="button" className={current === "learn" ? "drawer__item--on" : ""} onClick={() => onNav("learn")} tabIndex={open ? 0 : -1}>
            Signifer's March <em>6 stops</em>
          </button>
          <button type="button" className={current === "puzzles" ? "drawer__item--on" : ""} onClick={() => onNav("puzzles")} tabIndex={open ? 0 : -1}>
            Puzzles <em>Daily Puzzle</em>
          </button>
          {cloud.status !== "off" ? (
            <button type="button" className={current === "friends" ? "drawer__item--on" : ""} onClick={() => onNav("friends")} tabIndex={open ? 0 : -1}>
              Friends <em>Invite · this week</em>
            </button>
          ) : null}
          <button type="button" onClick={() => onSettings("themes")} tabIndex={open ? 0 : -1}>
            Themes
          </button>
          <button type="button" onClick={() => onSettings("pieces")} tabIndex={open ? 0 : -1}>
            Pieces
          </button>
          <button type="button" onClick={() => onSettings(null)} tabIndex={open ? 0 : -1}>
            Settings
          </button>
          <button type="button" className={current === "icons" ? "drawer__item--on" : ""} onClick={onIcons} tabIndex={open ? 0 : -1}>
            Icon guide <em>What each button means</em>
          </button>
          <button type="button" onClick={() => onSettings("credits")} tabIndex={open ? 0 : -1}>
            Credits &amp; source
          </button>
          {CHANNEL.url ? (
            <a href={CHANNEL.url} target="_blank" rel="noreferrer" tabIndex={open ? 0 : -1}>
              ▶ Watch the shorts <em>YouTube</em>
            </a>
          ) : null}
          {CHANNEL.tiktok ? (
            <a href={CHANNEL.tiktok} target="_blank" rel="noreferrer" tabIndex={open ? 0 : -1}>
              ▶ Watch the shorts <em>TikTok</em>
            </a>
          ) : null}
          <span className="drawer__sep">Coming soon</span>
          <span className="drawer__soon">
            Watch <em>Coming soon</em>
          </span>
        </nav>
      </div>
    </div>
  );
}
