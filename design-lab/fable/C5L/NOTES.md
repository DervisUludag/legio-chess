# C5L — AQUILA COLOURS (light)

The light theme of C5: same layout, same generator (`../c5.mjs`, tokens `LIGHT`), inverse palette. Read `../C5/NOTES.md` for the concept, the screens and the UX fixes.

**Palette — two hues plus neutrals**
- Ground: smooth warm parchment `#EBDDC2 → #E2D2B3` (one linear gradient, no texture); tab bar `#DCCBAA`
- Text: ink `#1A0A0B`; dim text `#56422F`
- Hue 1, oxblood `#8F1C2E` (text shade `#7A1524`): takes bronze's role — hairlines, frames, active states, the board frame, the logo banner
- Hue 2, deep bronze `#5F3F1C`: takes oxblood's role — primary buttons, passed levels
- White army stripes (ivory tones): `#FCF8EE` `#F3EAD6` `#E8DBC0` `#D9C8A7` `#C4B08B`
- Black army stripes (bronze to ink): `#7A5527` `#674621` `#54381B` `#412B15` `#2E1E0F`
- Board: light `#F5EDDB`, warm bronze `#B28C5C`, oxblood frame with ivory coordinates
- Locked levels `#D2C09E` with text `#4A3828`

**What is inverted**
- Dark ground → parchment; bone text → ink.
- Bronze accents → oxblood.
- Oxblood fills → deep bronze (buttons, passed levels) or bronze-to-ink tones (Black army, the "Minors better" area of the graph).
- The logo banner stays oxblood with an ivory knight: oxblood is the accent here, and a bronze banner would read as a button.

**Known limits**
- The lightest White stripe (`#FCF8EE`) is close to the ground colour; the oxblood hairline and the rod carry its edge.
- Same limits as C5 (see its notes). Contrast is checked by the script only for text on solid colours.
