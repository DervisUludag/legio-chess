// Links from the app to the Decide in 3 shorts (filled by the Command Center, 26 Dec 2026).
// An empty url hides the chip; links are added as each short goes public.
export const CHANNEL = { name: "Decide in 3", url: "https://www.youtube.com/@Decidein3sec", tiktok: "https://www.tiktok.com/@decide.in.3.sec" };

/** The short for each battle preset (by slug; YouTube first). Two presets share CHS-002, so not by episode. */
export const BATTLE_SHORTS: Record<string, string> = {
  "queen-vs-3-minors": "https://youtube.com/shorts/4-9LfMHVnSY", // CHS-007
  "queen-vs-2-rooks": "https://youtube.com/shorts/M_SDoJGlEJs", // CHS-008
  "8-queens": "https://youtube.com/shorts/C8wAMocEvWM", // CHS-002, public 26 Dec 2026 22:00Z
  "8-pawns-vs-queen": "", // CHS-006, 2 Jan
  "3-queens-vs-16-pieces": "", // CHS-012, 7 Jan
  "5-knights-vs-5-bishops": "", // CHS-014, 9 Jan
  "queen-vs-knight-bishop-3-pawns": "", // CHS-015, 29 Dec
  "every-pawn-a-queen": "",
};

export const SHORTS: Record<string, { title: string; url: string }> = {
  "CAR-01": { title: "How our battles work", url: "" },
  "CHS-016": { title: "Classic vs Kaufman piece values", url: "" },
  "EXP-02": { title: "Stockfish and depth", url: "" },
  "EXP-03": { title: "Castling", url: "" },
  "CHS-002": { title: "Who wins? 8 Queens vs 8 Queens", url: "" },
  "CHS-006": { title: "Who wins? 8 Pawns vs a Queen", url: "" },
  "CHS-007": { title: "Who wins? Queen vs Three Minor Pieces", url: "" },
  "CHS-008": { title: "Who wins? Queen vs Two Rooks", url: "" },
  "CHS-012": { title: "Who wins? 3 Queens vs 16 Pieces", url: "" },
  "CHS-014": { title: "Who wins? 5 Knights vs 5 Bishops", url: "" },
  "CHS-015": { title: "Who wins? Queen vs Knight + Bishop + 3 Pawns", url: "" },
};
