import { useEffect, useState } from "react";
import { ScreenHead } from "./ScreenHead";
import { Icon, IconBtn } from "./Icon";
import { PointsToggle } from "./Ui";
import { exportCode, importCode } from "../lib/backup";
import { CHANNEL } from "../lib/links";
import { completeSignIn, deleteAccount, register, sendLink, signOutCloud, useCloud } from "../lib/cloud";
import { TermsSummary } from "./TermsSummary";
import { PIECE_SETS, setPieceSet, usePieceSet } from "../lib/pieces";
import { pieceUrl } from "../lib/pieces";
import { HAS_METAL, savedMetal, setMetal, setTheme, savedTheme, THEMES, type ThemeId } from "../lib/theme";

export function Settings({ onBack, onIcons, section = null }: { onBack: () => void; onIcons: () => void; section?: string | null }) {
  const cloudOn = useCloud().status !== "off";
  useEffect(() => {
    if (section) document.getElementById(`settings-${section}`)?.scrollIntoView({ block: "start" });
  }, [section]);
  const [theme, setThemeState] = useState<ThemeId>(savedTheme);
  const pieces = usePieceSet();
  const [metal, setMetalState] = useState(() => savedMetal(savedTheme()));
  const pick = (id: ThemeId) => {
    setTheme(id);
    setThemeState(id);
    setMetalState(savedMetal(id));
  };
  const toggleMetal = () => {
    setMetal(theme, !metal);
    setMetalState(!metal);
  };
  return (
    <section className="view about">
      <ScreenHead
        title="Settings"
        extra={
          <IconBtn icon="done" label="Done, close the settings" tip="Done" onClick={onBack} />
        }
      />

      <button type="button" className="set-row" onClick={onIcons}>
        <Icon id="more" />
        <span>
          <b>Icon guide</b> · what each button means
        </span>
        <span className="set-row__go" aria-hidden="true">
          ›
        </span>
      </button>

      {cloudOn ? (
        <>
          <h2 className="display-h" id="settings-account">
            Save my progress
          </h2>
          <Account />
        </>
      ) : null}

      <h2 className="display-h" id="settings-themes">
        Theme
      </h2>
      {(["dark", "light"] as const).map((g) => (
        <div key={g} className="theme-group">
          <h3 className="theme-group__h">{g === "dark" ? "Dark" : "Light"}</h3>
          <div className="theme-grid" role="radiogroup" aria-label={`${g === "dark" ? "Dark" : "Light"} themes`}>
            {THEMES.filter((t) => t.group === g).map((t) => (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={theme === t.id}
                aria-label={`${t.label}: ${t.note}`}
                className={`tcard${theme === t.id ? " tcard--on" : ""}`}
                onClick={() => pick(t.id)}
              >
                {/* The card carries its own data-theme, so the preview uses that theme's tokens. */}
                <span className="tcard__preview" data-theme={t.id} aria-hidden="true">
                  <span className="tcard__board">
                    {Array.from({ length: 16 }, (_, i) => {
                      const r = Math.floor(i / 4);
                      const c = i % 4;
                      const piece = i === 5 ? "bN" : i === 10 ? "wK" : null;
                      return (
                        <i key={i} className={(r + c) % 2 ? "d" : "l"}>
                          {piece ? <img src={pieceUrl(piece, pieces)} alt="" /> : null}
                        </i>
                      );
                    })}
                  </span>
                  <span className="tcard__btn" />
                </span>
                <b>{t.label}</b>
                {theme === t.id ? (
                  <span className="tcard__check" aria-hidden="true">
                    ✓
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        </div>
      ))}
      {HAS_METAL[theme] ? (
        <button type="button" role="switch" aria-checked={metal} className={`toggle${metal ? " toggle--on" : ""}`} onClick={toggleMetal}>
          <span className="toggle__text">
            <b>Metallic finish</b>
            <span className="dim">
              {theme === "steel" || theme === "ice" ? "Polished steel" : theme === "neon" ? "Chrome and glow" : "Polished gold"}: frame, rims, enamel buttons.
              Off = flat colours.
            </span>
          </span>
          <span className="toggle__knob" aria-hidden="true" />
        </button>
      ) : null}
      <p className="dim">Saved on this device. Dark is the default.</p>

      <h2 className="display-h">Scoring</h2>
      <PointsToggle />

      <h2 className="display-h" id="settings-pieces">
        Pieces
      </h2>
      <div className="themes themes--2" role="radiogroup" aria-label="Piece set">
        {PIECE_SETS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={pieces === p.id}
            className={`theme-card${pieces === p.id ? " theme-card--on" : ""}`}
            onClick={() => setPieceSet(p.id)}
          >
            <span className="piece-sample" aria-hidden="true">
              {["wK", "wQ", "bN", "bP"].map((c) => (
                <img key={c} src={pieceUrl(c, p.id)} alt="" />
              ))}
            </span>
            <b>{p.label}</b>
            <span>{p.note}</span>
          </button>
        ))}
      </div>

      <h2 className="display-h" id="settings-backup">
        Back up my progress
      </h2>
      <Backup />

      <h2 className="display-h">About</h2>
      <p>
        <strong>Legio Chess</strong> is a free companion app to the Decide in 3 chess shorts. Build armies, let Stockfish play both sides, and try the battles
        yourself. Everything runs in your browser. No account, no ads, no cookies. We only count anonymous visits (Cloudflare Web Analytics).
      </p>

      <h2 className="display-h" id="settings-credits">
        Credits
      </h2>
      <ul className="credits">
        <li>
          <strong>Contact</strong>: <a href="mailto:hello@legiochess.com">hello@legiochess.com</a> ·{" "}
          <a href="/privacy.html" target="_blank" rel="noreferrer">
            Privacy
          </a>
        </li>
        <li>
          <strong>Decide in 3</strong>: the chess shorts this app comes from.{" "}
          <a href={CHANNEL.url} target="_blank" rel="noreferrer">
            YouTube
          </a>{" "}
          ·{" "}
          <a href={CHANNEL.tiktok} target="_blank" rel="noreferrer">
            TikTok
          </a>
        </li>
        <li>
          <strong>Stockfish 19</strong>: chess engine, © the Stockfish developers, GPL-3.0. Runs as a separate program (a Web Worker) and talks to the app over
          UCI.{" "}
          <a href="https://stockfishchess.org" target="_blank" rel="noreferrer">
            stockfishchess.org
          </a>{" "}
          · source:{" "}
          <a href="https://github.com/official-stockfish/Stockfish" target="_blank" rel="noreferrer">
            github.com/official-stockfish/Stockfish
          </a>
        </li>
        <li>
          <strong>Stockfish.js</strong>: the WebAssembly build of Stockfish by Nathan Rugg and contributors, GPL-3.0.{" "}
          <a href="https://github.com/nmrugg/stockfish.js" target="_blank" rel="noreferrer">
            github.com/nmrugg/stockfish.js
          </a>{" "}
          · licence text: <a href="/engine/Copying.txt">engine/Copying.txt</a>
        </li>
        <li>
          <strong>chess.js</strong>: move generation and validation, © Jeff Hlywa, BSD-2-Clause.{" "}
          <a href="https://github.com/jhlywa/chess.js" target="_blank" rel="noreferrer">
            github.com/jhlywa/chess.js
          </a>
        </li>
        <li>
          <strong>Board</strong>: our own component (no third-party board library).
        </li>
        <li>
          <strong>Chess pieces</strong>: the default "Legion" set was made for this app (design-lab/fable/pieces); "Vexilla" is the same set recoloured in the army colours. The optional "Classic" set is "cburnett" by
          Colin M.L. Burnett, CC BY-SA 3.0, as distributed by Lichess.{" "}
          <a href="https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces" target="_blank" rel="noreferrer">
            Wikimedia Commons
          </a>{" "}
          ·{" "}
          <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer">
            licence
          </a>
        </li>
        <li>
          <strong>Fonts</strong>: Cinzel (Natanael Gama), Cormorant Garamond (Christian Thalmann) and Inter (Rasmus Andersson), SIL Open Font License 1.1,
          bundled through Fontsource.
        </li>
        <li>
          <strong>Design</strong>: "Aquila Colours" (C5) themes Dark, Light and Steel, made for this app.
        </li>
        <li>
          <strong>React</strong> (MIT) and <strong>Vite</strong> (MIT).
        </li>
      </ul>

      <p className="dim small-print">
        Source code (GPL-3.0):{" "}
        <a href="https://github.com/DervisUludag/legio-chess" target="_blank" rel="noreferrer">
          github.com/DervisUludag/legio-chess
        </a>
        . Stockfish is GPL-3.0; its complete source: <a href="/engine/source/">legiochess.com/engine/source</a> (upstream:{" "}
        <a href="https://github.com/official-stockfish/Stockfish/tree/sf_19" target="_blank" rel="noreferrer">
          Stockfish 19
        </a>
        ). The app talks to the engine as a separate program (a Web Worker) over UCI. "Legio Chess", the logo, the Legion pieces and the theme artwork are brand
        assets, not covered by the GPL.
      </p>

      <h2 className="display-h">Sources for the lessons</h2>
      <ul className="credits">
        <li>FIDE Laws of Chess (from 1 January 2023), art. 3.8.2 (castling).</li>
        <li>Larry Kaufman, "The Evaluation of Material Imbalances", Chess Life, March 1999.</li>
        <li>Stockfish FAQ and UCI documentation, official-stockfish.github.io.</li>
      </ul>
      <p className="dim">Engine games here are fast and run on your device. They are a fun test, not a proof.</p>
    </section>
  );
}

/** Progress lives only on this device; the code carries it to another browser or phone. */
function Backup() {
  const [code, setCode] = useState("");
  const [paste, setPaste] = useState("");
  const [msg, setMsg] = useState("");
  const make = async () => {
    const c = await exportCode();
    setCode(c);
    navigator.clipboard?.writeText(c).then(
      () => setMsg("Code copied. Keep it somewhere safe."),
      () => setMsg("Copy the code below and keep it somewhere safe."),
    );
  };
  const restore = async () => {
    const err = await importCode(paste);
    if (err) return setMsg(err);
    setMsg("Progress restored.");
    setPaste("");
  };
  return (
    <div className="panel backup">
      <p className="dim">
        Your rank, XP, lamps and stitches are stored only in this browser. Clearing its data resets them. A backup code carries them to another device.
      </p>
      <button type="button" className="btn" onClick={make}>
        Make a backup code
      </button>
      {code ? <textarea className="code" readOnly value={code} rows={3} aria-label="Your backup code" onFocus={(e) => e.currentTarget.select()} /> : null}
      <label className="field-label" htmlFor="backup-in">
        Restore from a code
      </label>
      <textarea id="backup-in" className="code" rows={3} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="LC1.…" />
      <button type="button" className="btn" onClick={restore} disabled={!paste.trim()}>
        Restore
      </button>
      {msg ? (
        <p className="note-line" role="status">
          {msg}
        </p>
      ) : null}
    </div>
  );
}

/** Optional: sign in by email link, and the progress follows you to every device. */
function Account() {
  const cloud = useCloud();
  const [email, setEmail] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [done, setDone] = useState("");
  const [agreed, setAgreed] = useState(false);
  const privacy = (
    <a href="/privacy.html" target="_blank" rel="noreferrer">
      Privacy
    </a>
  );
  const deleteButton = (
    <button
      type="button"
      className="btn btn--danger"
      onClick={async () => {
        if (!confirmDelete) return setConfirmDelete(true);
        setConfirmDelete(false);
        if (await deleteAccount()) setDone("Your account and its saved progress are deleted. The progress on this device stays.");
      }}
    >
      {confirmDelete ? "Tap again: delete my account" : "Delete my account"}
    </button>
  );
  if (cloud.status === "loading") return <p className="dim">Loading…</p>;
  if (cloud.status === "signed-in" && cloud.profile?.needsTerms)
    return (
      <div className="panel account" id="terms-step">
        <p>
          Signed in as <b>{cloud.email}</b>. One step before {cloud.profile.registered ? "friends and the weekly board" : "your progress is saved"}:
        </p>
        <TermsSummary agreed={agreed} onAgree={setAgreed} />
        <button type="button" className="btn btn--primary" disabled={!agreed} onClick={() => void register()}>
          <span>Continue</span>
        </button>
        {cloud.error ? <p className="note-line">{cloud.error}</p> : null}
        <div className="actions">
          <button type="button" className="btn" onClick={() => void signOutCloud()}>
            Sign out
          </button>
          {deleteButton}
        </div>
      </div>
    );
  if (cloud.status === "signed-in")
    return (
      <div className="panel account">
        <p>
          Signed in as <b>{cloud.email}</b>.
        </p>
        <p className="dim" aria-live="polite">
          {cloud.synced ? `Saved to your account · ${new Date(cloud.synced).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Saving…"}
        </p>
        {cloud.error ? <p className="note-line">{cloud.error}</p> : null}
        <div className="actions">
          <button type="button" className="btn" onClick={() => void signOutCloud()}>
            Sign out
          </button>
          {deleteButton}
        </div>
        <p className="dim">
          Deleting removes your progress, username, friends and weekly scores from our server. Signing out keeps your progress on this device. {privacy}
        </p>
      </div>
    );
  const asking = cloud.status === "need-email";
  const linkSent = cloud.status === "link-sent";
  const emailForm = (
    <form
      className="account__form"
      onSubmit={(e) => {
        e.preventDefault();
        if (asking) void completeSignIn(email);
        else void sendLink(email, true);
      }}
    >
      <label className="field-label" htmlFor="account-email">
        Email
      </label>
      <input id="account-email" className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
      <button type="submit" className="btn btn--primary" disabled={!email.includes("@") || cloud.status === "signing-in" || (!asking && !agreed)}>
        <span>{asking ? "Finish signing in" : linkSent ? "Send the link again" : "Email me a sign-in link"}</span>
      </button>
    </form>
  );
  return (
    <div className="panel account">
      {done ? <p className="verdict verdict--ok">{done}</p> : null}
      {linkSent ? (
        <p className="verdict verdict--ok" role="status">
          Check your inbox: we sent a sign-in link to <b>{cloud.email}</b>. Open it on this device. It works once.
        </p>
      ) : asking ? (
        <p className="dim">You opened a sign-in link. Type the same email address to finish.</p>
      ) : (
        <p className="dim">
          Optional, for players 13 and older. With an account your rank, XP, lamps and stitches follow you to any device, and you can add friends. No password: we email you a link. Playing never needs an account.
        </p>
      )}
      {cloud.status === "signing-in" ? <p className="status">Signing you in…</p> : null}
      {asking || linkSent ? (
        emailForm
      ) : (
        <>
          <TermsSummary agreed={agreed} onAgree={setAgreed} />
          {emailForm}
        </>
      )}
      {cloud.error ? <p className="note-line">{cloud.error}</p> : null}
      <p className="dim">You can delete the account at any time. {privacy}</p>
    </div>
  );
}
