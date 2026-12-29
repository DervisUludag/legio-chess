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
export function readUrl(): { battle?: Battle; view: View; watch?: boolean; notFound?: boolean; room?: string; signin?: boolean; friend?: string; game?: string } {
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
  const view = (q.get("view") as View) || undefined;
  const preset = presetBySlug(q.get("battle"));
  // One tap from a short: ?battle=<slug>&watch=1 starts 2 fast games at once (the flag is used once:
  // writeUrl drops it from the address bar, so Back or a reload never restarts the fight).
  if (preset && q.get("watch") === "1") return { battle: battleFromPreset(preset), view: "sim", watch: true };
  if (preset) return { battle: battleFromPreset(preset), view: view ?? "build" };
  if (q.get("battle") && q.get("watch") === "1") return { view: "home", notFound: true };
  const fen = q.get("fen");
  if (fen) {
    try {
      return { battle: customBattle(fromFen(fen)), view: view ?? "build" };
    } catch {
      /* ignore broken links */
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

export function writeUrl(b: Battle | null, view: View, room?: string, game?: string) {
  if (view === "online" && room) return window.history.replaceState(null, "", `/?room=${room}`);
  if (view === "daily" && game) return window.history.replaceState(null, "", `/?view=daily&game=${game}`);
  const plain = view === "about" || view === "icons" || view === "friends" || view === "xp";
  const url = b && view !== "home" && !plain ? battleLink(b, view) : plain ? `/?view=${view}` : "/";
  window.history.replaceState(null, "", url.replace(window.location.origin, ""));
}
