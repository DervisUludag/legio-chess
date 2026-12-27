# Legio Chess · Tournament boards

[Compare the three boards](wood_sheet.png) · [Compare all 36 pieces and five move markers](readability.png)

**Lead with W1, Walnut & Maple.** The warmer walnut holds detail in the shadows, and the maple brings out the silver Legion pieces. Its espresso surround carries the oxblood and gold from the Scutum header into the board. **Offer W2, Ebony & Boxwood, for night play.** The cooler, near-black surround and striped ebony give the two square colours considerably more separation. Keep the ivory outlines on the dark squares, especially with Classic.

**W3, Green-stained wood**, pairs pale maple with a muted sage and teal stain. The stain gathers in the pores and lets warmer fibres show through the growth rings. The frame uses a deeper green cut with gold stringing. The green-black surround keeps Legio’s oxblood enamel and shared gold. See the [new navigation icons](../astra-tabs/NOTES.md) in the W3 previews. W1 and W2 retain the original mockups.

| 390 × 844 at 2× | Legion | Legion, move 14 | Vexilla | Classic | Tokens |
| --- | --- | --- | --- | --- | --- |
| W1 | [Start](W1/start.png) | [Midgame](W1/midgame.png) | [Start](W1/vexilla.png) | [Start](W1/classic.png) | [walnut](W1/theme.css) |
| W2 | [Start](W2/start.png) | [Midgame](W2/midgame.png) | [Start](W2/vexilla.png) | [Start](W2/classic.png) | [ebony](W2/theme.css) |
| W3 | [Start](W3/start.png) | [Midgame](W3/midgame.png) | [Start](W3/vexilla.png) | [Start](W3/classic.png) | [greenwood](W3/theme.css) |

The midgame comes from a legal Ruy López line in [render.mjs](render.mjs). After 13…Nc6 the last move runs from a5 to c6. White has selected f3. The dots show g5, h4 and h2. The ring on e5 means capture. The script gets the position and targets from chess.js.

## Assets and sizes

All sizes below are bytes. Ship the two WebPs for the selected theme. Keep the lossless PNGs for design or export.

| File | W1 | W2 | W3 |
| --- | ---: | ---: | ---: |
| 2048 × 2048 board.webp | [382,538](W1/board.webp) | [385,938](W2/board.webp) | [362,932](W3/board.webp) |
| 2048 × 2048 board.png | [6,086,135](W1/board.png) | [5,843,962](W2/board.png) | [6,405,620](W3/board.png) |
| 2240 × 2240 frame.webp with alpha | [101,644](W1/frame.webp) | [84,724](W2/frame.webp) | [105,686](W3/frame.webp) |
| **Board + frame WebPs** | **484,182** | **470,662** | **468,618** |
| theme.css | 1,075 | 1,074 | 1,112 |
| start.png | 1,108,157 | 1,052,100 | 1,181,455 |
| midgame.png | 1,129,153 | 1,072,467 | 1,196,578 |
| vexilla.png | 1,111,588 | 1,057,813 | 1,184,689 |
| classic.png | 1,082,343 | 1,025,265 | 1,155,611 |

Shared files include [board.css](board.css) at 4,362 bytes, wood_sheet.png at 8,272,402 bytes and readability.png at 3,369,661 bytes.

## Integration

1. For the full-size design assets, keep W1, W2 and W3 next to board.css. Load each theme.css after the existing app tokens and load board.css last. The wood themes inherit the gold ramps, enamel, army and remaining dark defaults from the root.
2. For a future app integration, use the wood group with ID `greenwood` and swatches `#071410 / #8F1C2E / #D4AB60`. If using the app’s 48 px frame slices, export a 1120 px frame and 1024 px board from these masters. Supply the thumbnail separately. Keep W3’s `--wood-check-dark` after the shared wood defaults. The flat board tokens also supply the share-card canvas.
3. Keep Board.tsx and its 64 buttons. The single background on .board is exactly 8 × 8 with no margin, each cell 256 × 256. The stringing occupies one pixel on each side of a seam. Use 100% × 100% background sizing with zero gap. A CSS checkerboard under the WebP covers loading and failure. Individual tile files would lose the continuous satin reflection. Both orientations have a light upper left. Leave the wood fixed when flipping the position.
4. The mitred frame is a separate 9-slice with a 96 px source border and a transparent 2048 px opening. The CSS uses a 16 px border on each side and 4 px for small diagrams. At 376 CSS px the playable area measures 344 px, or 43 px per square. The sheet and phones use the full frame scaled to fit. In the app the 9-slice keeps rail thickness stable at other sizes. Keep .frame__ranks on the left and .frame__files below, positioned over the rails. Their gold serif lettering and dark engraved shadows follow the DOM order, so orientation and coordinate-free mini boards still work.
5. Retain 90% piece sizing. Legion has a contrasting edge in the source SVG. The dark-square CSS adds a fine ivory edge to both Vexilla armies and black Classic pieces. Light squares retain the original silhouettes. The settings below also override the hard-coded check and target rules. Test both orientations, the optional evaluation bar and small diagrams in the app before release.

## Move colours and measured contrast

| State | Light wood | Dark wood |
| --- | --- | --- |
| Last move | #FFB100 at 55%, 2 px #713705 inset | #FFDD4F at 62%, 2 px #FFF3AC inset |
| Selection | #80DDF6 at 84%, #062C43 corners | Same |
| Legal | #062C43 dot, #FFF4CD rim | #FFF4CD dot, #062C43 rim |
| Capture | Hollow 3 px ring in the dot colour, 1 px contrasting edges | Reverse the colours |
| Check | #FF8972 → #D71D38 → #AE0E27 radial, 3 px #87071B edge | Same radial, 3 px #FFC2B7 edge on W1/W2 and #FFD1C5 on W3 |

[verify.mjs](verify.mjs) decodes the shipping WebP, excludes the outer three pixels of each square, averages sRGB channels per square, linearises them and computes relative luminance. Contrast is (higher luminance + 0.05) / (lower luminance + 0.05). The first ratio compares the means of the two groups. The minimum compares the dimmest light square with the brightest dark square.

| Board | Mean light Y | Mean dark Y | Mean contrast | Minimum contrast |
| --- | ---: | ---: | ---: | ---: |
| W1 | 0.609 | 0.106 | 4.22:1 | 3.08:1 |
| W2 | 0.567 | 0.037 | 7.09:1 | 5.13:1 |
| W3 | 0.722 | 0.145 | 3.96:1 | 3.13:1 |

The table below shows the **lowest** ratio among 32 square averages per colour. Fills use sRGB alpha compositing. Selection corners are measured against the selected fill. All other cues are measured against the original wood. Capture uses the same colours as legal moves. Dot and rim have 13.16:1 contrast with one another.

| Surface | Last fill | Last edge | Selected fill | Corners | Legal dot | Check edge |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| W1 maple | 1.03 | 5.31 | 1.00 | 9.08 | 8.25 | 5.76 |
| W1 walnut | 2.55 | 4.80 | 2.90 | 7.41 | 4.91 | 3.51 |
| W2 boxwood | 1.01 | 4.95 | 1.00 | 8.98 | 7.68 | 5.36 |
| W2 ebony | 3.87 | 8.60 | 4.94 | 7.10 | 8.79 | 6.29 |
| W3 maple | 1.15 | 6.41 | 1.06 | 9.37 | 9.96 | 6.95 |
| W3 green | 2.23 | 4.05 | 2.54 | 7.77 | 4.14 | 3.30 |

Keep the inset lines and corners. Gold and blue fills alone can match pale wood in luminance. The red body of the check gradient can also approach walnut. The different shapes and contrasting edges carry these states. These figures describe averaged square colours. Individual grain, antialiasing and SVG details vary. Use the visual proof to assess the silhouettes.

On W3 the red check fill can match green wood in luminance. The lighter pink edge brings the worst check border from 2.97:1 to 3.30:1. At 43 px per square, the Legion edges separate both armies, the ivory rim keeps blue Vexilla pieces visible on green, and black Classic silhouettes retain their contours. The proof shows each piece on both colours. The verifier requires at least 3:1 between the two square groups at their closest and for the last-move edges, selection corners, dots and check borders on each square average.

## Origin and reproduction

[wood.mjs](wood.mjs) generates every wood pixel locally from deterministic seeds. It projects growth rings through angled cuts, bends fibres around changes in grain, adds longitudinal pores and cross-grain rays, then lights the assembled veneers with a broad satin reflection. The frame uses four longer cuts, shaded bevels, a narrow gold line and faceted corner inlays. No photos, stock textures, downloaded material or generative model inputs were used. The boards and frames contain no piece or brand artwork.

The phone mockups reuse this repository’s Legion and Vexilla SVGs, Scutum, rank, difficulty dial, knight and gold icons. Classic uses the existing cburnett set by Colin M. L. Burnett, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), as credited in [ATTRIBUTIONS.md](../../ATTRIBUTIONS.md). Retain that credit and licence for the Classic examples. The mockups add shadows and a contrasting outline at render time. No fonts or third-party piece files are redistributed as board assets.

Headless Google Chrome exited with SIGABRT at launch through playwright-core. The previews therefore use Sharp with librsvg/Cairo and system type. They are static design compositions using the WebPs, with illustrative player plates, move strip and toolbar. The CSS was parsed and the assets checked locally. Browser layout and interaction remain unverified. No app code was changed.

Run from the project root with the existing dependencies. The W3 phone previews use [bar.mjs](../astra-tabs/bar.mjs) and the SVGs in the adjacent astra-tabs folder. Append `W3` to the first two commands to regenerate just W3 and the comparison sheets.

```sh
node design-lab/astra-wood/wood.mjs
node design-lab/astra-wood/render.mjs
node design-lab/astra-wood/verify.mjs
```
