import { Chess } from "chess.js";
import { armyName } from "./lib/army";
import { presetBySlug, type Preset } from "./lib/battles";
import { fromFen, toFen, type Board } from "./lib/position";

export type View = "home" | "build" | "play" | "sim" | "about" | "online" | "icons" | "friends" | "xp" | "daily";

export type Battle = {
  board: Board;
  title: string;
  /** Army that starts as White, and army that starts as Black. */
  nameA: string;
  nameB: string;
  preset?: Preset;
};

export const battleFromPreset = (p: Preset): Battle => ({ board: fromFen(p.fen), title: p.title, nameA: p.a, nameB: p.b, preset: p });

export const customBattle = (board: Board): Battle => {
  const nameA = armyName(board, "w");
  const nameB = armyName(board, "b");
  return { board, title: `${nameA} vs ${nameB}`, nameA, nameB };
};

/** Reads ?battle=<slug> or ?fen=<board>&view=<view> from the address bar. */
const VIEWS: readonly string[] = ["home", "build", "play", "sim", "about", "online", "icons", "friends", "xp", "daily", "learn", "puzzles"];

export function readUrl(): { battle?: Battle; view: View; watch?: boolean; notFound?: boolean; notice?: string; room?: string; signin?: boolean; friend?: string; game?: string; army?: boolean } {
  const q = new URLSearchParams(window.location.search);
  // A friend's link: ?friend=LEGIO-7KQ2 opens Friends with the request ready to send.
  const friend = (q.get("friend") ?? "").toUpperCase();
  if (/^LEGIO-[A-Z2-9]{4,6}$/.test(friend)) return { view: "friends", friend };
  // Back from the sign-in email: Settings › Save my progress finishes the sign-in.
  if (q.get("signin") === "1") return { view: "about", signin: true };
  // A friend's game link: ?room=<6-letter code>
  const room = (q.get("room") ?? "").toUpperCase();
  if (/^[A-Z2-9]{6}$/.test(room)) return { view: "online", room };
  // a Daily game (from a notification): ?view=daily&game=<id>
  const game = q.get("game") ?? "";
  if (q.get("view") === "daily" && /^[0-9a-f-]{36}$/.test(game)) return { view: "daily", game };
  if (q.get("view") === "daily") return { view: "friends" };
  const rawView = q.get("view");
  // an unknown page: Home, with a word (Codex QA L14)
  if (rawView && !VIEWS.includes(rawView)) return { view: "home", notice: "That link points to a page we don't have. Here is Home." };
  const view = (rawView as View) || undefined;
  const preset = presetBySlug(q.get("battle"));
  // One tap from a short: ?battle=<slug>&watch=1 starts 2 fast games at once (the flag is used once:
  // writeUrl drops it from the address bar, so Back or a reload never restarts the fight).
  if (preset && q.get("watch") === "1") return { battle: battleFromPreset(preset), view: "sim", watch: true };
  // Play starts from the address's army (a ?fen=…&view=play link) unless the address says &army=0: the app writes that
  // on Play while it plays normal chess, because the Battle army stays in the address on every screen and a reload of
  // Play must not start from it (monkey, 29 Dec 2026)
  const army = view === "play" && q.get("army") !== "0";
  if (preset) return { battle: battleFromPreset(preset), view: view ?? "build", army };
  if (q.get("battle") && q.get("watch") === "1") return { view: "home", notFound: true };
  const fen = q.get("fen");
  if (fen) {
    // a position link must be a legal position (both kings, …): else Home with the reason (Codex QA L08: a blank page)
    try {
      const b = customBattle(fromFen(fen));
      new Chess(toFen(b.board));
      return { battle: b, view: view ?? "build", army };
    } catch (e) {
      const why = String((e as Error).message ?? "").replace(/^Invalid FEN: /, "");
      return { view: "home", notice: `That position link can't be played${why ? ` (${why})` : ""}. Here is Home; Battle › Edit armies builds any position.` };
    }
  }
  return { view: view ?? "home" };
}

export function battleLink(b: Battle, view?: View): string {
  const q = new URLSearchParams();
  if (b.preset) q.set("battle", b.preset.slug);
  else q.set("fen", toFen(b.board).split(" ")[0]);
  if (view && view !== "build") q.set("view", view);
  return `${window.location.origin}/?${q.toString()}`;
}

export const roomLink = (code: string) => `${window.location.origin}/?room=${code}`;

export function writeUrl(b: Battle | null, view: View, room?: string, game?: string, learnSec?: string, push = false, playArmy = false) {
  // a new screen is a new history entry (Back / Forward step through screens: Codex QA L12); changes within a screen
  // (the armies while editing) replace the entry
  // a screen opened from the phone's Menu sheet takes the sheet's own entry, so one Back goes to the screen before it
  const fromMenu = Boolean((window.history.state as { legioMenu?: number } | null)?.legioMenu);
  const set = (url: string): void => (push && !fromMenu && url !== location.pathname + location.search ? window.history.pushState(null, "", url) : window.history.replaceState(null, "", url));
  // Learn keeps its section in the address, so a reload stays there (Codex QA L13)
  if ((view as string) === "learn") return set(`/?view=learn${learnSec ? `&sec=${learnSec}` : ""}`);
  if (view === "online" && room) return set(`/?room=${room}`);
  if (view === "daily" && game) return set(`/?view=daily&game=${game}`);
  const plain = view === "about" || view === "icons" || view === "friends" || view === "xp";
  const url = b && view !== "home" && !plain ? battleLink(b, view) + (view === "play" && !playArmy ? "&army=0" : "") : plain ? `/?view=${view}` : "/";
  set(url.replace(window.location.origin, ""));
}
