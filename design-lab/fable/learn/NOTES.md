# Learn list — richer lesson badges (mockup)

`dark.html` / `dark.png` and `light.html` / `light.png` (Metal v4 Dark and Light); sheet `../learn_badges_sheet.png`. Generator: `../build_learn.mjs`.

**Badge:** a swallow-tail banner with a gold cap and a 2 px gold rim, an enamel field with a gloss break and one diagonal highlight, and the Roman numeral in polished gold (Cinzel 900, 25 px).

**One accent per lesson (enamel field)**
| Lesson | Accent | Enamel stops |
|---|---|---|
| I Castling | Bronze | `#8A6231 → #6E4B22 → #4A3014 → #5F411D` |
| II Notation | Oxblood | `#B02A40 → #8F1C2E → #6E1322 → #7A1727` |
| III Piece values | Steel | `#6B7683 → #56606B → #3E464F → #4C555F` |
| IV Forks | Gold (deep) | `#9A7410 → #7A5A08 → #553E04 → #6A4E06` |
| V Pins and skewers | Wine | `#6A1B45 → #4A0F2A → #33091C → #3E0C23` |
| VI Mating nets | Ink | `#343C4C → #1F2430 → #12151D → #191D27` |

Lessons VII–XII would repeat the six accents in the same order.

**States**
- Done: filled banner plus a gold seal with a check at the lower right; status line in accent text.
- In progress: filled banner plus a small gold progress line under it; "Continue · puzzle 2 of 4".
- Not started: a thin gold outline with the accent as a 42 % tint; "Start · 4 puzzles · 5 min". On Light the numeral is ink instead of gold, because gold on the pale tint was too weak.

Each row also carries a small dot in the lesson's accent beside the status line.

**Limits:** lesson titles for IV–VI and the puzzle counts are placeholders. Steel and Ink are extra accent colours inside the badges only; they are not theme tokens.
