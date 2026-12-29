// What the app reports with each cloud save for the titles next to its name (worker/src/titles.ts checks it against
// the saved progress): Aquilifer from the Eagles boss stitch, the rank from the XP.
import type { Progress } from "./merge";
import { RANKS, rankIndex } from "./xp";

export const titlesOf = (p: Progress) => ({ aquilifer: (p.stitches?.eagles?.length ?? 0) > 0, rank: RANKS[rankIndex(p.xp)].name as string, avatar: p.avatar?.id ?? null });
