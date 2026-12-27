// Extra battles for "Today's battle" (Derviş, 28 Dec 2026), so the daily battle repeats far less often. They only
// appear as the daily battle (and by link), not in Home's "All battles" list. Every one passes the position
// validator and was played 4 fast Stockfish games (scripts/daily-pool-check.mjs); where one side clearly wins, the
// `about` line says so. A is White's army, B is Black's.
import type { Preset } from "./battles";

const b = (slug: string, title: string, a: string, bb: string, fen: string, about: string): Preset => ({ slug, episode: "", title, a, b: bb, fen, about });

export const DAILY_POOL: Preset[] = [
  b("pawn-storm", "Pawn Storm: 8 Pawns vs 8 Pawns", "White's pawns", "Black's pawns", "4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1", "Only kings and pawns: the first new queen usually decides it."),
  b("knight-vs-bishop", "Knight vs Bishop", "The Knight", "The Bishop", "4kb2/pppppppp/8/8/8/8/PPPPPPPP/4KN2 w - - 0 1", "The oldest argument in chess: jumper or long diagonal, with all the pawns on the board."),
  b("bishop-pair-vs-knight-pair", "Bishop Pair vs Knight Pair", "Two Bishops", "Two Knights", "1n2k1n1/pppppppp/8/8/8/8/PPPPPPPP/2B1KB2 w - - 0 1", "Are two bishops really worth more than two knights?"),
  b("rook-vs-knight-bishop", "Rook vs Knight + Bishop", "The Rook", "Knight + Bishop", "1nb1k3/pppppppp/8/8/8/8/PPPPPPPP/R3K3 w - - 0 1", "Five points against six, in two pieces that work together. In our test games the knight and bishop won every time."),
  b("queen-vs-rook-bishop", "Queen vs Rook + Bishop", "The Queen", "Rook + Bishop", "2b1k2r/pppppppp/8/8/8/8/PPPPPPPP/3QK3 w - - 0 1", "Nine points against eight: one strong piece or two that cover each other?"),
  b("queen-vs-rook-knight", "Queen vs Rook + Knight", "The Queen", "Rook + Knight", "1n2k2r/pppppppp/8/8/8/8/PPPPPPPP/3QK3 w - - 0 1", "The queen's reach against a rook and a knight's forks."),
  b("two-rooks-vs-three-minors", "Two Rooks vs Three Minor Pieces", "Two Rooks", "Three Minors", "1nb1kb2/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w - - 0 1", "Ten points in two heavy pieces against nine in three light ones."),
  b("queen-vs-4-knights", "Queen vs 4 Knights", "The Queen", "4 Knights", "1nn1knn1/8/8/8/8/8/8/3QK3 w - - 0 1", "No pawns: twelve points of knights against one queen. In our test games neither side could break through."),
  b("4-rooks-vs-2-queens", "4 Rooks vs 2 Queens", "4 Rooks", "2 Queens", "3qkq2/8/8/8/8/8/8/RR2K1RR w - - 0 1", "Twenty points of rooks against eighteen of queens, no pawns in the way."),
  b("rooks-and-pawns-vs-queen", "Two Rooks + 8 Pawns vs a Queen", "Rooks + Pawns", "The Queen", "3qk3/8/8/8/8/8/PPPPPPPP/R3K2R w - - 0 1", "A full pawn wall with two rooks behind it against a lone queen. The army should win; how fast?"),
  b("4-knights-vs-8-pawns", "4 Knights vs 8 Pawns", "4 Knights", "8 Pawns", "4k3/pppppppp/8/8/8/8/8/1NN1KNN1 w - - 0 1", "Can four knights stop eight pawns from queening? In our test games the knights won every time."),
  b("4-bishops-vs-8-pawns", "4 Bishops vs 8 Pawns", "4 Bishops", "8 Pawns", "4k3/pppppppp/8/8/8/8/8/2BBKBB1 w - - 0 1", "Two bishops on each colour against a full row of pawns. In our test games the bishops won every time."),
  b("no-queens", "Chess Without Queens", "White", "Black", "rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNB1KBNR w - - 0 1", "The normal armies, both queens gone: a slower, more strategic fight."),
  b("no-pawns", "Chess Without Pawns", "White", "Black", "rnbqkbnr/8/8/8/8/8/8/RNBQKBNR w - - 0 1", "Every piece, no pawns: the pieces collide from the first move, and in our test games White's first move won every time."),
  b("knights-only", "Knights and Pawns Only", "White", "Black", "1n2k1n1/pppppppp/8/8/8/8/PPPPPPPP/1N2K1N1 w - - 0 1", "Each side keeps only its knights and pawns."),
  b("rooks-only", "Rooks and Pawns Only", "White", "Black", "r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w - - 0 1", "The most common real endgame, from the very start."),
  b("bishops-only", "Bishops and Pawns Only", "White", "Black", "2b1kb2/pppppppp/8/8/8/8/PPPPPPPP/2B1KB2 w - - 0 1", "Light and dark diagonals, nothing else."),
  b("queens-only", "Queens and Pawns Only", "White", "Black", "3qk3/pppppppp/8/8/8/8/PPPPPPPP/3QK3 w - - 0 1", "One queen each and the pawns: checks fly from move one."),
  b("rook-vs-3-pawns", "Rook vs 3 Pawns", "The Rook", "3 Pawns", "4k3/ppp5/8/8/8/8/8/R3K3 w - - 0 1", "The rook should win this: watch how it stops the pawns and then mates."),
  b("two-bishops-vs-rook", "Two Bishops vs a Rook", "Two Bishops", "The Rook", "4k2r/pppppppp/8/8/8/8/PPPPPPPP/2B1KB2 w - - 0 1", "Six points of bishops against a five-point rook. In our test games the bishops won every time."),
  b("3-knights-vs-queen", "3 Knights vs a Queen", "3 Knights", "The Queen", "3qk3/8/8/8/8/8/8/1NN1KN2 w - - 0 1", "Nine points each: three knights against one queen."),
  b("rook-bishop-vs-rook-knight", "Rook + Bishop vs Rook + Knight", "Rook + Bishop", "Rook + Knight", "1n2k2r/pppppppp/8/8/8/8/PPPPPPPP/R1B1K3 w - - 0 1", "Equal material; only the minor piece differs."),
  b("army-vs-2-queens", "Full Army vs 2 Queens", "The Army", "2 Queens", "1q2k1q1/ppppppp1/8/8/8/8/PPPPPPPP/RNB1KBNR w - - 0 1", "Every piece except the queen against two queens and seven pawns. In our test games the army won every time."),
  b("pawns-vs-pieces", "8 Pawns vs Rook + Knight + Bishop", "8 Pawns", "Three Pieces", "1nb1k2r/8/8/8/8/8/PPPPPPPP/4K3 w - - 0 1", "Eight pawns march against three pieces with no pawns of their own. In our test games the pieces won every time."),
];
