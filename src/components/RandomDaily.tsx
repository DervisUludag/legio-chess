// Random Daily opponent (design pack 1, Derviş 30 Dec 2026; server: worker/src/daily.ts, matchSeeks). One button on
// Friends; a sheet with the time per move and Rated (counts on the boards); then "Looking for your opponent: we'll
// tell you" until the server pairs you (at once, or by the hourly cron), and the game opens. There is no lobby and
// never a count of who else is looking. Signed out, the sheet asks 13+ and the terms and plays as a guest
// (Legionary_XXXX); an email later keeps the guest's games (cloud.ts, signUpPassword links the same account).
import { useState } from "react";
import { Seg } from "./Ui";
import { Icon } from "./Icon";
import { TermsSummary } from "./TermsSummary";
import { PushToggle } from "./Daily";
import { GoogleButton, OrLine } from "./GoogleButton";
import { playAsGuest, useCloud } from "../lib/cloud";
import { cancelSeek, refreshDaily, seekDaily, useDaily } from "../lib/daily";

const DAYS = [1, 2, 3] as const;

export function RandomDaily({ onOpen, onBot, onAccount }: { onOpen: (id: string) => void; onBot?: () => void; onAccount?: () => void }) {
  const cloud = useCloud();
  const { data } = useDaily();
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState<number>(2);
  const [rated, setRated] = useState(true);
  const [agreed, setAgreed] = useState(false);
  const [notice, setNotice] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [now] = useState(() => Date.now());
  const ready = cloud.status === "signed-in" && Boolean(cloud.profile?.username) && !cloud.profile?.needsTerms;
  const seek = ready ? data?.seek : null;
  // members see the Random Daily notice once, on their first search (guests accept it with the terms)
  const needNotice = ready && !cloud.guest && data?.randomOk === false;

  const go = async () => {
    setBusy(true);
    setMsg("");
    if (!ready) {
      const why = await playAsGuest();
      if (why) {
        setBusy(false);
        return setMsg(why);
      }
    }
    const r = await seekDaily(days, rated, needNotice && notice);
    setBusy(false);
    if (!r.ok) return setMsg(r.data.error ?? "Couldn't start the search. Try again.");
    setOpen(false);
    void refreshDaily();
    if (r.data.game) onOpen(r.data.game);
  };

  if (seek) {
    const long = now - seek.at > 24 * 3600_000;
    return (
      <section className="panel rdaily" aria-labelledby="rd-h">
        <div className="rdaily__wait">
          <span className="rdaily__pulse" aria-hidden="true">
            <Icon id="drawer-friends" />
          </span>
          <div>
            <h2 className="display-h rdaily__h" id="rd-h">
              {long ? "Still looking" : "Looking for your opponent"}
            </h2>
            <p className="dim">
              {long ? "No one yet. We keep looking." : "We'll tell you as soon as someone is matched. Nothing to wait for here."} If nobody is found in 3 days, the search ends and we tell you.{" "}
              {seek.days} {seek.days === 1 ? "day" : "days"} a move · {seek.rated ? "rated" : "casual"}.
            </p>
          </div>
        </div>
        <PushToggle />
        {long && onBot ? (
          <button type="button" className="btn" onClick={onBot}>
            Play a ladder bot meanwhile
          </button>
        ) : null}
        <button
          type="button"
          className="btn"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await cancelSeek();
            setBusy(false);
            void refreshDaily();
          }}
        >
          Cancel the search
        </button>
      </section>
    );
  }

  return (
    <>
      <section className="panel rdaily" aria-labelledby="rd-h">
        <h2 className="display-h rdaily__h" id="rd-h">
          Random Daily opponent
        </h2>
        {ready && data?.seekEnded ? (
          <div className="limit-note" role="status">
            <Icon id="drawer-soon" />
            <p>
              <b>Your last search ended: nobody was found in 3 days.</b>{" "}
              <button
                type="button"
                className="link link--inline"
                onClick={async () => {
                  await cancelSeek();
                  void refreshDaily();
                }}
              >
                Dismiss
              </button>
            </p>
          </div>
        ) : null}
        <p className="dim">A Legio player near your level, one move a day. We'll tell you as soon as someone is matched.</p>
        <button type="button" className="btn btn--primary" onClick={() => setOpen(true)}>
          <span>Find a Daily opponent</span> <span aria-hidden="true">→</span>
        </button>
      </section>
      {open ? (
        <div className="modal modal--sheet" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="modal__body rdaily-sheet" role="dialog" aria-modal="true" aria-labelledby="rd-sheet-h">
            <div className="modal__head">
              <h2 id="rd-sheet-h">Random Daily opponent</h2>
              <button type="button" className="btn btn--sm" onClick={() => setOpen(false)} aria-label="Close">
                ✕
              </button>
            </div>
            <span className="field-label">Time for each move</span>
            <Seg label="Time for each move" value={days} onChange={setDays} options={DAYS.map((d) => ({ id: d, label: `${d} ${d === 1 ? "day" : "days"}` }))} />
            <button type="button" role="switch" aria-checked={rated} className={`toggle${rated ? " toggle--on" : ""}`} onClick={() => setRated(!rated)}>
              <span className="toggle__text">
                <b>Rated</b>
                <span className="dim">{rated ? "Counts on your rating and the weekly board." : "Casual: doesn't count anywhere."}</span>
              </span>
              <span className="toggle__knob" aria-hidden="true" />
            </button>
            <p className="dim">We pick someone near your rating and draw the colours. If the time on a move runs out, that side loses.</p>
            {needNotice ? (
              <div className="offer rdaily__notice">
                <b className="lab">New: random opponents and a public rating</b>
                <span className="dim">
                  Your opponent sees your username, avatar and rank, your rating, how many rated games you played and the month you joined. Not your email or friend code.{" "}
                  <a href="/privacy.html" target="_blank" rel="noreferrer">
                    Privacy
                  </a>
                </span>
                <label className="rdaily__ok">
                  <input type="checkbox" checked={notice} onChange={(e) => setNotice(e.target.checked)} /> <span>I understand, show me to random opponents</span>
                </label>
              </div>
            ) : null}
            {ready ? null : (
              <>
                <p>
                  <b>Play as a guest.</b> You get a name like Legionary_7KQ2. Add an email or a Google account later in Settings to keep your games and rating.
                </p>
                <TermsSummary agreed={agreed} onAgree={setAgreed} guest />
              </>
            )}
            {msg ? (
              <p className="note-line" role="status">
                {msg}
              </p>
            ) : null}
            <button type="button" className="btn btn--primary" disabled={busy || (!ready && !agreed) || (needNotice && !notice)} onClick={() => void go()}>
              <span>{busy ? "Looking…" : ready ? "Find an opponent" : "Play as a guest · find an opponent"}</span> <span aria-hidden="true">→</span>
            </button>
            {!ready ? (
              <>
                <OrLine />
                <GoogleButton agreed={agreed} />
              </>
            ) : null}
            {!ready && onAccount ? (
              <button type="button" className="btn" onClick={onAccount}>
                I have an account: sign in
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
