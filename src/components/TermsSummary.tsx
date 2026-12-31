// The terms step (docs/SOCIAL_PLAN.md): four plain bullets and ONE required checkbox, "I am 13 or older and I agree
// to the Terms of Use and Privacy Policy". Shown before an account is created, and once to accounts made before
// this step. Playing without an account never asks any of this (under-13s play without one).
import { useId } from "react";

export function TermsSummary({ agreed, onAgree, guest }: { agreed: boolean; onAgree: (v: boolean) => void; guest?: boolean }) {
  const id = useId();
  return (
    <div className="terms-sum">
      {guest ? (
        // guest play (Random Daily): no email, no cloud save; what the opponent sees; the 30-day clean-up
        <ul>
          <li>
            <b>What we store:</b> a guest name (like Legionary_7KQ2), your Daily games and your rating. No email, no password.
          </li>
          <li>
            <b>Who sees what:</b> your opponent sees your guest name, rating, games played and the month you started. Guests are never on the global board.
          </li>
          <li>
            <b>Rules:</b> no insults, no cheating. You can block and report anyone.
          </li>
          <li>
            <b>Clean-up:</b> a guest with no activity for 30 days is deleted with its games. Add an email or a Google account in Settings to keep them.
          </li>
        </ul>
      ) : (
      <ul>
        <li>
          <b>What we store:</b> your email, your username and your progress (rank, XP, lamps, puzzles).
        </li>
        <li>
          <b>Who sees what:</b> your username and when you're online are visible to your friends. If you opt in, your username and online results appear on the global board. Nobody else can find you.
        </li>
        <li>
          <b>Rules:</b> no insults, no cheating, no offensive usernames. You can block and report anyone.
        </li>
        <li>
          <b>Your choice:</b> you can delete your account at any time in Settings.
        </li>
      </ul>
      )}
      <label className="check" htmlFor={id}>
        <input id={id} type="checkbox" checked={agreed} onChange={(e) => onAgree(e.target.checked)} />
        <span>
          I am 13 or older and I agree to the{" "}
          <a href="/terms.html" target="_blank" rel="noreferrer">
            Terms of Use
          </a>{" "}
          and{" "}
          <a href="/privacy.html" target="_blank" rel="noreferrer">
            Privacy Policy
          </a>
          .
        </span>
      </label>
    </div>
  );
}
