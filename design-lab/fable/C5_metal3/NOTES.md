# C5_metal3 — Legio Chess, Metal v3 on all three themes

Metallic is now the default look. Same layout, type and UX as C5 (see `../C5/NOTES.md`). Generator: `../c5.mjs`, tokens `DARK_M3`, `LIGHT_M3`, `STEEL_M3`; render with `node design-lab/fable/build_metal3.mjs` from the app repo root. All gradients as CSS variables, plus the light-sweep keyframes: `../THEME_TOKENS.md`.

| Folder | Ground | Metal | Primary button |
|---|---|---|---|
| `dark/` | oxblood-black with a soft oxblood sheen | polished bronze, pale-gold highlight `#FFF6DC` | oxblood enamel, bronze rim |
| `light/` | smooth parchment with a soft ivory sheen | polished brass `#FFF8E1 → #B08442` | oxblood enamel, brass rim |
| `steel/` | gunmetal with a soft steel sheen | polished steel, near-white highlight | oxblood enamel, steel rim |

**What v3 adds over v2**
- Higher-contrast polish: a deeper dark stop, a bright specular band at the middle of each surface and a second softer reflection lower down (frames, rims, rod, hairlines, standards, switches).
- Crisper bevel: a 1 px bright inner top edge, a dark inner bottom edge and a soft drop shadow on buttons, switches, chips and the vs disc.
- Enamel: a clear top gloss band with a hard break at the middle, a darker lower half, a polished rim and one faint chrome reflection near the right end.
- Flags: one diagonal sheen across each whole flag (under the counts and glyphs), plus brighter metal dividers.
- Light theme: brass now carries the frame, hairlines, rims, standards and active states (it was oxblood in the flat Light); oxblood stays for the primary enamel, the logo banner and accent text. The Black army's lightest tone was darkened slightly (`#6E4C22`) to keep white text at 4.5:1 under the sheen.

**Kept matte:** all text, the board squares, the graph.

**Contrast:** text on gradients was checked by hand against each gradient's worst stop (4.5:1 or better); the render script only checks size and overflow here. Labels sit at the vertical middle of buttons, away from the top gloss band.

**Known limits**
- Light: secondary buttons are ivory plates on parchment, so they are quieter than in the dark themes; the brass rim and drop shadow carry them.
- The chrome reflection on primary buttons crosses the arrow at the right end; it is 12 % white, so the arrow stays readable.
- The light sweep is a spec only; nothing animates in the mockups.
- Same limits as C5 (Unicode piece glyphs, illustrative eval data, fixed 390 × 844 frames).
