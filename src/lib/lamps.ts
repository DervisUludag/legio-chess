// Seven Lamps (docs/design/PUZZLES_RANKS.md §2). Local only: legio.lamps.
// The first daily-puzzle solve of a local day lights that day's lamp: gold (no hint), bronze
// (hint used) or grey (answer shown: the day counts, no XP). Seven in a row complete a span.
import { award, localDay, notifyProgress } from "./xp";
import { XP_RULES } from "./xpRules";

export type Lamp = "gold" | "bronze" | "grey";
type Store = { days: Record<string, Lamp>; best: number; extras: string[] };

const KEY = "legio.lamps";

function read(): Store {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return {
      days: v && typeof v.days === "object" && v.days ? v.days : {},
      best: Number(v?.best) || 0,
      extras: Array.isArray(v?.extras) ? v.extras.filter((x: unknown) => typeof x === "string") : [],
    };
  } catch {
    return { days: {}, best: 0, extras: [] };
  }
}
const write = (s: Store) => localStorage.setItem(KEY, JSON.stringify(s));

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export type LampSlot = { date: Date; key: string; lamp: Lamp | null; today: boolean };

/** Streak, the current span's seven slots, completed spans and the best. */
export function lampState(now = new Date()) {
  const s = read();
  const today = addDays(now, 0);
  const todayKey = localDay(today);
  const litToday = Boolean(s.days[todayKey]);
  // The streak stays alive until the end of today: count back from today if lit, else yesterday.
  const anchor = litToday ? today : addDays(today, -1);
  let streak = 0;
  while (s.days[localDay(addDays(anchor, -streak))]) streak++;
  let inSpan = streak % 7;
  if (litToday && streak > 0 && inSpan === 0) inSpan = 7;
  const start = inSpan > 0 ? addDays(anchor, -(inSpan - 1)) : today;
  const slots: LampSlot[] = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(start, i);
    const key = localDay(date);
    return { date, key, lamp: s.days[key] ?? null, today: key === todayKey };
  });
  const spans = Math.floor(streak / 7);
  return { streak, inSpan, spans, best: Math.max(s.best, spans), slots, today: s.days[todayKey] ?? null, extras: s.extras };
}

/** Lights today's lamp (first solve only). XP: gold 20, bronze 12, grey 0; a full span +50. */
export function lightToday(lamp: Lamp): boolean {
  const s = read();
  const key = localDay();
  if (s.days[key]) return false;
  s.days[key] = lamp;
  write(s);
  const st = lampState();
  if (st.spans > s.best) write({ ...s, best: st.spans });
  if (lamp === "gold") award("Daily puzzle · gold lamp", XP_RULES.lampGold);
  if (lamp === "bronze") award("Daily puzzle · bronze lamp", XP_RULES.lampBronze);
  if (st.streak > 0 && st.streak % XP_RULES.spanLength === 0) award(`Span complete · ${XP_RULES.spanLength} lamps`, XP_RULES.span);
  notifyProgress();
  return true;
}

/** Extra puzzles (not today's): 10 XP without a hint, 5 with one, once per puzzle. */
export function solveExtra(id: string, hinted: boolean) {
  const s = read();
  if (s.extras.includes(id)) return false;
  s.extras.push(id);
  write(s);
  award(hinted ? "Extra puzzle · hint" : "Extra puzzle", hinted ? XP_RULES.extraHint : XP_RULES.extra);
  return true;
}
