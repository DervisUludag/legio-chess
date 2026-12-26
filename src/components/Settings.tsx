import { useState } from "react";
import { Logo } from "./Ui";
import { PIECE_SETS, setPieceSet, usePieceSet } from "../lib/pieces";
import { pieceUrl } from "../lib/pieces";
import { HAS_METAL, savedMetal, setMetal, setTheme, savedTheme, THEMES, type ThemeId } from "../lib/theme";

export function Settings({ onBack }: { onBack: () => void }) {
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
      <header className="screen-head">
        <Logo />
        <h1 className="screen-title">Settings</h1>
        <button type="button" className="btn btn--sm" onClick={onBack}>
          Done
        </button>
      </header>

      <h2 className="display-h">Theme</h2>
      <div className="themes" role="radiogroup" aria-label="Theme">
        {THEMES.map((t) => (
          <button key={t.id} type="button" role="radio" aria-checked={theme === t.id} className={`theme-card${theme === t.id ? " theme-card--on" : ""}`} onClick={() => pick(t.id)}>
            <span className="theme-card__sw" aria-hidden="true">
              {t.swatch.map((c) => (
                <i key={c} style={{ background: c }} />
              ))}
            </span>
            <b>{t.label}</b>
            <span>{t.note}</span>
          </button>
        ))}
      </div>
      {HAS_METAL[theme] ? (
        <button type="button" role="switch" aria-checked={metal} className={`toggle${metal ? " toggle--on" : ""}`} onClick={toggleMetal}>
          <span className="toggle__text">
            <b>Metallic finish</b>
            <span className="dim">{theme === "steel" || theme === "ice" ? "Polished steel" : theme === "neon" ? "Chrome and glow" : "Polished gold"}: frame, rims, enamel buttons. Off = flat colours.</span>
          </span>
          <span className="toggle__knob" aria-hidden="true" />
        </button>
      ) : null}
      <p className="dim">Saved on this device. Dark is the default.</p>

      <h2 className="display-h">Pieces</h2>
      <div className="themes themes--2" role="radiogroup" aria-label="Piece set">
        {PIECE_SETS.map((p) => (
          <button key={p.id} type="button" role="radio" aria-checked={pieces === p.id} className={`theme-card${pieces === p.id ? " theme-card--on" : ""}`} onClick={() => setPieceSet(p.id)}>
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

      <h2 className="display-h">About</h2>
      <p>
        <strong>Legio Chess</strong> is a free companion app to the Decide in 3 chess shorts. Build armies, let Stockfish play both sides, and try the
        battles yourself. Everything runs in your browser: no account, no tracking, no ads.
      </p>

      <h2 className="display-h">Open source</h2>
      <p>
        This app is free software under the <strong>GNU General Public License v3</strong>. The full source code is published with the app (see LICENSE and the
        README in the repository).
      </p>

      <h2 className="display-h">Credits</h2>
      <ul className="credits">
        <li>
          <strong>Stockfish 19</strong>: chess engine, © the Stockfish developers, GPL-3.0. Runs as a separate program (a Web Worker) and talks to the app over UCI.{" "}
          <a href="https://stockfishchess.org" target="_blank" rel="noreferrer">stockfishchess.org</a> · source:{" "}
          <a href="https://github.com/official-stockfish/Stockfish" target="_blank" rel="noreferrer">github.com/official-stockfish/Stockfish</a>
        </li>
        <li>
          <strong>Stockfish.js</strong>: the WebAssembly build of Stockfish by Nathan Rugg and contributors, GPL-3.0.{" "}
          <a href="https://github.com/nmrugg/stockfish.js" target="_blank" rel="noreferrer">github.com/nmrugg/stockfish.js</a> · licence text:{" "}
          <a href="/engine/Copying.txt">engine/Copying.txt</a>
        </li>
        <li>
          <strong>chess.js</strong>: move generation and validation, © Jeff Hlywa, BSD-2-Clause.{" "}
          <a href="https://github.com/jhlywa/chess.js" target="_blank" rel="noreferrer">github.com/jhlywa/chess.js</a>
        </li>
        <li>
          <strong>Board</strong>: our own component (no third-party board library).
        </li>
        <li>
          <strong>Chess pieces</strong>: the default "Legion" set was made for this app (design-lab/fable/pieces). The optional "Classic" set is "cburnett" by Colin M.L. Burnett, CC BY-SA 3.0, as distributed by Lichess.{" "}
          <a href="https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces" target="_blank" rel="noreferrer">Wikimedia Commons</a> ·{" "}
          <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer">licence</a>
        </li>
        <li>
          <strong>Fonts</strong>: Cinzel (Natanael Gama), Cormorant Garamond (Christian Thalmann) and Inter (Rasmus Andersson), SIL Open Font License 1.1, bundled through Fontsource.
        </li>
        <li>
          <strong>Design</strong>: "Aquila Colours" (C5) themes Dark, Light and Steel, made for this app.
        </li>
        <li>
          <strong>React</strong> (MIT) and <strong>Vite</strong> (MIT).
        </li>
      </ul>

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
