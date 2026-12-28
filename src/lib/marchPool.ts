// March stops that use the rated pool (docs/MARCH_PLAN.md §5, source P): a fixed set of pool puzzles per stop
// (scripts/gallia-pick.mjs picked them by pack and rating), so the stitches are the same for everyone. The band
// files load only when the stop opens.
export type PoolStop = { bands: number[]; ids: string[]; theme: string; intro?: string[] };

export const MARCH_POOL: Record<string, PoolStop> = {
  rhone: { bands: [1], ids: ["p7TIa", "probA", "6YDAz"], theme: "Fork", intro: ["A fork attacks two things with one move.", "The knight is the best forker: it jumps, and its attack can't be blocked."] },
  bibracte: { bands: [1, 2], ids: ["RgD5f", "ptbp6", "rRpT1"], theme: "Fork" },
  aedui: { bands: [1], ids: ["ZsgRy", "3YKR7", "5SxKN"], theme: "Pin", intro: ["A pin: a piece can't move because a bigger one stands behind it.", "Pinned to the king, it can't move at all (an absolute pin)."] },
  sequani: { bands: [2], ids: ["73Wh4", "iIJ6X", "IkvBZ"], theme: "Pin" },
  belgae: { bands: [2], ids: ["G1MMD", "vSHSm", "OBWjx"], theme: "Skewer" },
  veneti: { bands: [2], ids: ["RnLqb", "KsVsl", "PGsky"], theme: "Remove the defender" },
  avaricum: { bands: [2], ids: ["ju72b", "r9cDE", "hpZMl"], theme: "Trapped piece" },
  gergovia: { bands: [2], ids: ["6lW1M", "QWvd5", "yZd65", "9KrqU", "hPHLa"], theme: "Fork, pin or skewer" },
  // chapter III Britannia (scripts/britannia-pick.mjs, 28 Dec 2026)
  cliffs: { bands: [2], ids: ["PeBve", "AaMPp", "8PHlY"], theme: "Discovered attack", intro: ["A discovered attack: one piece moves out of the way, and the piece behind it attacks.", "The piece that moves can make its own threat too: two attacks with one move."] },
  dubris: { bands: [2], ids: ["TCbUj", "ADLMo", "D0APZ"], theme: "Double check", intro: ["Discovered check: the moving piece uncovers a check from the one behind it.", "Double check: both pieces give check at once. No block and no capture stops two checks: the king must move."] },
  surf: { bands: [1, 2], ids: ["5b2vZ", "0kB2g", "x1LVd"], theme: "Back-rank mate" },
  cassivellaunus: { bands: [1, 2], ids: ["mHtuG", "VNzDl", "Kp5Sp"], theme: "Mating net", intro: ["Anastasia's mate: a knight takes the king's last squares, a rook or queen mates along the edge.", "The Arabian mate: a rook next to the king in the corner, guarded by a knight."] },
  chariots: { bands: [1, 2], ids: ["EKnxH", "7lFqZ", "aftj6"], theme: "Queen mate" },
  ford: { bands: [2, 3], ids: ["4NwJW", "WKBJY", "bLWkN", "6dXdJ", "horHc"], theme: "Mate in 2" },
};

/** Alesia (chapter II boss): a pool combination (a skewer, rated 1157), then the win against the Miles bot. */
export const ALESIA = { bands: [2], id: "s0IeN" };
