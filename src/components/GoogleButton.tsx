// "Continue with Google", drawn by Google's sign-in branding guidelines (developers.google.com/identity/branding-
// guidelines): the official multicolour "G" mark unchanged, Roboto Medium, light theme (#FFFFFF fill, 1px #747775
// stroke, #1F1F1F text), 12px side padding and 10px between the mark and the words. 44px tall (our touch-target
// minimum; Google's web button is 40px). The Google "G" is Google's trademark, used only for this button.
// Also: the question a guest gets when the Google account it chose already has a Legio account (never merged
// silently).
import { useState } from "react";
import { acceptSwitch, declineSwitch, signInGoogle, useCloud } from "../lib/cloud";

export function GoogleG() {
  return (
    <svg className="gbtn__g" viewBox="0 0 48 48" width="20" height="20" aria-hidden="true" focusable="false">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
      <path fill="none" d="M0 0h48v48H0z" />
    </svg>
  );
}

/** `agreed`: the 13+ / terms box on this screen is ticked (a new account then skips the separate terms step). */
export function GoogleButton({ agreed = false, onDone }: { agreed?: boolean; onDone?: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="gbtn"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          if (await signInGoogle(agreed)) onDone?.();
        } finally {
          setBusy(false);
        }
      }}
    >
      <GoogleG />
      <span className="gbtn__text">Continue with Google</span>
    </button>
  );
}

/** "or" between the email form and the Google button. */
export function OrLine() {
  return (
    <p className="or-line" aria-hidden="true">
      <span>or</span>
    </p>
  );
}

/** Mounted once (App): a guest picked a Google account that already has a Legio account. */
export function GoogleSwitch() {
  const cloud = useCloud();
  const [busy, setBusy] = useState(false);
  const o = cloud.switchOffer;
  if (!o) return null;
  const games = o.games === 1 ? "1 game" : `${o.games} games`;
  return (
    <div className="modal modal--sheet">
      <div className="modal__body" role="alertdialog" aria-modal="true" aria-labelledby="gsw-h" aria-describedby="gsw-d">
        <h2 id="gsw-h">This Google account already has a Legio account</h2>
        <div id="gsw-d" className="gsw">
          <p>
            {o.email ? <b>{o.email}</b> : "That Google account"} is already a Legio account. Games can't be moved from one account to another.
          </p>
          <p>
            If you sign in to it, your guest {o.name ? <b>{o.name}</b> : null} goes away
            {o.games ? (
              <>
                {" "}
                with its {games}
                {o.active ? `: the ${o.active === 1 ? "game still running ends" : `${o.active} games still running end`} as a draw that doesn't count, and your opponent keeps it on their list` : ""}
              </>
            ) : null}
            . Its rating isn't carried over.
          </p>
          <p className="dim">Or stay a guest, and use another Google account or an email to keep your guest games.</p>
        </div>
        <button
          type="button"
          className="btn btn--primary"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await acceptSwitch();
            setBusy(false);
          }}
        >
          <span>{busy ? "Signing in…" : "Sign in to that account"}</span> <span aria-hidden="true">→</span>
        </button>
        <button type="button" className="btn" disabled={busy} onClick={declineSwitch}>
          Stay a guest
        </button>
      </div>
    </div>
  );
}
