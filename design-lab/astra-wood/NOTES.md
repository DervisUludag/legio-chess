# Legio Chess · Tournament boards

[Compare all four boards](wood_sheet.png) · [Compare all 36 pieces and five move markers](readability.png)

**W4, Legion wood**, keeps Dark’s cream, oxblood and gold. Pale maple sits beside oxblood-stained mahogany. Alternating ribbons and open pores show through the stain. The deeper mahogany rails carry fine gold inlay, four faceted diamonds and live coordinates. Both WebP sizes average to `#E2D6BE` and `#8C3F45` when rounded to the nearest sRGB channel. The UI keeps Dark’s text, surfaces, gold and metal gradients.

[Dark and W4 on the same Play screen](W4/dark-vs-w4.png) · [W4 pieces, markers and edge comparison](W4/readability.png)

**Keep the 0.7 px ivory edge on dark Legion pieces over mahogany.** At phone size the narrow stock line can disappear along the queen’s crown and the pawn base. The extra edge separates both contours while preserving their dark interiors. Leave the silver army and all pieces on maple unchanged.

**W1, Walnut & Maple.** The warmer walnut holds detail in the shadows, and the maple brings out the silver Legion pieces. Its espresso surround carries the oxblood and gold from the Scutum header into the board. **W2, Ebony & Boxwood, suits night play.** The cooler, near-black surround and striped ebony give the two square colours considerably more separation. Keep the ivory outlines on the dark squares, especially with Classic.

**W3, Green-stained wood**, pairs pale maple with a muted sage and teal stain. The stain gathers in the pores and lets warmer fibres show through the growth rings. The frame uses a deeper green cut with gold stringing. The green-black surround keeps Legio’s oxblood enamel and shared gold. See the [new navigation icons](../astra-tabs/NOTES.md) in the W3 previews. W1 and W2 retain the original mockups.

| 390 × 844 at 2× | Legion | Legion, move 14 | Vexilla | Classic | Tokens |
| --- | --- | --- | --- | --- | --- |
| W1 | [Start](W1/start.png) | [Midgame](W1/midgame.png) | [Start](W1/vexilla.png) | [Start](W1/classic.png) | [walnut](W1/theme.css) |
| W2 | [Start](W2/start.png) | [Midgame](W2/midgame.png) | [Start](W2/vexilla.png) | [Start](W2/classic.png) | [ebony](W2/theme.css) |
| W3 | [Start](W3/start.png) | [Midgame](W3/midgame.png) | [Start](W3/vexilla.png) | [Start](W3/classic.png) | [greenwood](W3/theme.css) |
| W4 | [Start](W4/start.png) | [Midgame](W4/midgame.png) | [Start](W4/vexilla.png) | [Start](W4/classic.png) | [legionwood](W4/theme.css) |

The midgame comes from a legal Ruy López line in [render.mjs](render.mjs). After 13…Nc6 the last move runs from a5 to c6. White has selected f3. The dots show g5, h4 and h2. The ring on e5 means capture. The script gets the position and targets from chess.js.

## Assets and sizes

W4’s **ship exports total 144,240 bytes** including the theme picker. The [1024 × 1024 board](W4/board-1024.webp) is 107,886 bytes and has 128 px squares. The [1120 × 1120 frame](W4/frame-1120.webp) is 34,030 bytes with a hard 48 px slice and a transparent 1024 px opening. The [128 × 128 thumbnail](W4/thumb.webp) crops a8 through d5 and weighs 2,324 bytes. It excludes rails and pieces so each of the picker's 16 squares is 32 px across.

The following table lists the lab masters and previews in bytes.

| File | W1 | W2 | W3 | W4 |
| --- | ---: | ---: | ---: | ---: |
| 2048 × 2048 board.webp | [382,538](W1/board.webp) | [385,938](W2/board.webp) | [362,932](W3/board.webp) | [354,812](W4/board.webp) |
| 2048 × 2048 board.png | [6,086,135](W1/board.png) | [5,843,962](W2/board.png) | [6,405,620](W3/board.png) | [6,568,902](W4/board.png) |
| 2240 × 2240 frame.webp with alpha | [101,644](W1/frame.webp) | [84,724](W2/frame.webp) | [105,686](W3/frame.webp) | [114,960](W4/frame.webp) |
| **Board + frame WebPs** | **484,182** | **470,662** | **468,618** | **469,772** |
| theme.css | 1,075 | 1,074 | 1,112 | 1,507 |
| start.png | 1,108,157 | 1,052,100 | 1,181,455 | 1,166,309 |
| midgame.png | 1,129,153 | 1,072,467 | 1,196,578 | 1,181,639 |
| vexilla.png | 1,111,588 | 1,057,813 | 1,184,689 | 1,170,499 |
| classic.png | 1,082,343 | 1,025,265 | 1,155,611 | 1,142,001 |

The four-column comparison measures 4608 × 2624 and the shared readability sheet measures 4608 × 1412. The [W4 proof](W4/readability.png) also shows all six dark Legion pieces with and without the extra outline on identical patches.

## Integration

1. For the full-size design assets, keep W1 through W4 next to [board.css](board.css). Load each theme.css after the existing app tokens and load board.css last. The wood themes inherit the gold ramps, enamel, army and remaining dark defaults from the root.
2. For a future app integration, use the wood group with ID `legionwood`, label “Legion wood” and swatches `#120708 / #8F1C2E / #C9A24A`. [W4/theme.css](W4/theme.css) uses relative URLs for the three ship exports. Load it after the shared [wood rules](../../src/styles/wood.css) with `data-theme` and `data-wood` both set to `legionwood`. If moving the exports to the app's public wood directory, map the URLs to that directory. Keep the check edge override after the shared defaults. The lab’s board.css switches to the larger files and 96 px slices for design work only.
3. Keep Board.tsx and its 64 buttons. The single background on .board is exactly 8 × 8 with no margin, each cell 256 × 256. The stringing occupies one pixel on each side of a seam. Use 100% × 100% background sizing with zero gap. A CSS checkerboard under the WebP covers loading and failure. Individual tile files would lose the continuous satin reflection. Both orientations have a light upper left. Leave the wood fixed when flipping the position.
4. The mitred frame is a separate 9-slice with a 96 px source border and a transparent 2048 px opening. The CSS uses a 16 px border on each side and 4 px for small diagrams. At 376 CSS px the playable area measures 344 px, or 43 px per square. The enlarged sheet and W1–W3 phones scale the full frame. W4 phone previews use the ship WebPs and stretch the eight rail and corner slices separately. In the app the 9-slice keeps rail thickness stable at other sizes. Keep .frame__ranks on the left and .frame__files below, positioned over the rails. Their gold serif lettering and dark engraved shadows follow the DOM order, so orientation and coordinate-free mini boards still work.
5. Retain 90% piece sizing. Legion has a contrasting edge in the source SVG. The dark-square CSS adds a fine ivory edge to both Vexilla armies and black Classic pieces. W4 also adds it to dark Legion pieces on mahogany. Light squares retain the original silhouettes. The settings below also override the hard-coded check and target rules. Test both orientations, the optional evaluation bar and small diagrams in the app before release.

## Move colours and measured contrast

| State | Light wood | Dark wood |
| --- | --- | --- |
| Last move | #FFB100 at 55%, 2 px #713705 inset | #FFDD4F at 62%, 2 px #FFF3AC inset |
| Selection | #80DDF6 at 84%, #062C43 corners | Same |
| Legal | #062C43 dot, #FFF4CD rim | #FFF4CD dot, #062C43 rim |
| Capture | Hollow 3 px ring in the dot colour, 1 px contrasting edges | Reverse the colours |
| Check | #FF8972 → #D71D38 → #AE0E27 radial, 3 px #87071B edge | Same radial, 3 px #FFC2B7 edge on W1/W2 and #FFD1C5 on W3/W4 |

[verify.mjs](verify.mjs) decodes the 2048 px WebPs and W4’s 1024 px WebP, excludes the outer three pixels of each square, averages sRGB channels per square, linearises them and computes relative luminance. Contrast is (higher luminance + 0.05) / (lower luminance + 0.05). The first ratio compares the means of the two groups. The minimum compares the dimmest light square with the brightest dark square.

| Board | Mean light Y | Mean dark Y | Mean contrast | Minimum contrast |
| --- | ---: | ---: | ---: | ---: |
| W1 | 0.609 | 0.106 | 4.22:1 | 3.08:1 |
| W2 | 0.567 | 0.037 | 7.09:1 | 5.13:1 |
| W3 | 0.722 | 0.145 | 3.96:1 | 3.13:1 |
| W4 master | 0.678 | 0.096 | 4.99:1 | 3.99:1 |
| W4 ship | 0.678 | 0.096 | 4.98:1 | 3.98:1 |

The table below shows the **lowest** ratio among 32 square averages per colour. Fills use sRGB alpha compositing. Selection corners are measured against the selected fill. All other cues are measured against the original wood. Capture uses the same colours as legal moves. Dot and rim have 13.16:1 contrast with one another.

| Surface | Last fill | Last edge | Selected fill | Corners | Legal dot | Check edge |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| W1 maple | 1.03 | 5.31 | 1.00 | 9.08 | 8.25 | 5.76 |
| W1 walnut | 2.55 | 4.80 | 2.90 | 7.41 | 4.91 | 3.51 |
| W2 boxwood | 1.01 | 4.95 | 1.00 | 8.98 | 7.68 | 5.36 |
| W2 ebony | 3.87 | 8.60 | 4.94 | 7.10 | 8.79 | 6.29 |
| W3 maple | 1.15 | 6.41 | 1.06 | 9.37 | 9.96 | 6.95 |
| W3 green | 2.23 | 4.05 | 2.54 | 7.77 | 4.14 | 3.30 |
| W4 maple, ship | 1.08 | 5.66 | 1.00 | 9.20 | 8.79 | 6.14 |
| W4 mahogany, ship | 2.88 | 5.83 | 3.41 | 7.29 | 5.95 | 4.74 |

Keep the inset lines and corners. Gold and blue fills alone can match pale wood in luminance. The red body of the check gradient can also approach walnut. The different shapes and contrasting edges carry these states. These figures describe averaged square colours. Individual grain, antialiasing and SVG details vary. Use the visual proof to assess the silhouettes.

On W3 the red check fill can match green wood in luminance. The lighter pink edge brings the worst check border from 2.97:1 to 3.30:1. At 43 px per square, the Legion edges separate both armies, the ivory rim keeps blue Vexilla pieces visible on green, and black Classic silhouettes retain their contours. The proof shows each piece on both colours. The verifier requires at least 3:1 between the two square groups at their closest and for the last-move edges, selection corners, dots and check borders on each square average.

## W4 piece and rail checks

The verifier renders every piece at 77 px, approximately 90% of a 43 CSS px square at 2×. It takes the median luminance of fully opaque pixels per SVG, then averages the six medians for each army. These ratios compare that estimate with each wood’s mean luminance before extra CSS outlines. Highlights, internal detail and built-in strokes affect the estimate. The [visual proof](W4/readability.png) shows the actual silhouettes on both colours.

| Army | Mean body vs maple | Mean body vs mahogany | Treatment on mahogany |
| --- | ---: | ---: | --- |
| Legion, silver | 1.70 | 2.93 | Keep the original dark stroke |
| Legion, oxblood | 8.90 | 1.78 | Add 0.7 px ivory |
| Vexilla, red | 6.56 | 1.32 | Keep 0.8 px ivory |
| Vexilla, blue | 4.77 | 1.05 | Keep 0.8 px ivory |
| Classic, white | 1.01 | 5.04 | Keep the original black stroke |
| Classic, black | 14.56 | 2.92 | Keep 0.8 px ivory |

The closest dark Legion body and dark square pair measures **1.16:1**. The existing `#EADCC2` stroke colour reaches 4.84:1 against the brightest dark square but its 1.8-unit stroke scales to about 0.70 CSS px. The proposed `#FFF4D5` outer edge gives the silhouette more width, and its solid colour reaches **5.98:1** or better. Silver Legion’s `#1B1F25` stroke reaches 10.04:1 on maple. These figures describe solid colours against square averages. Thin antialiased pixels will vary. The previews approximate CSS shadows with a two-pixel mask at 3×.

Gold coordinate text (`#FFE2A0`) measures at least 8.84:1 against the 16 sampled rail patches at Play size. The red check body can fall to 1.29:1 against mahogany. Keep the 3 px blush border, which measures at least 4.74:1. The verifier also checks each seam in both W4 WebPs, the alpha opening of both frames, the thumbnail against the top-left crop, and identical UI above and below the boards in the comparison.

## Origin and reproduction

[wood.mjs](wood.mjs) generates every wood pixel locally from deterministic seeds. It projects growth rings through angled cuts, bends fibres around changes in grain, adds longitudinal pores and cross-grain rays, then lights the assembled veneers with a broad satin reflection. The frame uses four longer cuts, shaded bevels, a narrow gold line and faceted corner inlays. No photos, stock textures, downloaded material or generative model inputs were used. The boards and frames contain no piece or brand artwork.

The phone mockups reuse this repository’s Legion and Vexilla SVGs, Scutum, rank, difficulty dial, knight and gold icons. Classic uses the existing cburnett set by Colin M. L. Burnett, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), as credited in [ATTRIBUTIONS.md](../../ATTRIBUTIONS.md). Retain that credit and licence for the Classic examples. The mockups add shadows and a contrasting outline at render time. No fonts or third-party piece files are redistributed as board assets.

Headless Google Chrome exited with SIGABRT at launch through playwright-core. The previews therefore use Sharp with librsvg/Cairo and system type. They are static design compositions using the WebPs, with illustrative player plates, move strip and toolbar. The [side-by-side](W4/dark-vs-w4.png) uses Dark’s flat square tokens and default metal frame on the left. Both sides use the same Play composition, opening position and 376 px frame footprint. Dark’s asymmetric rails give 44.5 px squares and W4’s four 16 px rails give 43 px squares. The CSS was parsed and the assets checked locally. Browser layout and interaction remain unverified. No app code was changed.

Run from the project root with the existing dependencies. The W3 and W4 phone previews use [bar.mjs](../astra-tabs/bar.mjs) and the SVGs in the adjacent astra-tabs folder. Run all three commands on a fresh checkout because the repository keeps PNGs local. Once W1–W3 previews exist, append `W4` to the first two commands to regenerate just W4 and the shared sheets.

```sh
node design-lab/astra-wood/wood.mjs
node design-lab/astra-wood/render.mjs
node design-lab/astra-wood/verify.mjs
```
