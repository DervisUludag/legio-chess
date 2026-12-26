# C5_metal4 — Legio Chess, Metal v4: gold as the constant brand element

Same layout, type and UX as C5 (see `../C5/NOTES.md`) and the same metal treatment as v3 (see `../C5_metal3/NOTES.md`). Generator: `../c5.mjs`, tokens `DARK_M4`, `LIGHT_M4`, `STEEL_M4` and the shared `GOLD`; render with `node design-lab/fable/build_metal4.mjs` from the app repo root. Tokens as CSS variables: `../THEME_TOKENS.md`.

**Gold, identical in all three themes**
- Wordmark: "LEGIO" in polished gold (`#FFF6C9 → #F4D15E → #C8981C → #E9C24A → #B8860F`). "CHESS" in the theme colour: bone on Dark, oxblood on Light, silver on Steel.
- Logo banner: oxblood field with the knight and "L" in pale gold, a gold cap along the top and a thin gold outline that follows the swallow-tail.
- Primary enamel buttons: polished gold rim.
- Board: a gold inner keyline around the squares.
- Active states: gold current-level standard, gold current-lesson bar, gold active-tab diamond; the selected switch side has a gold keyline.

**Per theme**
| Folder | What is gold | What stays theme metal |
|---|---|---|
| `dark/` | all metal: board frame, hairlines, rims, rod, selected switch side (bronze became gold, brighter and yellower) | plates and standards stay oxblood-black and oxblood enamel |
| `light/` | all metal, as in Dark (brass became gold) | ivory plates, deep-bronze passed levels, oxblood accent text and lines |
| `steel/` | keylines only: board inner line, primary rims, current level, lesson bar, tab diamond, switch keyline, plus wordmark and logo | steel plates, steel board frame, steel hairlines, steel flag rod, silver selected switch side |

**Discipline:** gold is never a large fill and never body text. The largest gold areas are the 18 px board frame (Dark, Light) and one level standard.

**Known limits**
- On Light, the gold wordmark has a 0.7 px dark-gold outline so it holds against the parchment; without it the contrast is too low. It is still the weakest of the three wordmarks.
- In Dark, accent text (section labels, secondary button labels, "Three Minors win") is now pale gold `#F0D27A`. That is accent text, not body text, but it is the widest use of gold; say if it should go back to bone.
- Text on gradients was checked by hand against each gradient's worst stop (4.5:1 or better); the render script only checks size and overflow.
- Same limits as C5.
