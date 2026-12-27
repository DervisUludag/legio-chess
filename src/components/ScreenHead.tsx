// One header for every screen (Derviş 26 Dec 2026; logo moved left 27 Dec): [☰] [back] [logo] [title or subtitle] … [rank coin].
// The ☰ button itself is fixed top left (App), so the header leaves room for it.
import type { ReactNode } from "react";
import { Logo } from "./Ui";
import { RankBadge } from "./Rank";

type Props = {
  /** The screen name (h1), or with `small` a one-line dim subtitle such as "Queen vs Two Rooks · 2 games". */
  title: ReactNode;
  small?: boolean;
  /** Something before the title, e.g. a back arrow. */
  lead?: ReactNode;
  /** Small extras between the title and the coin (a status, a Done button). */
  extra?: ReactNode;
  className?: string;
};

export function ScreenHead({ title, small, lead, extra, className = "" }: Props) {
  return (
    <header className={`screen-head${small ? " screen-head--small" : ""}${className ? ` ${className}` : ""}`}>
      {lead}
      <Logo />
      {small ? <p className="screen-sub dim">{title}</p> : <h1 className="screen-title">{title}</h1>}
      {extra}
      <span className="screen-head__end">
        <RankBadge inline />
      </span>
    </header>
  );
}
