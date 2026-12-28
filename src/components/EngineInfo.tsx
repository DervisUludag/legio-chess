import { useEffect, useState } from "react";

/** (i) button + panel: what depth, thinking time and the evaluation mean. Used in Battle and Play. */
export function EngineInfo({ label = "How Stockfish thinks" }: { label?: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <>
      <button type="button" className="info-btn" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <span className="info-btn__i" aria-hidden="true">
          i
        </span>
        {label}
      </button>
      {open ? (
        <div className="modal" role="dialog" aria-modal="true" aria-label="How Stockfish thinks" onClick={() => setOpen(false)}>
          <div className="modal__body info" onClick={(e) => e.stopPropagation()}>
            <h2>How Stockfish thinks</h2>
            <h3>Depth</h3>
            <p>
              Depth is how far Stockfish looks ahead, counted in <b>plies</b>. One ply is one move by one side, so depth 12 means six moves each.
            </p>
            <ul>
              <li>
                <b>Depth 12</b> is fast: about 19,000 positions from the start position, a blink on a phone. It is already stronger than almost every human.
              </li>
              <li>
                <b>Depth 20–22</b> is close to full strength: about 560,000 positions at 20 and 1.5 million at 22. That takes seconds per move on a phone.
              </li>
              <li>Some lines go deeper than the nominal depth, so depth is a guide, not a wall.</li>
            </ul>
            <p>
              For every battle from the shorts, we checked the starting position at <b>depth 22</b> before the video: that is the number quoted in the lessons.
            </p>
            <h3>Fast, Normal, Deep</h3>
            <p>
              These set how long each engine thinks per move (8k, 30k or 120k positions). More thinking = stronger, slower games. It does not change how fast the moves are{" "}
              <b>shown</b>: that is the watch speed.
            </p>
            <h3>Reading the evaluation</h3>
            <ul>
              <li>
                <b>Above 0 = White side better</b>, below 0 = Black side better. 0.0 usually means a draw.
              </li>
              <li>
                For current Stockfish (since 15.1), <b>+1.0 means about a 50 % chance to win</b> in Stockfish-vs-Stockfish play. It is a win probability scale, not a count of
                pawns.
              </li>
              <li>"Mate" means Stockfish sees a forced checkmate.</li>
            </ul>
            <p className="dim">Our measurement: Stockfish 19, 1 thread, Hash 64, start position (25 Dec 2026). Sources: Stockfish FAQ and UCI docs.</p>
            <button type="button" className="btn" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
