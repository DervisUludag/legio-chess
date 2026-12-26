// Battles from the Decide in 3 "Who Wins?" shorts. FENs copied from the channel's
// content/chess/_demo/battles.ts (Stockfish 19, depth 12, run for the videos).

export type Preset = {
  slug: string;
  episode: string;
  title: string;
  fen: string;
  /** Army names: A plays White in the original setup, B plays Black. */
  a: string;
  b: string;
  /** What happened in our video. */
  video: { winner: "A" | "B" | "draw"; reason: string };
};

export const PRESETS: Preset[] = [
  {
    slug: "queen-vs-3-minors",
    episode: "CHS-007",
    title: "Queen vs Three Minor Pieces",
    fen: "rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RN1QK2R w - - 0 1",
    a: "The Queen",
    b: "Three Minors",
    video: { winner: "B", reason: "checkmate" },
  },
  {
    slug: "queen-vs-2-rooks",
    episode: "CHS-008",
    title: "Queen vs Two Rooks",
    fen: "rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/1NBQKBN1 w - - 0 1",
    a: "The Queen",
    b: "Two Rooks",
    video: { winner: "A", reason: "checkmate" },
  },
  {
    slug: "8-pawns-vs-queen",
    episode: "CHS-006",
    title: "8 Pawns vs a Queen",
    fen: "3qk3/8/8/8/8/8/PPPPPPPP/4K3 w - - 0 1",
    a: "8 Pawns",
    b: "The Queen",
    video: { winner: "B", reason: "checkmate" },
  },
  {
    slug: "8-queens",
    episode: "CHS-002",
    title: "8 Queens vs 8 Queens",
    fen: "rnb1kbnr/qqqqqqqq/8/8/8/8/QQQQQQQQ/RNB1KBNR w - - 0 1",
    a: "White's queens",
    b: "Black's queens",
    video: { winner: "A", reason: "checkmate" },
  },
  {
    slug: "3-queens-vs-16-pieces",
    episode: "CHS-012",
    title: "3 Queens vs 16 Pieces",
    fen: "rnbqkbnr/pppppppp/8/8/8/8/8/2QQKQ2 w - - 0 1",
    a: "3 Queens",
    b: "16 Pieces",
    video: { winner: "B", reason: "checkmate" },
  },
  {
    slug: "5-knights-vs-5-bishops",
    episode: "CHS-014",
    title: "5 Knights vs 5 Bishops",
    fen: "1bbbkbb1/8/8/8/8/8/8/1NNNKNN1 w - - 0 1",
    a: "5 Knights",
    b: "5 Bishops",
    video: { winner: "B", reason: "checkmate" },
  },
  {
    slug: "queen-vs-knight-bishop-3-pawns",
    episode: "CHS-015",
    title: "Queen vs Knight + Bishop + 3 Pawns",
    fen: "rnb1kbnr/pppppppp/8/8/8/8/2PPPPP1/RNBQK2R w - - 0 1",
    a: "The Queen",
    b: "Knight + Bishop + 3 Pawns",
    video: { winner: "A", reason: "checkmate" },
  },
  {
    slug: "every-pawn-a-queen",
    episode: "CHS-002",
    title: "Every Pawn a Queen (9 vs 9)",
    fen: "rnbqkbnr/qqqqqqqq/8/8/8/8/QQQQQQQQ/RNBQKBNR w - - 0 1",
    a: "White's 9 queens",
    b: "Black's 9 queens",
    video: { winner: "A", reason: "checkmate" },
  },
];

export const presetBySlug = (slug: string | null) => PRESETS.find((p) => p.slug === slug);

/** Daily challenge: a simple rotation through the presets by UTC day. */
export function dailyPreset(date = new Date()): { preset: Preset; day: number } {
  const day = Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86400000);
  return { preset: PRESETS[day % PRESETS.length], day };
}
