# C5_new — three vivid themes for a younger audience (mockups)

Same layout, UX and metal system as `../C5_metal4/`, with the same brand constants: gold "LEGIO" wordmark, the oxblood banner logo with gold cap and outline, gold keylines (board inner line, primary-button rim, current level, active-tab diamond). Generator: `../c5.mjs` (`NEON_M4`, `EMERALD_M4`, `ICE_M4`); render with `node design-lab/fable/build_new_themes.mjs`. Sheet: `../new_themes_sheet.png`. Tokens: `../THEME_TOKENS.md`, section "New vivid themes".

| Folder | Ground | Lines and metal | Primary button | Board | Armies |
|---|---|---|---|---|---|
| `neon/` Neon Arena | deep indigo `#150B3A → #0B0620` with a violet sheen | electric cyan `#22D3EE`; a cyan-to-magenta hairline; cyan-chrome frame | magenta enamel `#A21CAF` with a soft glow | lavender `#D9D4F5` / violet `#5A4BB5` | White: white-lavender tones. Black: violet tones |
| `emerald/` Emerald Night | deep emerald `#06281F → #031510` with a green sheen | polished gold (as Dark) | emerald enamel `#0B7A56` with a faint glow | mint `#DCEBE2` / emerald `#2F7D62` | White: white-mint tones. Black: emerald tones |
| `ice/` Ice (light) | arctic white-blue `#EAF3FB → #D6E6F4` | chrome and steel; azure `#2A7FD4` lines | azure enamel `#1668D0` | near-white `#F2F7FC` / ice blue `#8FB2D6` | White: white-blue tones. Black: navy tones |

I chose these three out of the four ideas because they are the furthest from the existing Dark / Light / Steel and from each other (one violet, one green, one light blue). "Sunset Legion" (coral and ink) would sit close to the existing Dark.

**Differences from the first three themes**
- The primary button takes the theme colour instead of oxblood; oxblood stays on the logo banner.
- Neon uses three hues (violet, cyan, magenta) rather than two, and adds a soft outer glow to buttons (box-shadow only, small radius).
- The selected switch side is gold on Emerald and Ice, cyan chrome with a gold keyline on Neon.

**Contrast:** text colours were chosen and checked by hand at 4.5:1 or better against each gradient's worst stop; the render script checks only size and overflow. On Ice, the gold "LEGIO" has the same 0.7 px dark-gold outline as on Light.

**Known limits**
- The piece glyphs keep the warm ivory and dark-brown colours of the other themes.
- Neon's glow and Emerald's gold are the parts most likely to need tuning on a real OLED phone at night.
