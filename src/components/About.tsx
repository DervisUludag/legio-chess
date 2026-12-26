export function About() {
  return (
    <section className="view about">
      <div className="titlebar">
        <h1>About and credits</h1>
      </div>
      <p>
        <strong>Decide in 3: Who Wins?</strong> is a free companion app to the Decide in 3 chess shorts. Build armies, let Stockfish play both sides, and try the
        battles yourself. Everything runs in your browser: no account, no tracking, no ads.
      </p>

      <h2 className="section-title">Open source</h2>
      <p>
        This app is free software under the <strong>GNU General Public License v3</strong>. The full source code is published with the app (see LICENSE and the
        README in the repository).
      </p>

      <h2 className="section-title">Credits</h2>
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
          <strong>Chess pieces</strong>: "cburnett" set by Colin M.L. Burnett, CC BY-SA 3.0, as distributed by Lichess.{" "}
          <a href="https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces" target="_blank" rel="noreferrer">Wikimedia Commons</a> ·{" "}
          <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer">licence</a>
        </li>
        <li>
          <strong>React</strong> (MIT) and <strong>Vite</strong> (MIT).
        </li>
      </ul>

      <h2 className="section-title">Sources for the lessons</h2>
      <ul className="credits">
        <li>FIDE Laws of Chess (from 1 January 2023), art. 3.8.2 (castling).</li>
        <li>Larry Kaufman, "The Evaluation of Material Imbalances", Chess Life, March 1999.</li>
        <li>Stockfish FAQ and UCI documentation, official-stockfish.github.io.</li>
      </ul>
      <p className="hint">Engine games here are fast and run on your device. They are a fun test, not a proof.</p>
    </section>
  );
}
