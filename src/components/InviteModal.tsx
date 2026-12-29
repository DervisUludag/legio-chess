// "<name> invites you to a game" (docs/SOCIAL_PLAN.md): shown anywhere in the app when a friend invites you.
// Accept joins the room the friend made (the existing online game); the invite expires after 2 minutes.
import { useEffect, useRef, useState } from "react";
import { SideFlag } from "./Ui";
import { answerInvite, dismissInvite, useSocial } from "../lib/social";

export function InviteModal({ onRoom }: { onRoom: (code: string) => void }) {
  const { invite } = useSocial();
  const [left, setLeft] = useState(0);
  // an error belongs to one invite, so a new invite starts clean without resetting state in an effect
  const [err, setErrFor] = useState<{ id: string; text: string } | null>(null);
  const accept = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!invite) return;
    accept.current?.focus();
    const tick = () => {
      const s = Math.max(0, Math.round((invite.until - Date.now()) / 1000));
      setLeft(s);
      if (!s) dismissInvite();
    };
    tick();
    const t = setInterval(tick, 1000);
    // Escape only hides the sheet (like "Not now"); only Decline tells the friend no
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && dismissInvite();
    window.addEventListener("keydown", onKey);
    return () => {
      clearInterval(t);
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invite]);
  if (!invite) return null;
  async function answer(yes: boolean) {
    if (!invite) return;
    const r = await answerInvite(invite.id, yes);
    if (yes && r.ok && r.data.room) {
      dismissInvite();
      onRoom(r.data.room);
    } else if (yes) setErrFor({ id: invite.id, text: r.data.error ?? "This invite is no longer open." });
    else dismissInvite();
  }
  return (
    <div className="modal modal--sheet invite-modal">
      <div className="modal__body" role="alertdialog" aria-modal="true" aria-labelledby="invite-title" aria-describedby="invite-desc">
        <h2 id="invite-title" className="invite-modal__title">
          <SideFlag a={false} /> <b className="ink-b">{invite.name}</b> invites you to a game
        </h2>
        <p id="invite-desc" className="dim">
          Normal chess, online{invite.clock ? `, ${invite.clock} clock` : ""}. Colours are drawn at random. {left ? `${left} s to answer.` : ""}
        </p>
        {err?.id === invite.id ? <p className="note-line">{err.text}</p> : null}
        <div className="actions">
          <button ref={accept} type="button" className="btn btn--primary" onClick={() => void answer(true)}>
            <span>Accept</span>
          </button>
          <button type="button" className="btn" onClick={() => void answer(false)}>
            Decline
          </button>
        </div>
      </div>
    </div>
  );
}
