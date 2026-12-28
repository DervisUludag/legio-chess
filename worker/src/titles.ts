// Titles next to names (Derviş, 28 Dec 2026): the Aquilifer mark and the Roman rank, kept in profiles
// (migrations/0004_titles.sql) and returned with the friends list, the weekly board and the global board.
// The app reports {aquilifer, rank} with each cloud save, but the server never stores a title the saved progress
// doesn't back: Aquilifer needs the Eagles boss stitch in the save, the rank must match the saved XP. Anything else
// is refused (and the backed value is stored instead).
import type { AccountEnv } from "./account";

/** The same thresholds as the app's RANKS (src/lib/xp.ts). */
export const RANKS = [
  ["Tiro", 0],
  ["Miles", 100],
  ["Immunis", 300],
  ["Tesserarius", 700],
  ["Optio", 1300],
  ["Signifer", 2200],
  ["Centurio", 3500],
  ["Primus Pilus", 5500],
  ["Tribunus", 8500],
  ["Legatus", 13000],
] as const;

export type Titles = { aquilifer: boolean; rank: string };

/** What a saved progress object backs. */
export function backed(data: unknown): Titles {
  const d = (data ?? {}) as { xp?: unknown; stitches?: Record<string, unknown> };
  const eagles = d.stitches && typeof d.stitches === "object" ? d.stitches.eagles : undefined;
  const xp = Math.max(0, Math.floor(Number(d.xp) || 0));
  let rank: string = RANKS[0][0];
  for (const [name, at] of RANKS) if (xp >= at) rank = name;
  return { aquilifer: Array.isArray(eagles) && eagles.length > 0, rank };
}

/** Checks the app's claim against the save: returns the titles to store and what was refused. */
export function judge(data: unknown, claim: unknown): Titles & { refused: string[] } {
  const b = backed(data);
  const c = (claim ?? {}) as { aquilifer?: unknown; rank?: unknown };
  const refused: string[] = [];
  if (c.aquilifer === true && !b.aquilifer) refused.push("aquilifer");
  if (c.rank !== undefined && c.rank !== b.rank) refused.push("rank");
  return { ...b, refused };
}

export async function storeTitles(env: AccountEnv, id: string, t: Titles) {
  await env.DB.prepare("UPDATE profiles SET aquilifer = ?, rank_name = ? WHERE user_id = ?").bind(t.aquilifer ? 1 : 0, t.rank, id).run();
}

/** The titles for a new profile, from the progress saved before the username was picked. */
export async function titlesFromSave(env: AccountEnv, id: string): Promise<Titles> {
  const row = await env.DB.prepare("SELECT data FROM progress WHERE user_id = ?").bind(id).first<{ data: string }>();
  try {
    return backed(row ? JSON.parse(row.data) : null);
  } catch {
    return backed(null);
  }
}

/** The public shape next to a name. */
export const pubTitles = (r: { aquilifer?: number | null; rank_name?: string | null }) => ({ aquilifer: Boolean(r.aquilifer), rank: r.rank_name ?? null });
