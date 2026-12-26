# Legio Chess — piece set options (mockups)

Three original sets, drawn by us from simple shapes on a 100 × 100 grid (no copied piece set). Each set is 12 SVGs: `wK wQ wR wB wN wP bK bQ bR bB bN bP`. Generator: `build_pieces.mjs` (run `node design-lab/fable/pieces/build_pieces.mjs` from the app repo root).

| Option | Idea | Finish |
|---|---|---|
| `P1/` Legio Staunton | Classic Staunton outlines, redrawn cleanly | White: polished silver/ivory. Black: dark oxblood enamel with a bone edge. Gold only on the king's cross and the queen's crown points |
| `P2/` Legion | Same outlines with Roman touches | Same finish as P1; small gold accents |
| `P3/` Statues | Same outlines, sculpted: heavier double base, diagonal light, highlights, ground shadow | White: silver. Black: bronze |

**P2's Roman touches**
- Knight: a ridged helmet crest along the mane.
- Rook: a watchtower with an arched door, stone courses and a small gold pennant.
- Bishop: the top ball becomes an augur's lituus curl; the mitre and its cut stay.
- Queen: a laurel band in gold under the crown points.
- King: the same laurel band plus the gold cross (an eagle finial did not read at 40 px, so I did not draw one).
- Pawn: a small helmet ridge and a round shield with a gold boss on the chest.

**Files per option**
- 12 SVGs.
- `preview_dark.png`, `preview_steel.png`, `preview_light.png`: the Metal v4 board with the starting position at 44 px squares, then all six pieces of each colour at 96 px.
- Comparison: `pieces_sheet.png` (all nine previews plus the strip) and `strip_40px.png` (every piece at 40 px on each theme's squares).

**SVG weight (bytes, uncompressed)**
| Set | K | Q | R | B | N | P | Total, 12 files |
|---|---|---|---|---|---|---|---|
| P1 | 1,386 | 1,818 | 1,058 | 1,289 | 1,250 | 1,040 | 15,682 (about 15.7 KB) |
| P2 | 2,285 | 2,707 | 1,772 | 1,426 | 1,587 | 1,744 | 23,042 (about 23.0 KB) |
| P3 | 1,401 | 1,825 | 1,262 | 1,491 | 1,459 | 1,244 | 17,370 (about 17.4 KB) |

White and black files are the same size to within one byte (only the colours differ). Exact figures: `sizes.json`.

Each file is self-contained (one or two linear gradients, no filters, no images). An inlined sprite with shared gradients would be smaller still.

**Do the gradients survive at 40 px?**
- P1: yes for the body shine (a light band down each part); it reads as polished rather than flat. The gold cross and crown points stay visible as gold dots.
- P2: the body shine survives. The small details do not all survive: the rook's stone courses and the knight's crest ridges blur into texture, the pawn's shield reads as a dot, and the laurel reads as a gold band. The silhouettes still identify every piece.
- P3: the diagonal light survives and gives the most volume, but the highlights are too small to see at 40 px.

**Readability notes (from `strip_40px.png`)**
- P1 has the strongest colour separation: silver against dark oxblood, on every board.
- P3's white (silver) is close to the Steel board's light squares, and its bronze is close to the Light board's dark squares; the dark outline carries the shape. It is the weakest on those two boards.
- P1/P2's black pieces are oxblood, the same hue as the Dark board's dark squares; the bone edge and the darker body keep them apart, but it is the tightest pair in those sets.
- All sets were widened 12 % after the first render so the pieces fill the square better.

**Limits**
- The drawings are built from straight segments, arcs and a few curves; the knight is the roughest shape and would benefit from a hand-drawn pass in a vector tool before shipping.
- Checked only as static renders in Chrome; not tested on other engines.

---

# Round 2 — `P1_v2/`, `P2_v2/` and king options

Generator: `build_pieces_v2.mjs`. Sheets: `pieces_v2_sheet.png` (P1 v2 and P2 v2 on the three boards plus a 40 px strip) and `kings_sheet.png`. King options and the recommendation: `kings/NOTES.md`.

**What changed from round 1**
- Knight: redrawn as one flowing outline (longer nose, defined jaw and throat, pricked ear) with a separate mane of four locks; an almond eye, a cheek line and an ear line. In P2 the mane is the ridged helmet crest, with a brow band.
- Black pieces: wine-black enamel (`#070102 → #3E0C16 → #7A2333 → #240509 → #040000`) instead of oxblood, so they separate from the Dark board's oxblood squares. The bone edge stays.
- Shading: a soft contact shadow under every collar, a small highlight on each head or crown, and a light line on the base. All survive as tone at 40 px; none is needed to identify a piece.
- King: K1 Orb for now (in P2 v2, the orb with a laurel band). No cross.
- Queen: same drawing, 8 % shorter, so the king is the tallest piece.

**SVG weight (bytes, uncompressed, white; black within a byte or two)**
| Set | K | Q | R | B | N | P | Total, 12 files |
|---|---|---|---|---|---|---|---|
| P1 v2 | 2,158 | 2,353 | 1,615 | 1,739 | 1,748 | 1,486 | 22,199 (about 22.2 KB) |
| P2 v2 | 3,057 | 3,138 | 2,300 | 1,876 | 2,012 | 2,272 | 29,310 (about 29.3 KB) |

The extra weight over round 1 is the shading shapes. Exact figures: `sizes_v2.json`.

**Limits**
- The knight is better but still built from a handful of curves; a final hand pass in a vector tool is still worth doing.
- Round 1 folders (`P1/`, `P2/`, `P3/`) are unchanged.

---

# Final set — `P2_final/`

Derviş's pick: P2 Legion with the K3 king (laurel band + gold knob), the knob enlarged. Generator: `build_pieces_v2.mjs` (the last section). Sheet: `final_sheet.png`; strip alone: `P2_final/strip_40px.png`; board previews: `P2_final/preview_dark.png`, `preview_light.png`, `preview_steel.png`.

**King:** the knob's radius went from 6 to 9.6 (1.6× the diameter), on the same small collar; it now reads as a gold orb at 40 px. The king is still the tallest piece (the queen is drawn 8 % shorter).

**Small-size polish**
- Laurel (king and queen): the separate leaves became one clean gold band with four fine leaf strokes, visible at 96 px and reading as a plain band at 40 px.
- Pawn: the shield is larger (radius 11.8, was 10.5) and simpler: one faint inner ring and a gold boss; the cross lines are gone.
- Rook: the stone courses are down to three short faint lines (50 % opacity); the arched door and the gold pennant stay.
- Knight: the crest ridges are thinner and slightly fainter.
- Bishop: unchanged from P2 v2 (lituus curl).

**SVG weight (bytes, uncompressed, white; black within a byte or two):** K 2,488 · Q 2,540 · R 2,267 · B 1,876 · N 2,002 · P 2,267 · 12 files 26,880 (about 26.9 KB). Exact figures: `sizes_v2.json`.

**Limits**
- At 40 px the pawn's shield reads as a ring with a gold dot, the rook's pennant as a gold fleck, and the knight's crest ridges as tone. None is needed to identify the piece.
- The knight would still benefit from a hand pass in a vector tool before shipping.

---

# Final set v2 — `P2_final2/` (replaces `P2_final/` as the pick)

Exactly the "K3 in P2 style" king from `kings_sheet.png`: separate gold laurel leaves around the crown (six in the band, four rising at the sides), with the gold ball 1.6× larger in diameter. The queen keeps her separate gold leaves. Everything else is `P2_v2/` unchanged: the pawn's shield with cross lines, the rook's stone courses, the knight's crest ridges. The `P2_final/` simplifications were not needed for readability, so none were kept.

Sheet: `final2_sheet.png`; strip: `P2_final2/strip_40px.png`; previews: `P2_final2/preview_dark.png`, `preview_light.png`, `preview_steel.png`.

**SVG weight (bytes, white; black within a byte or two):** K 3,669 · Q 3,138 · R 2,300 · B 1,876 · N 2,012 · P 2,272 · 12 files 30,534 (about 30.5 KB).

At 40 px the king's leaves read as a gold cluster on the crown rather than as separate leaves; the orb is what identifies him.
