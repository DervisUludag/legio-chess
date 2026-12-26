# C5_metal — AQUILA COLOURS (dark, metallic bronze) · app name: Legio Chess

The Dark theme of C5 with the same metal treatment as Steel v2, in bronze. For comparison with the flat Dark in `../C5/`. Generator: `../c5.mjs`, tokens `DARK_METAL` (the `DARK` tokens plus a `metal` block). Gradients as CSS variables: `../THEME_TOKENS.md`.

**What is metallic**
- Board frame: polished bronze `#F6E2B5 → #B98B4F → #E9CB92` with a faint brushed texture and a bevel.
- Hairlines, the banner rod, the tab-bar rail and the button rims: bronze with a highlight.
- Active states (selected switch side, current level V, active tab marker): polished light bronze `#FFF1CC → #C9A363`.
- Passed levels and primary buttons: oxblood enamel with a gloss band and a bronze rim.
- Army stripes: bone and wine tones with a top highlight; bright bronze dividers.
- Ground: the Dark ground plus one soft oxblood sheen behind the main card or board.

**Unchanged from Dark:** every flat colour token, the layout, the type and the UX.

**Known limits**
- Text contrast on the gradients was checked by hand against each gradient's worst stop, not by the script.
- Same limits as C5.
