# Legio Chess · C1 Scutum

[Compare both finishes](final_sheet.png) at 100% zoom to see the actual 1024, 180, 48 and 16 px sizes. The sheet previews rounded corners on the two larger tiles. All app files are opaque squares with full-bleed backgrounds.

## Which file to use

| Use | Files |
| --- | --- |
| Colour masters | [Flat](icon_flat.svg) and [gold relief](icon_3d.svg) |
| App icons | `icon_flat_<size>.png` and `icon_3d_<size>.png` at 1024, 512, 192, 180, 48, 32 and 16 px |
| Apple touch | `apple-touch-icon_flat.png` and `apple-touch-icon_3d.png` are copies of the 180 px tiles |
| PWA | `pwa-192_<finish>.png` and `pwa-512_<finish>.png` are copies of the standard tiles for purpose `any` |
| Browser tabs | [Relief](favicon_3d.ico) and [flat](favicon_flat.ico) each contain 16, 32 and 48 px frames. [favicon.ico](favicon.ico) uses relief by default. |
| Single ink | [Oxblood](mark_mono.svg) on light surfaces and [white](mark_mono_white.svg) on dark surfaces. The face, rivet holes and engraved lines are transparent. |
| Dark backgrounds | [Horizontal](lockup_horizontal.svg) and [stacked](lockup_stacked.svg) with polished gold LEGIO and pale gold CHESS |
| Light backgrounds | [Horizontal](lockup_horizontal_on_light.svg) and [stacked](lockup_stacked_on_light.svg) with deeper gold LEGIO and oxblood CHESS |

Every lockup comes as a transparent SVG and PNG. Horizontal artwork is 1600 × 480 and stacked artwork is 1152 × 1280. Both words use C1’s custom outlined capitals. All SVGs are self-contained, with no linked images or fonts.

## Palette

| Colour | Hex | Application |
| --- | --- | --- |
| Oxblood | `#8F1C2E` | Shield face, single-ink mark and light-background CHESS |
| Deep wine | `#480918` | Flat tile behind the shield |
| Polished gold | `#D9B45A` | Flat knight, rim, diamond and lettering accents |
| Pale gold | `#FFF4BF` | Bright reflection |
| Bronze | `#703009` | Deep recesses in the relief |
| Warm ivory | `#F8E4B4` | Dark-background CHESS |

## Construction and changes from C1

- The shield is centred on x = 512 in a 1024-unit square. Its outer width grew from 692 to 744 units. A 54-unit rim holds twelve symmetrically placed rivets. The diamond below the foot repeats in the lettering.
- The knight has a new profile. One cubic curve runs from the front of the neck to the jaw. Two curves form the back of the crest, with a tapered channel and four short cuts defining the mane. A pointed ear, almond eye and short mouth opening separate the features. The foot clears the inside rim on both sides.
- The flat version uses solid fills. The relief adds an upper-left light, domed rivets, bevels, a recessed wine-red face and cast shadows. Separate gold planes describe the brow, cheek, neck and mane. A single inset rule replaces C1’s paired lines. The rays, pinstripes, flares and corner flourishes were removed.
- For small sizes, use the supplied PNGs or ICO frames. The eye and main cuts have extra contrast at 48 px. The 32 px flat tile drops fine mane cuts. At 16 px the rim and foot align to the pixel grid, and the rivets and diamond give way to a larger, simpler silhouette.

## Rebuilding

Run `node design-lab/astra-logos/C1_final/build.mjs` from the project root with the existing Sharp dependency installed. The script writes the SVGs, PNGs, ICOs and comparison sheet in this directory. Only the sheet labels use system fonts (Georgia and Helvetica).
