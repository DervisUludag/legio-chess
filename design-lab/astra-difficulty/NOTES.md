# Legio Chess · Opponent difficulty

**I’d use D3, the Legion dial, in all three locations.** The gold arc shows relative strength at a glance. The number answers “how far up the ladder?” even when the opponent appears alone. At 54 × 28 px it leaves room for the opponent’s name, a hint and the turn label. Keep the picker heading “Difficulty / 14” and the next-opponent line “Step 9 of 14” so players can see why Level V has a 9.

[Compare all 14 steps on Dark and Light](difficulty_sheet.png) · [See all nine themes at 24 px](themes.png) · [Check grayscale at 24 px](grayscale.png)

| Study | Picker | Opponent plate and next opponent | Native size |
| --- | --- | --- | --- |
| D1 · Strength bar | [HTML](D1/picker.html) · [PNG](D1/picker.png) | [HTML](D1/plate.html) · [PNG](D1/plate.png) | 112 × 28 |
| D2 · Standards | [HTML](D2/picker.html) · [PNG](D2/picker.png) | [HTML](D2/plate.html) · [PNG](D2/plate.png) | 108 × 28 |
| D3 · Legion dial | [HTML](D3/picker.html) · [PNG](D3/picker.png) | [HTML](D3/plate.html) · [PNG](D3/plate.png) | 54 × 28 |

Open the HTML locally. Each static mock embeds its artwork and uses Georgia and Avenir Next with system fallbacks. The 390 × 844 picker has 44 px rows and a 28 px indicator. The plate page stacks two 390 px examples, Level V on Dark and Centurio on Light. Each shows the 36 px preview above the 38 px opponent plate and the board after 1. e4. The PNGs are 2×. The large examples on the comparison sheet show Level X.

## What changes

- **D1 · Strength bar.** A diamond follows the leading edge of fourteen enamel sections. Each successive section is thicker. The filled region shifts from jade through gold to scarlet. This is the easiest one to scan down a long list. The full arrow takes considerable room beside a turn tag.
- **D2 · Standards.** Tiro carries plain blue cloth. Each following step adds one mirrored pair of gold feathers. A disc, chevron, studs and finial dress the cloth, and Level X adds an eagle. Read the wingspan first. Adjacent high levels are harder to distinguish in isolation. The crossbar and folded hem echo O1 Vexilla, with the gilt relief simplified at row size.
- **D3 · Legion dial.** Each step lights another faceted gold segment clockwise. The centre carries a hand-drawn Arabic numeral from 1 to 14. The same blue enamel and raised gold rim appear on the opponent plate. The numeral paths keep their shape without a font dependency.

All three show only the opponent’s place in the difficulty order. The spacing gives no estimate of Elo or the strength gap between opponents. Row selection has its own check and oxblood frame. Wins, XP, player rank, turn and evaluation stay separate.

## Palette

| Element | Colours |
| --- | --- |
| Raised metal | Bronze `#B6641A`, gold `#E7A848`, reflection `#FFFBD4` |
| Enamel | Army B `#0E2B4D`, blue highlight `#204F85`, dial recess `#081326` |
| Selection and player | Oxblood `#8F1C2E`, player cloth `#860A21` |
| D1 fill | Jade `#32D495`, gold `#F3C03F`, scarlet `#EA243E` |
| Keyline | Dark brown `#271307` in the mocks, default black in a standalone image |

The metal uses narrow reflection bands and the facets have separate light and shaded faces. Dark keylines preserve the gold silhouette on pale backgrounds. Use `--ink-b` for live opponent text and `--ink-a` for the player on theme surfaces. Both are defined in `src/index.css` from the cloth colours. The nine background and text palettes come from `src/styles/theme.css`. The plate keeps its own warm ivory type on enamel.

## Integration

1. Use the zero-based `Step.step` from `src/lib/ladder.ts`. File numbers are one-based. Tiro, Miles, Decurio and Centurio use 01–04. Stockfish I–X use 05–14. Convert a raw engine level with `stepOfLevel(level)` before looking up the artwork.
2. In `LevelPicker.tsx`, render `STEPS` in order with the current names and hints. Keep one radio selection across the two headings. Use a 44 px minimum height, let hints wrap under larger type and reserve the indicator’s width. Keep the app’s manual pick handler. The play button is illustrative.
3. In `Play.tsx`, use `ladder.state.step` for the next opponent and the game’s actual step in `plateOf`. Pass an optional difficulty mark to `PlayerPlate` in `Plates.tsx` between the sublabel and the turn tag. Preserve the flag, name and status. The mock spells out “Level V” in place of “V/X” to distinguish the engine level from the ladder step. If odds or a long label exhaust the space, keep the mark on the next-opponent line and omit it on the plate. Omit it for friends, online play, simulations and exact-depth overrides.
4. Use the selected set as external images for isolated SVG IDs. Add “Difficulty 9 of 14” to the row or plate’s accessible name and use an empty image alt when the same information is already present. For inline SVGs, set CSS `color` to a dark keyline colour and prefix all IDs and paint references per instance. Only the keyline inherits `currentColor`. A separate image cannot inherit the parent’s colour.

Example after copying the chosen set to a public asset directory, with `s` taken from `STEPS`.

```tsx
const n = s.step + 1
const file = `/difficulty/step-${String(n).padStart(2, "0")}.svg`
return <img src={file} width={54} height={28} alt={`Difficulty ${n} of ${STEPS.length}`} />
```

## Review and rebuild

Run `node design-lab/astra-difficulty/build.mjs` from the repository root. The generator reads the bot hints, engine labels and theme tokens, and reuses Legio’s V3 crest, Astra controls and Vexilla board pieces in the mocks. All 42 step drawings are standalone SVGs.

Headless Chrome exited at launch with SIGABRT. These PNGs use Sharp’s librsvg and Cairo renderer. The build checks SVG IDs and references, compares each PNG with a fresh render of its embedded HTML artwork, and checks adjacent standalone indicators in grayscale on all nine backgrounds. The grayscale sheet reads D1, D2, D3 on Dark, then the same order on Light. These are visual and pixel checks. Browser layout and player comprehension have not been tested.
