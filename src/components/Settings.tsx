import { POOL_CREDIT } from "../lib/poolCredit";
import { useEffect, useState } from "react";
import { ScreenHead } from "./ScreenHead";
import { Icon, IconBtn } from "./Icon";
import { PointsToggle, Seg } from "./Ui";
import { exportCode, importCode } from "../lib/backup";
import { CHANNEL } from "../lib/links";
import { GoogleButton, OrLine } from "./GoogleButton";
import { completeSignIn, deleteAccount, MIN_PASSWORD, register, resetPassword, sendLink, setPassword, signInPassword, signOutCloud, signUpPassword, useCloud } from "../lib/cloud";
import { TermsSummary } from "./TermsSummary";
import { setWave, useWave } from "../lib/motion";
import { PIECE_SETS, setPieceSet, usePieceSet } from "../lib/pieces";
import { MOVE_BY, setMoveBy, useMoveBy } from "../lib/moveBy";
import { PushToggle } from "./Daily";
import { CoachSetting } from "./Coach";
import { pieceUrl } from "../lib/pieces";
import { GROUP_LABEL, HAS_METAL, isWood, savedMetal, savedWoodBg, setMetal, setTheme, setWoodBg, savedTheme, THEMES, type ThemeId } from "../lib/theme";
import { openView } from "../lib/nav";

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
  const [woodBg, setWoodBgState] = useState(savedWoodBg);
  const toggleWoodBg = () => {
    setWoodBg(!woodBg);
    setWoodBgState(!woodBg);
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

      <button type="button" className="set-row" onClick={() => openView("xp")}>
        <Icon id="drawer-march" />
        <span>
          <b>How XP works</b> · every way to earn it, and the ranks
        </span>
        <span className="set-row__go" aria-hidden="true">
          ›
        </span>
      </button>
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
      {(["dark", "light", "wood"] as const).map((g) => (
        <div key={g} className="theme-group">
          <h3 className="theme-group__h">{GROUP_LABEL[g]}</h3>
          <div className="theme-grid" role="radiogroup" aria-label={`${GROUP_LABEL[g]} themes`}>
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
      {isWood(theme) ? (
        <button type="button" role="switch" aria-checked={woodBg} className={`toggle${woodBg ? " toggle--on" : ""}`} onClick={toggleWoodBg}>
          <span className="toggle__text">
            <b>Wood background</b>
            <span className="dim">The wood's grain behind the whole app. Off = the plain {THEMES.find((t) => t.id === theme)?.label} colour.</span>
          </span>
          <span className="toggle__knob" aria-hidden="true" />
        </button>
      ) : null}
      <WaveToggle />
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

      <span className="field-label" id="settings-moveby">
        Move by
      </span>
      <MoveByPick />
      <p className="dim">Tap a piece and then a square, drag the piece, or both. Saved on this device.</p>

      <CoachSetting />

      <Notifications />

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
          <strong>Training puzzles</strong>: a curated selection of {POOL_CREDIT.count.toLocaleString("en-US")} puzzles from the Lichess open database (
          <a href="https://database.lichess.org/#puzzles" target="_blank" rel="noreferrer">
            database.lichess.org
          </a>
          , file of {POOL_CREDIT.date}), released under CC0. Ratings and themes are Lichess's; the explanations are ours.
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
  // a guest (Random Daily): no email, nothing saved to the cloud; an account made here keeps the guest's games
  if (cloud.status === "signed-in" && cloud.guest)
    return (
      <>
        <div className="panel account" id="guest-account">
          <p>
            Playing as a guest: <b>{cloud.profile?.username ?? "Legionary"}</b>.
          </p>
          <p className="dim">
            Your Daily games and rating are on our server; a guest with no move for 30 days is removed with its games. Add an email or a Google account below to keep them, with the same name until you change it.
          </p>
          <div className="actions">
            <button type="button" className="btn" onClick={() => void signOutCloud()}>
              Leave guest play
            </button>
            {deleteButton}
          </div>
        </div>
        <SignIn done={done} privacy={privacy} />
      </>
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
        <SetPassword />
        <div className="link-google" id="link-google">
          {cloud.google ? (
            <p className="dim">Google sign-in is on for this account.</p>
          ) : (
            <>
              <p className="dim">
                <b>Add Google sign-in.</b> Then you can also sign in with your Google account. Same account, same progress.
              </p>
              <GoogleButton />
            </>
          )}
        </div>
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
  // after a link: finish it (another device asks for the address again)
  if (asking || linkSent)
    return (
      <div className="panel account">
        {linkSent ? (
          <p className="verdict verdict--ok" role="status">
            Check your inbox: we sent a sign-in link to <b>{cloud.email}</b>. Open it on this device. It works once.
          </p>
        ) : (
          <p className="dim">You opened a sign-in link. Type the same email address to finish.</p>
        )}
        {cloud.status === "signing-in" ? <p className="status">Signing you in…</p> : null}
        <form
          className="account__form"
          onSubmit={(e) => {
            e.preventDefault();
            if (asking) void completeSignIn(email);
            else void sendLink(email, agreed);
          }}
        >
          <label className="field-label" htmlFor="account-email">
            Email
          </label>
          <input id="account-email" className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          <button type="submit" className="btn btn--primary" disabled={!email.includes("@") || cloud.status === "signing-in"}>
            <span>{asking ? "Finish signing in" : "Send the link again"}</span>
          </button>
        </form>
        {cloud.error ? <p className="note-line">{cloud.error}</p> : null}
      </div>
    );
  return <SignIn done={done} privacy={privacy} />;
}

/** Password field with a show / hide toggle (44 px). `create`: autocomplete new-password, else current-password. */
function PasswordField({ id, value, onChange, create }: { id: string; value: string; onChange: (v: string) => void; create?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <span className="pw-field">
      <input
        id={id}
        className="field"
        type={show ? "text" : "password"}
        autoComplete={create ? "new-password" : "current-password"}
        minLength={create ? MIN_PASSWORD : undefined}
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={create ? `${id}-help` : undefined}
      />
      <button type="button" className="pw-field__eye" aria-pressed={show} aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow((v) => !v)}>
        {show ? "Hide" : "Show"}
      </button>
    </span>
  );
}

type Mode = "signin" | "create" | "forgot" | "link";

/** Signed out: email + password first (it stays inside the app, also on an iOS home screen), the email link second. */
function SignIn({ done, privacy }: { done: string; privacy: React.ReactNode }) {
  const cloud = useCloud();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState("");
  const [err, setErr] = useState("");
  const run = async (job: () => Promise<unknown>) => {
    setBusy(true);
    setErr("");
    try {
      await job();
    } finally {
      setBusy(false);
    }
  };
  const go = (m: Mode) => {
    setMode(m);
    setErr("");
    setSent("");
  };
  const emailField = (
    <>
      <label className="field-label" htmlFor="account-email">
        Email
      </label>
      <input id="account-email" className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
    </>
  );
  const okEmail = email.includes("@");
  return (
    <div className="panel account" id="sign-in">
      {done ? <p className="verdict verdict--ok">{done}</p> : null}
      <p className="dim">
        Optional, for players 13 and older. With an account your rank, XP, lamps and stitches follow you to any device, and you can add friends. Playing never needs an account.
      </p>
      {mode === "signin" || mode === "create" ? (
        <Seg
          label="Account"
          value={mode}
          onChange={go}
          options={[
            { id: "signin", label: "Sign in" },
            { id: "create", label: "Create account" },
          ]}
        />
      ) : null}
      {mode === "signin" ? (
        <form className="account__form" onSubmit={(e) => (e.preventDefault(), void run(() => signInPassword(email, pw)))}>
          {emailField}
          <label className="field-label" htmlFor="account-password">
            Password
          </label>
          <PasswordField id="account-password" value={pw} onChange={setPw} />
          <button type="submit" className="btn btn--primary" disabled={busy || !okEmail || !pw}>
            <span>{busy ? "Signing in…" : "Sign in"}</span>
          </button>
          <span className="account__links">
            <button type="button" className="link link--inline" onClick={() => go("forgot")}>
              Forgot your password?
            </button>
          </span>
        </form>
      ) : mode === "create" ? (
        <form className="account__form" onSubmit={(e) => (e.preventDefault(), void run(() => signUpPassword(email, pw)))}>
          {emailField}
          <label className="field-label" htmlFor="account-new-password">
            Password · at least {MIN_PASSWORD} characters
          </label>
          <PasswordField id="account-new-password" value={pw} onChange={setPw} create />
          <span id="account-new-password-help" className={pw && pw.length < MIN_PASSWORD ? "note-line" : "dim"}>
            {pw && pw.length < MIN_PASSWORD ? `${MIN_PASSWORD - pw.length} more character${MIN_PASSWORD - pw.length === 1 ? "" : "s"}.` : "Your device can remember it for you."}
          </span>
          <TermsSummary agreed={agreed} onAgree={setAgreed} />
          <button type="submit" className="btn btn--primary" disabled={busy || !okEmail || pw.length < MIN_PASSWORD || !agreed}>
            <span>{busy ? "Creating…" : "Create my account"}</span>
          </button>
        </form>
      ) : mode === "forgot" ? (
        <form
          className="account__form"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              const r = await resetPassword(email);
              if (r) setErr(r);
              else setSent(email.trim());
            });
          }}
        >
          <p>
            <b>Forgot your password?</b> We'll email you a reset link. Set the new password in your browser, then come back and sign in here.
          </p>
          {emailField}
          <button type="submit" className="btn btn--primary" disabled={busy || !okEmail}>
            <span>{busy ? "Sending…" : sent ? "Send it again" : "Email me a reset link"}</span>
          </button>
          {sent ? (
            <p className="verdict verdict--ok" role="status">
              If <b>{sent}</b> has an account, a reset link is on its way. Check your inbox (and spam).
            </p>
          ) : null}
        </form>
      ) : (
        <form className="account__form" onSubmit={(e) => (e.preventDefault(), void run(() => sendLink(email, agreed)))}>
          <p>
            <b>Sign in with an email link.</b> No password: we email you a link that signs you in on this device.
          </p>
          <p className="dim">On an iPhone home-screen app the link opens in Safari, so use your password there.</p>
          {emailField}
          <TermsSummary agreed={agreed} onAgree={setAgreed} />
          <button type="submit" className="btn btn--primary" disabled={busy || !okEmail || !agreed}>
            <span>Email me a sign-in link</span>
          </button>
        </form>
      )}
      {mode === "signin" || mode === "create" ? (
        <>
          <OrLine />
          <GoogleButton agreed={mode === "create" && agreed} />
        </>
      ) : null}
      {err || cloud.error ? (
        <p className="note-line" role="alert">
          {err || cloud.error}
        </p>
      ) : null}
      <span className="account__links">
        {mode === "link" || mode === "forgot" ? (
          <button type="button" className="link link--inline" onClick={() => go("signin")}>
            Back to sign in with a password
          </button>
        ) : (
          <button type="button" className="link link--inline" onClick={() => go("link")}>
            Email me a sign-in link instead
          </button>
        )}
      </span>
      <p className="dim">You can delete the account at any time. {privacy}</p>
    </div>
  );
}

/** Signed in: set (or change) a password, e.g. for an account made with an email link. */
function SetPassword() {
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <details className="sheet sheet--inner set-pw" open={open} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
      <summary>Set a password ▾</summary>
      <form
        className="account__form"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const r = await setPassword(pw);
          setBusy(false);
          setMsg(r ? { ok: false, text: r } : { ok: true, text: "Password saved. You can now sign in with your email and this password, also in the home-screen app." });
          if (!r) setPw("");
        }}
      >
        <p className="dim">Sign in with a password next time instead of an email link. It is the same account.</p>
        <label className="field-label" htmlFor="set-password">
          New password · at least {MIN_PASSWORD} characters
        </label>
        <PasswordField id="set-password" value={pw} onChange={setPw} create />
        <span id="set-password-help" className="dim">
          Your device can remember it for you.
        </span>
        <button type="submit" className="btn btn--primary" disabled={busy || pw.length < MIN_PASSWORD}>
          <span>{busy ? "Saving…" : "Save the password"}</span>
        </button>
        {msg ? (
          <p className={msg.ok ? "verdict verdict--ok" : "note-line"} role="status">
            {msg.text}
          </p>
        ) : null}
      </form>
    </details>
  );
}

/** "Animated banners & medallion": the banners' cloth waves and the VS medallion's motion (off: both still). Reduced
 * motion always wins. */
function WaveToggle() {
  const on = useWave();
  return (
    <button type="button" role="switch" aria-checked={on} className={`toggle${on ? " toggle--on" : ""}`} onClick={() => setWave(!on)}>
      <span className="toggle__text">
        <b>Animated banners &amp; medallion</b>
        <span className="dim">The army banners wave in the wind and the VS medallion turns. Off, or "reduce motion" on your device = both still.</span>
      </span>
      <span className="toggle__knob" aria-hidden="true" />
    </button>
  );
}

function MoveByPick() {
  const m = useMoveBy();
  return <Seg label="Move by" value={m} onChange={setMoveBy} options={MOVE_BY} />;
}

/** Daily game notifications, for signed-in players with a username (the only ones who can play Daily games). */
function Notifications() {
  const cloud = useCloud();
  if (cloud.status !== "signed-in" || !cloud.profile?.username) return null;
  return (
    <>
      <h2 className="display-h" id="settings-notifications">
        Notifications
      </h2>
      <PushToggle />
    </>
  );
}
