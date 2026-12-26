# Legio Chess — king finial options (mockups)

Alternatives to the cross on the king. All are our own drawings on the P1 "Legio Staunton" king body; the queen is unchanged in design. Generator: `../build_pieces_v2.mjs`.

| File | Option | What it is |
|---|---|---|
| `K1_w.svg` / `K1_b.svg` | K1 · Orb | A polished gold ball on a small collar |
| `K2_w.svg` / `K2_b.svg` | K2 · Grand crown | A closed, domed crown with three ribs, a gold band and a gold knob |
| `K3_w.svg` / `K3_b.svg` | K3 · Laurel + gold button | A gold laurel band around the crown and a small gold knob |
| `K4_w.svg` / `K4_b.svg` | K4 · Eagle standard | Two spread gold wings on a short post, with a small head ball |
| `K5_w.svg` / `K5_b.svg` | K5 · Rosette | An 8-point gold rosette on a short post |
| `K3_P2_w/b.svg` | K3 in P2 style | K3 with a fuller wreath rising at the sides |
| `K4_P2_w/b.svg` | K4 in P2 style | K4 with a laurel band and a small crossbar under the wings |
| `Q_w/b.svg`, `Q_P2_w/b.svg` | Queen (reference) | The P1 and P2 queens used beside each king |

Comparison: `../kings_sheet.png` (96 px pairs on the three boards plus the 40 px strip) and `strip_40px.png`.

**King vs queen**
- In every option the king has one finial on the centre line and the queen has five points with gold dots, so the tops differ in kind.
- The king's body is heavier: a wider collar and a thicker lower body.
- The queen is now drawn 8 % shorter than the king (in `P1_v2`, `P2_v2` and the reference queens here), so the king is the tallest piece. Her design is unchanged.

**How each reads at 40 px**
- K1 Orb: the clearest. One gold ball above a notched crown; cannot be taken for the queen. The tallest finial.
- K2 Grand crown: distinct from the queen, but the dome with a gold band reads a little like a helmet, and at 40 px the ribs disappear.
- K3 Laurel + button: the laurel reads as a gold band on the crown, which suits the Legio theme; the button is small, so the king looks shorter than in K1.
- K4 Eagle standard: the most character. The wings read as a gold "Y" or "V"; it is the widest top, so it is the closest of the five to the queen's wide crown.
- K5 Rosette: reads as a small gold star or spark; the eight points merge at 40 px.

**Recommendation: K1 Orb.** It separates from the queen at a glance on all three boards, it is neutral, and it keeps the king tallest. For the Roman flavour, use the orb with the laurel band, which is the king already in `../P2_v2/`. K4 is the second choice if character matters more than the largest possible difference from the queen.

**SVG weight (bytes):** K1 2,158 · K2 2,352 · K3 3,056 · K4 2,238 · K5 2,250 · K3-P2 3,666 · K4-P2 3,275 (white; black is within a byte or two). Exact figures: `../sizes_v2.json`.
