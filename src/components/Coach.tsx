// The Coach's face in the app (design-lab/coach-mock/, approved): the helmet emblem (an icon, no face), the bubble
// under the status line (auto-hides after about 4 s, a tap dismisses it), the toolbar's helmet button with
// Off / Quiet / Chatty, the one-time offer after the first finished bot game, and the Settings row.
import { useEffect, useId, useState } from "react";
import { Seg } from "./Ui";
import { setCoachMode, useCoachMode, markCoachOffered, type CoachMode, type Verdict } from "../lib/coach";
import { COACH_LINES, COACH_OFFER, COACH_SETTING } from "../lib/coachLines";

/** The centurion helmet emblem (an icon, no face): bowl, transverse crest, cheek guard. */
export function Helmet({ size = 30 }: { size?: number }) {
  const gid = `hg${useId().replace(/:/g, "")}`;
  return (
    <svg className="coach-helmet" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff2b8" />
          <stop offset=".45" stopColor="#e0b04a" />
          <stop offset="1" stopColor="#8a6608" />
        </linearGradient>
      </defs>
      <path d="M4 11c3-5.5 21-5.5 24 0" fill="none" stroke="#c5253e" strokeWidth="4" strokeLinecap="round" />
      <path d="M5 11c0-1 22-1 22 0" stroke="#7f1a24" strokeWidth="1" />
      <path d="M7 15c0-5 4-7 9-7s9 2 9 7v4h-3l-1 7c-1 1-3 1-4 0l-1-5h-1l-1 5c-1 1-3 1-4 0l-1-7H7z" fill={`url(#${gid})`} stroke="#4a2a06" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M8 18h16" stroke="#4a2a06" strokeWidth="1.2" />
      <path d="M13 18v4M19 18v4" stroke="#4a2a06" strokeWidth="1" />
    </svg>
  );
}


const WORD: Record<string, string> = {
  brilliant: "Brilliant!",
  great: "Great move",
  good: "Good",
  inaccuracy: "Inaccuracy",
  mistake: "Mistake",
  blunder: "Blunder",
  capture: "Captured",
  check: "Check",
  castle: "Castled",
  promotion: "Promotion",
  hanging: "Watch out",
  missedMate: "Missed mate",
  mate: "Checkmate",
};
const TONE: Record<string, string> = { brilliant: "brilliant", great: "brilliant", blunder: "blunder", mistake: "blunder", hanging: "blunder", missedMate: "blunder", mate: "brilliant" };

/** The coach's line under the status line; gone after about 4 s or a tap. */
export function CoachBubble({ v, onDone }: { v: Verdict | null; onDone: () => void }) {
  useEffect(() => {
    if (!v) return;
    const t = setTimeout(onDone, 4200);
    return () => clearTimeout(t);
  }, [v, onDone]);
  if (!v) return null;
  return (
    <div className={`coach-bubble coach-bubble--${TONE[v.kind] ?? "plain"}`} role="status" onClick={onDone}>
      <span className="coach-bubble__ico">
        <Helmet />
      </span>
      <p>
        <span className="coach-bubble__kind">{WORD[v.kind] ?? v.kind}</span>
        <span className="coach-bubble__text">{v.line}</span>
      </p>
      <button type="button" className="coach-bubble__x" aria-label="Dismiss the coach" onClick={onDone}>
        ×
      </button>
      <span className="coach-bubble__timer" aria-hidden="true" key={v.line} />
    </div>
  );
}

const MODES: { id: CoachMode; label: string; note: string }[] = [
  { id: "off", label: "Off", note: "Silent" },
  { id: "quiet", label: "Quiet", note: "Big moments only" },
  { id: "chatty", label: "Chatty", note: "After every move" },
];

/** The toolbar's helmet button (its state under it) and the Off / Quiet / Chatty choice. */
export function CoachButton({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const m = useCoachMode();
  const label = MODES.find((x) => x.id === m)!.label;
  return (
    <button type="button" className={`btn coach-btn${m !== "off" ? " coach-btn--on" : ""}`} aria-label={`Coach: ${label}`} aria-expanded={open} aria-controls="coach-opts" onClick={onToggle}>
      <Helmet size={26} />
      <span className="coach-btn__state">{label}</span>
    </button>
  );
}
export function CoachOptions({ onPick }: { onPick: () => void }) {
  const m = useCoachMode();
  return (
    <div className="coach-opts" id="coach-opts" role="radiogroup" aria-label="Coach">
      {MODES.map((x) => (
        <button
          key={x.id}
          type="button"
          role="radio"
          aria-checked={x.id === m}
          className={x.id === m ? "on" : ""}
          onClick={() => {
            setCoachMode(x.id);
            onPick();
          }}
        >
          <b>{x.label}</b>
          <span>{x.note}</span>
        </button>
      ))}
    </div>
  );
}

/** Once, after the first finished bot game. */
export function CoachOffer({ onClose }: { onClose: () => void }) {
  const [sample] = useState(() => COACH_LINES.castle[0]);
  const done = (m?: CoachMode) => {
    if (m) setCoachMode(m);
    else markCoachOffered();
    onClose();
  };
  return (
    <div className="modal modal--sheet invite-modal">
      <div className="modal__body coach-offer" role="dialog" aria-modal="true" aria-labelledby="co-h">
        <span className="coach-offer__ico" aria-hidden="true">
          <Helmet size={44} />
        </span>
        <h2 id="co-h" className="invite-modal__title">
          {COACH_OFFER.title}
        </h2>
        <p>{COACH_OFFER.body}</p>
        <div className="coach-bubble coach-bubble--plain coach-bubble--sample" aria-hidden="true">
          <span className="coach-bubble__ico">
            <Helmet />
          </span>
          <p>
            <span className="coach-bubble__kind">Castled</span>
            <span className="coach-bubble__text">{sample}</span>
          </p>
        </div>
        <div className="coach-offer__acts">
          <button type="button" className="btn btn--primary" onClick={() => done("quiet")}>
            <span>{COACH_OFFER.yes}</span>
          </button>
          <button type="button" className="btn" onClick={() => done("chatty")}>
            {COACH_OFFER.chatty}
          </button>
          <button type="button" className="link link--small" onClick={() => done()}>
            {COACH_OFFER.no}
          </button>
        </div>
        <p className="dim">Change it any time: the helmet button under the board, or Settings.</p>
      </div>
    </div>
  );
}

/** Settings › Coach. */
export function CoachSetting() {
  const m = useCoachMode();
  return (
    <>
      <h2 className="display-h" id="settings-coach">
        Coach
      </h2>
      <Seg label="Coach" value={m} onChange={setCoachMode} options={MODES.map((x) => ({ id: x.id, label: x.label }))} />
      <p className="dim">{COACH_SETTING.note}</p>
    </>
  );
}
