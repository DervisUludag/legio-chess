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

/** Avatars (src/lib/avatars.ts): the rank index that opens each one; -1 = the Aquilifer title. */
export const AVATAR_RANK: Record<string, number> = {
  "tiro-recruit": 0,
  "tiro-slinger": 0,
  "tiro-archer": 0,
  "miles-helmet": 1,
  "miles-pilum": 1,
  "miles-shield": 1,
  "immunis-surveyor": 2,
  "immunis-medic": 2,
  "immunis-engineer": 2,
  "tesserarius-tablet": 3,
  "tesserarius-lantern": 3,
  "tesserarius-gate": 3,
  "optio-deputy": 4,
  "optio-escort": 4,
  "optio-guard": 4,
  "signifer-disc": 5,
  "signifer-hand": 5,
  "signifer-wreath": 5,
  "centurio-commander": 6,
  "centurio-veteran": 6,
  "centurio-officer": 6,
  "primuspilus-laurel": 7,
  "primuspilus-phalerae": 7,
  "primuspilus-torc": 7,
  "tribunus-plume": 8,
  "tribunus-stripe": 8,
  "tribunus-cuirass": 8,
  "legatus-laurel": 9,
  "legatus-cloak": 9,
  "legatus-shield": 9,
  "aquilifer": -1
};

export type Titles = { aquilifer: boolean; rank: string; avatar: string | null };

/** The avatar a save backs: the chosen one when its rank (or the Aquilifer title) is reached, else none. */
function backedAvatar(id: unknown, rank: string, aquilifer: boolean): string | null {
  if (typeof id !== "string" || !(id in AVATAR_RANK)) return null;
  const need = AVATAR_RANK[id];
  if (need < 0) return aquilifer ? id : null;
  return need <= RANKS.findIndex(([n]) => n === rank) ? id : null;
}

/** What a saved progress object backs. */
export function backed(data: unknown): Titles {
  const d = (data ?? {}) as { xp?: unknown; stitches?: Record<string, unknown>; avatar?: { id?: unknown } };
  const eagles = d.stitches && typeof d.stitches === "object" ? d.stitches.eagles : undefined;
  const xp = Math.max(0, Math.floor(Number(d.xp) || 0));
  let rank: string = RANKS[0][0];
  for (const [name, at] of RANKS) if (xp >= at) rank = name;
  const aquilifer = Array.isArray(eagles) && eagles.length > 0;
  return { aquilifer, rank, avatar: backedAvatar(d.avatar?.id, rank, aquilifer) };
}

/** Checks the app's claim against the save: returns the titles to store and what was refused. */
export function judge(data: unknown, claim: unknown): Titles & { refused: string[] } {
  const b = backed(data);
  const c = (claim ?? {}) as { aquilifer?: unknown; rank?: unknown; avatar?: unknown };
  const refused: string[] = [];
  if (c.aquilifer === true && !b.aquilifer) refused.push("aquilifer");
  if (c.rank !== undefined && c.rank !== b.rank) refused.push("rank");
  // a locked avatar (or one the save doesn't hold) is refused; friends keep seeing the default
  if (typeof c.avatar === "string" && c.avatar !== b.avatar) refused.push("avatar");
  return { ...b, refused };
}

export async function storeTitles(env: AccountEnv, id: string, t: Titles) {
  await env.DB.prepare("UPDATE profiles SET aquilifer = ?, rank_name = ?, avatar = ? WHERE user_id = ?").bind(t.aquilifer ? 1 : 0, t.rank, t.avatar, id).run();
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
export const pubTitles = (r: { aquilifer?: number | null; rank_name?: string | null; avatar?: string | null }) => ({ aquilifer: Boolean(r.aquilifer), rank: r.rank_name ?? null, avatar: r.avatar ?? null });
