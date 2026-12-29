// Progress as one object (the same keys as the backup code), and the merge used by cloud save:
// nothing earned on either device is lost.
import { notifyProgress } from "./xp";
import { parseLadder, type LadderState } from "./ladder";
import { avatarPick, loadAvatarPick } from "./avatars";

export type Progress = {
  xp: number;
  xpLog: { t: string; xp: number; at: number }[];
  lamps: { days: Record<string, "gold" | "bronze" | "grey">; best: number; extras: string[] };
  stitches: Record<string, string[]>;
  puzzles: string[];
  /** The opponent ladder (levels round); missing in saves made before it. */
  ladder?: LadderState;
  /** The puzzle rating (pool training); the save keeps only the last 300 rated ids (32 KB limit). */
  puzzleRating?: TrainingSave;
  /** The chosen avatar and when (the newer choice wins); missing until one is chosen. */
  avatar?: { id: string; at: number };
};
type TrainingSave = { r: number; rd: number; at: number; n: number; last: number[]; seen: string[] };
const SEEN_SYNC = 300;
function parseTraining(v: unknown): TrainingSave | undefined {
  const t = v as Partial<TrainingSave> | null;
  if (!t || typeof t.r !== "number" || typeof t.n !== "number") return undefined;
  return { r: t.r, rd: Number(t.rd) || 350, at: Number(t.at) || 0, n: t.n, last: Array.isArray(t.last) ? t.last.slice(-30) : [], seen: Array.isArray(t.seen) ? t.seen.slice(-SEEN_SYNC) : [] };
}

const parse = <T>(k: string, fallback: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v === null ? fallback : (JSON.parse(v) as T);
  } catch {
    return fallback;
  }
};

export function readLocal(): Progress {
  const lamps = parse<Partial<Progress["lamps"]>>("legio.lamps", {});
  return {
    xp: Math.max(0, Math.floor(Number(localStorage.getItem("legio.xp")) || 0)),
    xpLog: Array.isArray(parse("legio.xpLog", [])) ? parse("legio.xpLog", []) : [],
    lamps: {
      days: lamps.days && typeof lamps.days === "object" ? lamps.days : {},
      best: Number(lamps.best) || 0,
      extras: Array.isArray(lamps.extras) ? lamps.extras : [],
    },
    stitches: parse<Record<string, string[]>>("legio.stitches", {}),
    puzzles: Array.isArray(parse("legio.puzzles", [])) ? parse("legio.puzzles", []) : [],
    ladder: parseLadder(parse("legio.ladder", null)) ?? undefined,
    puzzleRating: parseTraining(parse("legio.puzzleRating", null)),
    ...(avatarPick() ? { avatar: avatarPick()! } : {}),
  };
}

export function writeLocal(p: Progress) {
  localStorage.setItem("legio.xp", String(p.xp));
  localStorage.setItem("legio.xpLog", JSON.stringify(p.xpLog));
  localStorage.setItem("legio.lamps", JSON.stringify(p.lamps));
  localStorage.setItem("legio.stitches", JSON.stringify(p.stitches));
  localStorage.setItem("legio.puzzles", JSON.stringify(p.puzzles));
  if (p.ladder) localStorage.setItem("legio.ladder", JSON.stringify(p.ladder));
  if (p.puzzleRating) {
    // keep this device's longer list of rated ids, add the other device's
    const mine = parse<{ seen?: string[] }>("legio.puzzleRating", {});
    const seen = [...new Set([...(Array.isArray(mine.seen) ? mine.seen : []), ...p.puzzleRating.seen])].slice(-5000);
    localStorage.setItem("legio.puzzleRating", JSON.stringify({ ...p.puzzleRating, seen }));
  }
  loadAvatarPick(p.avatar);
  notifyProgress();
}

const union = (a: string[] = [], b: string[] = []) => [...new Set([...a, ...b])];
const LAMP_RANK = { gold: 3, bronze: 2, grey: 1 } as const;

/**
 * XP: the higher total (XP from two devices is not added, so a backup restored twice can't double it);
 * stitches, puzzles, extras: union; lamps: every lit day, the better lamp on the same day; best: max;
 * ladder: the most recent game's step (it can go down as well as up), the best step ever reached on either.
 */
export function merge(a: Progress, b: Progress | null): Progress {
  if (!b) return a;
  const days: Progress["lamps"]["days"] = { ...(b.lamps?.days ?? {}) };
  for (const [d, l] of Object.entries(a.lamps.days)) if (!days[d] || LAMP_RANK[l] > LAMP_RANK[days[d]]) days[d] = l;
  const stitches: Record<string, string[]> = { ...(b.stitches ?? {}) };
  for (const [k, v] of Object.entries(a.stitches)) stitches[k] = union(v, stitches[k]);
  const seen = new Set<string>();
  const xpLog = [...a.xpLog, ...(b.xpLog ?? [])]
    .filter((e) => {
      const key = `${e.at}|${e.t}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((x, y) => y.at - x.at)
    .slice(0, 50);
  return {
    xp: Math.max(a.xp, Number(b.xp) || 0),
    xpLog,
    lamps: { days, best: Math.max(a.lamps.best, Number(b.lamps?.best) || 0), extras: union(a.lamps.extras, b.lamps?.extras) },
    stitches,
    puzzles: union(a.puzzles, b.puzzles),
    ladder: mergeLadder(a.ladder, parseLadder(b.ladder) ?? undefined),
    puzzleRating: mergeTraining(a.puzzleRating, parseTraining(b.puzzleRating)),
    ...(newerAvatar(a.avatar, b.avatar) ? { avatar: newerAvatar(a.avatar, b.avatar) } : {}),
  };
}

const newerAvatar = (a?: { id: string; at: number }, b?: { id: string; at: number }) => {
  const ok = (x?: { id: string; at: number }) => (x && typeof x.id === "string" && Number.isFinite(x.at) ? x : undefined);
  const x = ok(a);
  const y = ok(b);
  if (!x || !y) return x ?? y;
  return y.at > x.at ? y : x;
};

/** The rating of the device with more rated attempts (the newer one on a tie); rated ids from both. */
function mergeTraining(a?: TrainingSave, b?: TrainingSave): TrainingSave | undefined {
  if (!a || !b) return a ?? b;
  const lead = b.n > a.n || (b.n === a.n && b.at > a.at) ? b : a;
  return { ...lead, seen: [...new Set([...a.seen, ...b.seen])].slice(-SEEN_SYNC) };
}

function mergeLadder(a?: LadderState, b?: LadderState): LadderState | undefined {
  if (!a || !b) return a ?? b;
  const newer = b.at > a.at ? b : a;
  return { ...newer, best: Math.max(a.best, b.best, newer.step) };
}

export const same = (a: Progress, b: Progress) => JSON.stringify(a) === JSON.stringify(b);
