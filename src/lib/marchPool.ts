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
  // chapter IV Aegyptus (scripts/aegyptus-pick.mjs, 28 Dec 2026)
  harbour: { bands: [2], ids: ["4UG3S", "NOmrL", "CjVA6"], theme: "Defence", intro: ["First ask: what does the other side threaten?", "Then find the one move that meets it. Often it is not the move you wanted to play."] },
  palace: { bands: [2, 3], ids: ["2Fq0j", "Vba5W", "lcQfz"], theme: "In-between move" },
  canal: { bands: [2, 3], ids: ["931pa", "4cHaw", "bWMCr"], theme: "Deflection", intro: ["Deflection: force a defender to leave the square or line it guards.", "Then take what it was guarding."] },
  library: { bands: [2, 3], ids: ["c1wwA", "LkUSY", "Q5ifh"], theme: "Decoy", intro: ["A decoy (attraction): lure a piece, often the king, onto a square with a sacrifice.", "On that square it can be forked, pinned or mated."] },
  causeway: { bands: [2], ids: ["C5jw3", "6eUMf", "s92AG"], theme: "Clearance or interference", intro: ["Clearance: move your own piece out of the way, with tempo, to open a line or a square.", "Interference: put a piece between an enemy piece and what it defends."] },
  granary: { bands: [3], ids: ["G47rR", "O9vPk", "ojvg9"], theme: "Overloaded defender", intro: ["An overloaded defender guards two things at once.", "Attack one of them: when it answers, the other falls."] },
  "greek-gift": { bands: [1, 2, 4], ids: ["Ozlmc", "XjUlZ", "hMKYb"], theme: "Bishop sacrifice", intro: ["The Greek gift: Bxh7+ (Bxh2+ for Black). The king takes, and the knight and queen join the attack.", "It works when the knight can reach g5 (g4) and the queen the h-file, and the defence can't bring help in time."] },
  nile: { bands: [3], ids: ["RSfh4", "cFGI9", "PvF9D", "KrjxW", "xw8Ys"], theme: "Attack or defence" },
  // chapter V Germania (scripts/germania-pick.mjs, 28 Dec 2026)
  watchtower: { bands: [2, 3], ids: ["KFuh8", "lI02H", "MxxgM"], theme: "Rook ending", intro: ["Rooks belong behind passed pawns: behind your own to push it, behind the enemy's to stop it.", "An active rook is worth a pawn: look for checks and for the rook's way behind the pawns."] },
  breakthrough: { bands: [2, 3], ids: ["iLXDI", "mM5cd", "kUro9"], theme: "Pawn ending", intro: ["In a pawn ending every tempo counts: count the moves to queen for both sides.", "A breakthrough: give one pawn (or two) so that another runs free."] },
};

/** Alesia (chapter II boss): a pool combination (a skewer, rated 1157), then the win against the Miles bot. */
export const ALESIA = { bands: [2], id: "s0IeN" };
