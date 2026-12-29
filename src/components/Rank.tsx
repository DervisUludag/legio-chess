import { createPortal } from "react-dom";
import { Avatar, AvatarPicker } from "./Avatar";
import { useNewAvatars } from "../lib/useNewAvatars";
import { avatarName, useMyAvatar } from "../lib/avatars";
import { useEffect, useRef, useState } from "react";
import { IconBtn } from "./Icon";
import { clearPromotion, RANKS, rankImg, rankProgress, useXp, xpLog } from "../lib/xp";
import { AQUILIFER, isAquilifer } from "../lib/progress";
import { ROMAN } from "./Ui";
import { openView } from "../lib/nav";

const fmt = (n: number) => n.toLocaleString("en-US");

/** The XP bar from the current rank's floor to the next one. */
export function XpBar({ xp }: { xp: number }) {
  const { p, left, next } = rankProgress(xp);
  return (
    <div className="xpbar">
      <div className="xpbar__nums">
        <b>{fmt(xp)} XP</b>
        <span className="dim">{next ? `${fmt(left!)} XP to ${next}` : "Highest rank"}</span>
      </div>
      <div
        className="xpbar__track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(p * 100)}
        aria-label="Progress to the next rank"
      >
        <i style={{ width: `${Math.max(2, p * 100)}%` }} />
      </div>
    </div>
  );
}

/** Small insignia, top right on every screen; opens the rank sheet. */
/** inline: inside the Home header row (left of the logo) instead of fixed top right. */
export function RankBadge({ inline }: { inline?: boolean } = {}) {
  const { xp } = useXp();
  const [open, setOpen] = useState(false);
  const { i } = rankProgress(xp);
  const aq = isAquilifer();
  const label = `Your rank: ${RANKS[i].name}${aq ? ` · ${AQUILIFER}` : ""}, ${fmt(xp)} XP`;
  return (
    <>
      <button type="button" className={`rank-btn${inline ? " rank-btn--inline" : ""}${aq ? " rank-btn--aquila" : ""}`} onClick={() => setOpen(true)} aria-label={label} title={label}>
        <img src={rankImg(i)} alt="" />
      </button>
      {open ? <RankSheet onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function RankSheet({ onClose }: { onClose: () => void }) {
  const { xp } = useXp();
  const { i } = rankProgress(xp);
  const log = xpLog().slice(0, 5);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="rank-title" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal__body rank-sheet">
        <div className="modal__head">
          <span className="lab">Your rank</span>
          <IconBtn icon="close" label="Close" onClick={onClose} className="ibtn--plain" autoFocus />
        </div>
        <ProfileAvatar />
        <img className="rank-sheet__img" src={rankImg(i)} alt="" />
        <span className="lab rank-sheet__num">Rank {ROMAN[i]}</span>
        <h2 id="rank-title" className="rank-sheet__name">
          {RANKS[i].name}
        </h2>
        {isAquilifer() ? (
          <p className="rank-sheet__title">
            <span className="orn-lab">{AQUILIFER}</span>
            <span className="dim">The eagle-bearer: all 50 stops of Signifer's March.</span>
          </p>
        ) : null}
        <XpBar xp={xp} />
        <ol className="ladder">
          {RANKS.map((r, n) => (
            <li key={r.name} className={n === i ? "on" : n < i ? "past" : ""}>
              <img src={rankImg(n)} alt="" loading="lazy" />
              <span>
                <b>{r.name}</b>
                <span className="dim">{fmt(r.xp)} XP</span>
              </span>
              <em>{ROMAN[n]}</em>
            </li>
          ))}
        </ol>
        <button
          type="button"
          className="link rank-sheet__how"
          onClick={() => {
            onClose();
            openView("xp");
          }}
        >
          How to earn XP ›
        </button>
        <h3 className="lab">Last XP</h3>
        {log.length ? (
          <ul className="xplog">
            {log.map((e, n) => (
              <li key={n}>
                <span>{e.t}</span>
                <b>+{e.xp}</b>
              </li>
            ))}
          </ul>
        ) : (
          <p className="dim">Earn XP with the daily puzzle, Learn stitches, battles watched and wins against Stockfish.</p>
        )}
      </div>
    </div>
  );
}

/** Promotion: a native modal dialog, focus on Continue, Escape closes, focus goes back. */
export function RankUp() {
  const { xp, promo } = useXp();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (promo !== null && d && !d.open) d.showModal();
  }, [promo]);
  if (promo === null) return null;
  return (
    <dialog ref={ref} className="rankup" aria-labelledby="rankup-title" onClose={clearPromotion} onCancel={clearPromotion}>
      <div className="rankup__rays" aria-hidden="true" />
      <span className="lab rankup__kicker">Rank up</span>
      <img className="rankup__img" src={rankImg(promo)} alt="" />
      <span className="lab">Rank {ROMAN[promo]}</span>
      <h2 id="rankup-title" className="rankup__name">
        {RANKS[promo].name}
      </h2>
      <p>{fmt(xp)} XP earned</p>
      <button type="button" className="btn btn--primary" autoFocus onClick={() => ref.current?.close()}>
        <span>Continue</span>
      </button>
    </dialog>
  );
}

/** The profile's portrait (96 px) and "Change avatar" (with the one-time dot for new unlocks). */
function ProfileAvatar() {
  const av = useMyAvatar();
  const fresh = useNewAvatars();
  const [picking, setPicking] = useState(false);
  return (
    <div className="rank-sheet__avatar">
      <Avatar id={av} size={96} label={`Your avatar: ${avatarName(av)}`} />
      <button type="button" className="btn btn--sm" onClick={() => setPicking(true)} aria-label={`Change avatar${fresh ? ". New avatars unlocked" : ""}`}>
        <span>Change avatar</span>
        {fresh ? <span className="new-dot" aria-hidden="true" /> : null}
      </button>
      {picking ? createPortal(<AvatarPicker onClose={() => setPicking(false)} />, document.body) : null}
    </div>
  );
}
