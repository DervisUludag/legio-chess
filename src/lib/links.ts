// Links from the app to our shorts. The Command Center fills in the real URLs before launch;
// until then the lesson shows the episode code and the channel name without a link.
export const CHANNEL = { name: "Decide in 3", url: "" };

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
