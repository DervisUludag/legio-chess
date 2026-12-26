# C5S v1 — flat Steel (superseded by ../C5S, kept for comparison)

The Steel theme of C5: the polished metal of Roman armour. Same layout and UX as C5 (see `../C5/NOTES.md`), same generator (`../c5.mjs`, tokens `STEEL`). Full token list: `../THEME_TOKENS.md`.

**Palette — two hues plus neutrals**
- Ground: gunmetal `#1F242B → #15181C` (one linear gradient, no texture); tab bar `#111418`
- Text `#E8ECF0`, dim text `#A3ADB8`, ink `#111418`
- Hue 1, steel: `#9AA4AE` for frames, hairlines and the board frame; silver `#D5DBE1` for active states and accent text
- Hue 2, oxblood `#8F1C2E`: used only for primary buttons and the logo banner
- White army stripes (silver tones): `#F1F4F7` `#DCE2E8` `#C5CDD5` `#AEB8C2` `#929DA8`
- Black army stripes (slate tones): `#66717D` `#57616C` `#49525C` `#3C444D` `#30373F`
- Board: steel-light `#C9D0D7`, slate `#5E6975`, flat steel frame
- Passed levels `#5C6670`, current level silver `#D5DBE1`, locked `#262C34`

**Differences from Dark**
- Bronze is replaced by steel and silver everywhere; nothing is gold.
- The Black army is slate, not wine, so oxblood stays rare (buttons and logo only).
- The graph fills are silver (Queen better) and hatched slate (Minors better).

**Known limits**
- The piece glyphs keep the warm ivory fill and dark-brown outline of the other themes; a cooler white would suit steel better once the app uses its SVG pieces.
- The darkest Black stripe (`#30373F`) is close to the ground; the steel hairlines carry its edge.
- Same limits as C5.
