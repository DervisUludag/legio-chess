// The titles next to a player's name (Derviş, 28 Dec 2026): a small gold eagle for an Aquilifer (all 50 stops of
// Signifer's March) and the Roman rank as a quiet line where there is room. The server sends them only for friends,
// and on the global board only for players who opted in (worker/src/titles.ts).
import { Avatar } from "./Avatar";
import { RANKS, rankImg } from "../lib/xp";

export type Titled = { aquilifer?: boolean; rank?: string | null; avatar?: string | null };

/** The gold eagle mark (a Roman aquila on its bar), with an "Aquilifer" tooltip and label. */
export function EagleMark({ t }: { t: Titled }) {
  if (!t.aquilifer) return null;
  return (
    <span className="name-eagle" role="img" aria-label="Aquilifer" title="Aquilifer: all 50 stops of Signifer's March">
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M12 3.6c-1 0-1.7.8-1.7 1.7 0 .5.2.9.5 1.2L9.4 8.8 2.6 4.2c.3 3 1.9 5.3 4.2 6.5l2.7 1.4-1.7 2.6h2.3l-.7 3.5 2.6-1.6 2.6 1.6-.7-3.5h2.3l-1.7-2.6 2.7-1.4c2.3-1.2 3.9-3.5 4.2-6.5l-6.8 4.6-1.4-2.3c.3-.3.5-.7.5-1.2 0-.9-.7-1.7-1.7-1.7Z" />
        <rect x="7.5" y="19.4" width="9" height="1.8" rx=".6" />
      </svg>
    </span>
  );
}

/** The rank as a quiet second line (nothing when the server sent none). */
export function RankLine({ t }: { t: Titled }) {
  if (!t.rank) return null;
  return (
    <span className="name-rank">
      <RankCoin rank={t.rank} />
      {t.aquilifer ? `${t.rank} · Aquilifer` : t.rank}
    </span>
  );
}

/** The small rank coin kept next to the name (the avatar is the portrait). */
export function RankCoin({ rank }: { rank?: string | null }) {
  const i = RANKS.findIndex((r) => r.name === rank);
  return i < 0 ? null : <img className="name-coin" src={rankImg(i)} alt="" />;
}

/** A name that may be cut short with "…", with the eagle kept whole after it. */
export function TitledName({ name, t, strong = false, you = false, av = false }: { name: string; t?: Titled; strong?: boolean; you?: boolean; av?: boolean }) {
  return (
    <span className="name-line">
      {av ? <Avatar id={t?.avatar} size={24} /> : null}
      {strong ? <b className="name-txt">{name}</b> : <span className="name-txt">{name}</span>}
      {t ? <EagleMark t={t} /> : null}
      {you ? <span className="dim name-you">(you)</span> : null}
    </span>
  );
}
