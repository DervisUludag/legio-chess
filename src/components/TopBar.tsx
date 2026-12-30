// Desktop navigation (≥ 1024 px, or a landscape tablet ≥ 900 px; src/lib/desktop.ts): one bar across the top in
// place of the phone's tab bar and menu button. Logo + Legio Chess on the left, the four tabs with their Astra icons
// in the middle, the rank coin, the menu (the drawer, a right-hand panel here) and the account on the right.
import { Icon } from "./Icon";
import { Logo } from "./Ui";
import { RankBadge } from "./Rank";
import type { IconId } from "../lib/icons";
import { useCloud } from "../lib/cloud";

export type TopTab = "home" | "build" | "play" | "learn";
type Props = {
  nav: { id: TopTab; label: string; icon: IconId }[];
  isOn: (id: TopTab) => boolean;
  onTab: (id: TopTab) => void;
  drawerOpen: boolean;
  onMenu: () => void;
  onAccount: () => void;
};

export function TopBar({ nav, isOn, onTab, drawerOpen, onMenu, onAccount }: Props) {
  const cloud = useCloud();
  const p = cloud.profile;
  const name = p?.username ?? (cloud.email ? cloud.email.split("@")[0] : "");
  return (
    <header className="topbar">
      <div className="topbar__in">
        <button type="button" className="topbar__brand" onClick={() => onTab("home")} aria-label="Legio Chess, home">
          <Logo />
          <span className="topbar__word" aria-hidden="true">
            <span className="word-legio">Legio</span> <span className="word-chess">Chess</span>
          </span>
        </button>
        <nav className="topbar__tabs" aria-label="Main">
          {nav.map((n) => {
            const on = isOn(n.id);
            return (
              <button key={n.id} type="button" className={`topbar__tab${on ? " topbar__tab--on" : ""}`} aria-current={on ? "page" : undefined} onClick={() => onTab(n.id)}>
                <Icon id={n.icon} gold={on} />
                <b>{n.label}</b>
              </button>
            );
          })}
        </nav>
        <div className="topbar__end">
          {cloud.status === "signed-in" ? (
            <button type="button" className="topbar__acct" onClick={onAccount} title="Your account">
              <Icon id="drawer-account" />
              <span>
                {cloud.guest ? "Guest" : "Signed in as"} <b>{name || "your account"}</b>
              </span>
            </button>
          ) : cloud.status !== "off" && cloud.status !== "loading" ? (
            <button type="button" className="topbar__acct" onClick={onAccount}>
              <Icon id="drawer-signin" />
              <b>Sign in</b>
            </button>
          ) : null}
          <RankBadge inline />
          <button type="button" className="topbar__menu" onClick={onMenu} aria-label="Menu" aria-expanded={drawerOpen} aria-controls="drawer" title="Menu">
            <span aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
