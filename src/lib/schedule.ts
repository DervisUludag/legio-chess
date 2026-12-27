// "Today's battle" (Derviş, 28 Dec 2026). On the day a "Who Wins?" short goes out, Today's battle is that short's
// battle, for 24 h from its publish time. On other days it is drawn from all battles (the shorts' battles and the
// daily pool) by a deterministic shuffle of the UTC day, so everyone sees the same battle, it never repeats on two
// consecutive days, and it changes at the same moment for everyone (UTC midnight, or when a short's window
// starts or ends). The pick is stored per battle day: dwi3.daily.<UTC day>, and dwi3.daily.<day>.<slug> for a short.
import { PRESETS, presetBySlug, type Preset } from "./battles";
import { DAILY_POOL } from "./dailyPool";

/**
 * The channel's "Who Wins?" shorts: Phoenix publish time (MST, UTC−7, no daylight saving), episode, battle slug.
 * One line per short; add new ones at the end. (Already out before this list: 24 Dec CHS-007, 25 Dec CHS-008,
 * 26 Dec CHS-002.)
 */
export const VIDEO_DAYS: [phoenix: string, episode: string, slug: string][] = [
  ["2026-12-29 12:00", "CHS-015", "queen-vs-knight-bishop-3-pawns"],
  ["2027-01-02 15:00", "CHS-006", "8-pawns-vs-queen"],
  ["2027-01-07 15:00", "CHS-012", "3-queens-vs-16-pieces"],
  ["2027-01-09 15:00", "CHS-014", "5-knights-vs-5-bishops"],
];

const DAY = 86400000;
const PHOENIX_UTC_OFFSET_H = 7;
/** "2026-12-29 12:00" in Phoenix → UTC milliseconds. */
export function phoenixToUtc(s: string): number {
  const [d, t] = s.split(" ");
  const [y, m, dd] = d.split("-").map(Number);
  const [hh, mm] = t.split(":").map(Number);
  return Date.UTC(y, m - 1, dd, hh + PHOENIX_UTC_OFFSET_H, mm);
}
export const utcDay = (ms: number) => Math.floor(ms / DAY);

const VIDEOS = VIDEO_DAYS.map(([when, episode, slug]) => ({ start: phoenixToUtc(when), episode, slug })).sort((a, b) => a.start - b.start);

/** Every battle the daily draw can pick: the shorts' battles first, then the daily pool. */
export const DAILY_BATTLES: Preset[] = [...PRESETS, ...DAILY_POOL];
const N = DAILY_BATTLES.length;

/** A small seeded PRNG (mulberry32). */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const perms = new Map<number, number[]>();
/** The battle order for one block of N days (a seeded shuffle); never starts with the previous block's last battle. */
function perm(block: number): number[] {
  const hit = perms.get(block);
  if (hit) return hit;
  const r = rng(Math.imul(block + 1, 2654435761) ^ 0x5eed);
  const p = Array.from({ length: N }, (_, i) => i);
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  const prevLast = block > 0 ? rawPerm(block - 1)[N - 1] : -1;
  if (p[0] === prevLast) [p[0], p[1]] = [p[1], p[0]];
  perms.set(block, p);
  return p;
}
/** The shuffle before the block-boundary fix (what the fix compares against). */
function rawPerm(block: number): number[] {
  const r = rng(Math.imul(block + 1, 2654435761) ^ 0x5eed);
  const p = Array.from({ length: N }, (_, i) => i);
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  return p;
}
const drawn = (day: number) => perm(Math.floor(day / N))[((day % N) + N) % N];

/** Shorts whose 24 h window touches this UTC day. */
const videosNear = (day: number) => VIDEOS.filter((v) => utcDay(v.start) >= day - 1 && utcDay(v.start) <= day + 1).map((v) => v.slug);

/**
 * The normal (non-short) battle of a UTC day: the shuffle's pick. A block never repeats a battle and the block
 * boundary is fixed, so consecutive days differ; near a short, a pick that matches the short (or a neighbour) moves on.
 */
export function normalBattle(day: number): Preset {
  const first = drawn(day);
  const near = videosNear(day);
  if (!near.includes(DAILY_BATTLES[first].slug)) return DAILY_BATTLES[first];
  const avoid = new Set([DAILY_BATTLES[drawn(day - 1)].slug, DAILY_BATTLES[drawn(day + 1)].slug, ...near]);
  for (let k = 1; k < N; k++) {
    const p = DAILY_BATTLES[(first + k) % N];
    if (!avoid.has(p.slug)) return p;
  }
  return DAILY_BATTLES[first];
}

export type Daily = {
  preset: Preset;
  /** localStorage key for the viewer's pick. */
  key: string;
  /** When Today's battle changes next (UTC ms). */
  endsAt: number;
  /** Set while a short's battle is Today's battle. */
  video: { episode: string; slug: string } | null;
};

/** Today's battle at a moment (default now). */
export function dailyBattle(now = Date.now()): Daily {
  const v = VIDEOS.find((x) => now >= x.start && now < x.start + DAY);
  if (v) {
    const preset = presetBySlug(v.slug) ?? DAILY_BATTLES[0];
    return { preset, key: `dwi3.daily.${utcDay(v.start)}.${v.slug}`, endsAt: v.start + DAY, video: { episode: v.episode, slug: v.slug } };
  }
  const day = utcDay(now);
  const nextVideo = VIDEOS.find((x) => x.start > now)?.start ?? Infinity;
  return { preset: normalBattle(day), key: `dwi3.daily.${day}`, endsAt: Math.min((day + 1) * DAY, nextVideo), video: null };
}

/** "7 h", "42 min" until the next battle. */
export function untilText(ms: number): string {
  const min = Math.max(1, Math.ceil(ms / 60000));
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h`;
}
