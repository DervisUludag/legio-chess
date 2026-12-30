import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Logo } from "./Ui";
import { Avatar, AvatarPicker } from "./Avatar";
import { useNewAvatars } from "../lib/useNewAvatars";
import { avatarName, useMyAvatar } from "../lib/avatars";
import { Icon, IconBtn } from "./Icon";
import type { IconId } from "../lib/icons";
import { CHANNEL } from "../lib/links";
import { signOutCloud, useCloud } from "../lib/cloud";
import { useSocial } from "../lib/social";
import { yourMoveText } from "../lib/daily";
import { RANKS, rankImg, rankProgress, useXp } from "../lib/xp";
import { AQUILIFER, isAquilifer } from "../lib/progress";

export type NavTarget = "home" | "build" | "play" | "learn" | "march" | "puzzles" | "friends" | "xp";
type Props = {
  open: boolean;
  current: string;
  /** Learn's section, for the March / Puzzles rows */
  learnSec?: string;
  /** phones: the Menu bottom sheet (no tab rows: the tab bar has them; the four main places as tiles) */
  sheet?: boolean;
  /** Daily games waiting for your move (the badge on the Friends tile) */
  yourMove?: number;
  onClose: () => void;
  onNav: (t: NavTarget) => void;
  onSettings: (section: string | null) => void;
};

const TABS: { id: NavTarget; label: string; icon: IconId }[] = [
  { id: "home", label: "Home", icon: "tab-home" },
  { id: "build", label: "Battle", icon: "tab-battle" },
  { id: "play", label: "Play", icon: "tab-play" },
  { id: "learn", label: "Learn", icon: "tab-learn" },
];
/** A row's 24 px icon (Astra, design-lab/astra-drawer-icons; aria-hidden) and its label. */
const Row = ({ icon, children }: { icon: IconId; children: ReactNode }) => (
  <>
    <Icon id={icon} />
    <span className="drawer__label">{children}</span>
  </>
);

/**
 * Phones: the Menu sheet (the 5th tab, design pack 1, 30 Dec 2026): tiles for Friends, Puzzles, Signifer's March and
 * Settings, then the other rows; the tab bar below stays visible. Desktop: the side drawer (menu button, top right): the four tab destinations (current one in gold), then
 * Signifer's March and Puzzles, Friends, Settings (themes, pieces and the Icon guide live there), credits and source,
 * the channel, and the place where future add-ons live (Watch), so the tab bar stays at four tabs. The account row
 * is the drawer's footer, below the last item (it scrolls with the list on short screens).
 */
export function Drawer({ open, current, learnSec, sheet = false, yourMove = 0, onClose, onNav, onSettings }: Props) {
  const { xp } = useXp();
  const cloud = useCloud();
  const { i } = rankProgress(xp);
  const panel = useRef<HTMLDivElement>(null);
  const { connected } = useSocial();
  const [toast, setToast] = useState("");
  const [picking, setPicking] = useState(false);
  const av = useMyAvatar();
  const fresh = useNewAvatars();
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
    const el = panel.current;
    el?.querySelector<HTMLElement>("button, a")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      // closed: focus goes back to the Menu button, not to a hidden drawer item (Codex QA L15)
      if (el?.contains(document.activeElement)) document.querySelector<HTMLElement>(".menu-btn, .topbar__menu")?.focus({ preventScroll: true });
    };
  }, [open, onClose]);

  return (
    // closed, nothing in it can take focus (Tab no longer lands on "Close the menu" off screen: Codex QA L15)
    <div className={`drawer${sheet ? " drawer--sheet" : ""}${open ? " drawer--open" : ""}`} aria-hidden={!open} inert={!open}>
      <div className="drawer__scrim" onClick={onClose} />
      <div className="drawer__panel" id="drawer" role="dialog" aria-modal="true" aria-label="Menu" ref={panel}>
        {sheet ? <span className="drawer__grab" aria-hidden="true" /> : null}
        <div className="drawer__head">
          <IconBtn icon="close" label="Close the menu" onClick={onClose} className="ibtn--plain" />
          {sheet ? null : (
            <>
              <Logo />
              <span className="drawer__brand">
                <span className="word-legio">Legio</span> <span className="word-chess">Chess</span>
              </span>
              <img className="drawer__coin" src={rankImg(i)} alt="" />
            </>
          )}
        </div>
        <button type="button" className="drawer__rank" onClick={() => onNav("xp")} tabIndex={open ? 0 : -1} aria-label={`${RANKS[i].name}${isAquilifer() ? ` · ${AQUILIFER}` : ""}, ${xp.toLocaleString("en-US")} XP. How XP works`}>
          <img src={rankImg(i)} alt="" />
          <span>
            <b>
              {RANKS[i].name}
              {isAquilifer() ? <span className="title-aquila"> · {AQUILIFER}</span> : null}
            </b>
            <span className="dim">{xp.toLocaleString("en-US")} XP · How XP works ›</span>
          </span>
        </button>
        {sheet ? (
          <nav className="drawer__tiles" aria-label="Places">
            {cloud.status !== "off" ? (
              <button
                type="button"
                className={current === "friends" ? "drawer__item--on" : ""}
                onClick={() => onNav("friends")}
                tabIndex={open ? 0 : -1}
                aria-label={`Friends${yourMove ? `, ${yourMoveText(yourMove)}` : ", invite · this week"}`}
              >
                <Icon id="drawer-friends" />
                <span>Friends</span>
                <em>{yourMove ? "Daily · your move" : "Invite · this week"}</em>
                {yourMove ? <span className="tab-badge" aria-hidden="true">{yourMove > 9 ? "9+" : yourMove}</span> : null}
              </button>
            ) : null}
            <button type="button" className={current === "learn" && learnSec === "puzzles" ? "drawer__item--on" : ""} onClick={() => onNav("puzzles")} tabIndex={open ? 0 : -1}>
              <Icon id="drawer-puzzles" />
              <span>Puzzles</span>
              <em>Daily Puzzle</em>
            </button>
            <button type="button" className={current === "learn" && learnSec === "march" ? "drawer__item--on" : ""} onClick={() => onNav("march")} tabIndex={open ? 0 : -1}>
              <Icon id="drawer-march" />
              <span>Signifer's March</span>
              <em>50 stops</em>
            </button>
            <button type="button" className={current === "about" ? "drawer__item--on" : ""} onClick={() => onSettings(null)} tabIndex={open ? 0 : -1}>
              <Icon id="drawer-settings" />
              <span>Settings</span>
              <em>Board, sound, account</em>
            </button>
          </nav>
        ) : null}
        <nav className="drawer__list" aria-label="More">
          {sheet
            ? null
            : TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`drawer__tab${current === t.id ? " drawer__tab--on" : ""}`}
                  aria-current={current === t.id ? "page" : undefined}
                  onClick={() => onNav(t.id)}
                  tabIndex={open ? 0 : -1}
                >
                  <Row icon={t.icon}>{t.label}</Row>
                </button>
              ))}
          {sheet ? null : (
            <>
              <span className="drawer__rule" aria-hidden="true" />
              <button type="button" className={current === "learn" && learnSec === "march" ? "drawer__item--on" : ""} onClick={() => onNav("march")} tabIndex={open ? 0 : -1}>
                <Row icon="drawer-march">Signifer's March <em>50 stops</em></Row>
              </button>
              <button type="button" className={current === "learn" && learnSec === "puzzles" ? "drawer__item--on" : ""} onClick={() => onNav("puzzles")} tabIndex={open ? 0 : -1}>
                <Row icon="drawer-puzzles">Puzzles <em>Daily Puzzle</em></Row>
              </button>
              {cloud.status !== "off" ? (
                <button type="button" className={current === "friends" ? "drawer__item--on" : ""} onClick={() => onNav("friends")} tabIndex={open ? 0 : -1}>
                  <Row icon="drawer-friends">Friends <em>Invite · this week</em></Row>
                </button>
              ) : null}
              <button type="button" onClick={() => onSettings(null)} tabIndex={open ? 0 : -1}>
                <Row icon="drawer-settings">Settings</Row>
              </button>
            </>
          )}
          <button type="button" onClick={() => onSettings("credits")} tabIndex={open ? 0 : -1}>
            <Row icon="drawer-credits">Credits &amp; source</Row>
          </button>
          {CHANNEL.url ? (
            <a href={CHANNEL.url} target="_blank" rel="noreferrer" tabIndex={open ? 0 : -1}>
              <Row icon="drawer-youtube">Watch the shorts <em>YouTube</em></Row>
            </a>
          ) : null}
          {CHANNEL.tiktok ? (
            <a href={CHANNEL.tiktok} target="_blank" rel="noreferrer" tabIndex={open ? 0 : -1}>
              <Row icon="drawer-tiktok">Watch the shorts <em>TikTok</em></Row>
            </a>
          ) : null}
          <span className="drawer__sep">Coming soon</span>
          <span className="drawer__soon">
            <Row icon="drawer-soon">Watch <em>Coming soon</em></Row>
          </span>
        </nav>
        <footer className="drawer__foot">
          <div className="drawer__toast" role="status" aria-live="polite">
            {toast ? <p className="verdict verdict--ok">{toast}</p> : null}
          </div>
          {cloud.status === "signed-in" ? (
            <div className="drawer__account">
              <p className="drawer__acct-name">
                <button type="button" className="drawer__avatar" onClick={() => setPicking(true)} tabIndex={open ? 0 : -1} aria-label={`Change avatar (now ${avatarName(av)})${fresh ? ". New avatars unlocked" : ""}`}>
                  <span className="avatar-dot">
                    <Avatar id={av} size={36} />
                    <span className={`dot${connected ? " dot--on" : ""}`} />
                  </span>
                  {fresh ? <span className="new-dot drawer__new" aria-hidden="true" /> : null}
                </button>
                <span>
                  {cloud.guest ? "Guest" : "Signed in as"} <b>{cloud.guest ? (p?.username ?? "Legionary") : shownName}</b>
                  {connected ? <span className="sr-only"> (online)</span> : null}
                </span>
              </p>
              <span className="drawer__acct-acts">
                <button type="button" className="link link--inline" onClick={() => setPicking(true)} tabIndex={open ? 0 : -1}>
                  Change avatar{fresh ? " · new" : ""}
                </button>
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
                  <Icon id="drawer-signout" />
                  <span>Sign out</span>
                </button>
              </span>
            </div>
          ) : cloud.status === "off" || cloud.status === "loading" ? (
            preview ? <p className="drawer__account drawer__account--note dim">Preview build: sign-in is off here.</p> : null
          ) : (
            <button type="button" className="drawer__account drawer__account--out" onClick={() => onSettings("account")} tabIndex={open ? 0 : -1}>
              <Icon id="drawer-signin" />
              <span>
                <b>Sign in</b> <em>save your progress</em>
              </span>
            </button>
          )}
        </footer>
        {picking ? createPortal(<AvatarPicker onClose={() => setPicking(false)} />, document.body) : null}
      </div>
    </div>
  );
}
