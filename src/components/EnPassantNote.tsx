// "That looked like a wrong move" (Derviş's son, 28 Dec 2026): when the last move was an en passant capture, for or
// against the player, one short line under the board, with the lesson one tap away.
import { openView } from "../lib/nav";

/** flags: the last move's chess.js flags ("e" = en passant). */
export function EnPassantNote({ flags }: { flags?: string }) {
  if (!flags?.includes("e")) return null;
  return (
    <p className="ep-note" role="status">
      <b>En passant:</b> a pawn that moves two squares can be taken as if it moved one.{" "}
      <button type="button" className="link link--inline" onClick={() => openView("lesson-enpassant")}>
        Learn more ›
      </button>
    </p>
  );
}
