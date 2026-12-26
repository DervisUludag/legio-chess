# C5S — AQUILA COLOURS (steel, v2 metallic) · app name: Legio Chess

The Steel theme of C5 with real metal surfaces: polished and brushed steel, like Roman plate armour. Same layout and UX as C5 (see `../C5/NOTES.md`). Generator: `../c5.mjs`, tokens `STEEL2` (flat tokens plus a `metal` block). The flat v1 is kept in `../C5S_v1/`. Full token list with the gradients as CSS variables: `../THEME_TOKENS.md`.

**Palette — two hues plus neutrals**
- Ground: gunmetal `#1F242B → #15181C` with one soft radial sheen (`#303945`) behind the main card or board
- Text `#E8ECF0`, dim text `#A3ADB8`, ink `#111418`
- Hue 1, steel: `#59626C` → `#9AA4AE` → `#F2F5F8` across the metal gradients
- Hue 2, oxblood enamel `#BE364B → #86192A`: primary buttons and the logo banner only
- White army (polished silver): `#FFFFFF` `#EDF1F4` `#D9DFE5` `#C3CCD4` `#A9B3BD`
- Black army (blued steel): `#4A5A70` `#3F4D61` `#354152` `#2B3644` `#222B37`
- Board squares stay matte: steel-light `#C9D0D7`, slate `#5E6975`

**Metal surfaces (CSS gradients only, no images, no blur)**
- Board frame: polished 135° steel with a faint brushed texture, a bright top edge and a dark outer line.
- Section hairlines, the banner rod and the tab-bar rail: horizontal steel with a moving highlight.
- Buttons and switches: dark steel plate with a steel rim; the selected side is polished silver with a bevel.
- Primary buttons: oxblood enamel with a gloss band and a steel rim.
- Level standards: mid steel (passed), polished silver (current), dark plate (locked), each with a 1 px top highlight.
- Army stripes and tray chips: a highlight at the top and a shade at the bottom; stripe dividers are a bright line plus a dark line.
- Logo banner: a steel cap along the top edge and a soft fold shading.

**Text:** flat everywhere. Labels sit on the dark plate, the enamel, the light frame or a stripe; each was checked by hand at 4.5:1 or better against the gradient's worst stop (the render script cannot measure text on gradients).

**Known limits**
- The piece glyphs keep the warm ivory fill of the other themes; a cooler white would suit steel once the app uses SVG pieces.
- The darkest Black stripe is close to the ground; the bright dividers carry its edge.
- Same limits as C5.
