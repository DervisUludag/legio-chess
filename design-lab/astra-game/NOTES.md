# Legio Chess · Game screens

[Open the four-screen gallery](index.html) or [inspect the full-resolution sheet](game_sheet.png). Each standalone SVG has a 390 × 844 viewBox and an intrinsic size of 780 × 1688. The HTML displays it at phone size. The PNGs preserve the still composition at 2×. The gallery is a design preview. Its in-screen controls are artwork.

| Screen | Editable vector | Still |
| --- | --- | --- |
| Signifer’s March | [path.svg](path.svg) | [path.png](path.png) |
| Seven Lamps | [lamps.svg](lamps.svg) | [lamps.png](lamps.png) |
| Ranks | [ranks.svg](ranks.svg) | [ranks.png](ranks.png) |
| Rank up | [rankup.svg](rankup.svg) | [rankup.png](rankup.png) |

## Reading the screens

**Learn.** Follow the paving uphill from I to VI. The knight carries the red standard at IV, The Pay. The three checked stops contributed 5, 3 and 2 stitches. One more at IV brings the banner to 11 of 22. Each chevron represents a single stitch. The two locked milestones recede into the mist. The small shield and horse were drawn for this set in the style of the V3 relief.

**Daily puzzle.** Two complete spans and four solves make an 18-day streak. Wednesday’s copper-toned bronze lamp records a hint. The other three burn gold. The foreground shelf brings the unlit Friday lamp closer, with its label set to Today. The mini board shows Friday’s discovered check from the design brief, with White at the bottom. The dates are illustrative. In production, order lamps by the start of the current span, which can fall on any weekday.

**Ranks.** Read down the left column, then the right. The first six ranks use a plain boss, one chevron, two chevrons, a silver tessera, a staff and a standard. Centurio adds the curved vitis and red crest. Primus Pilus gains a laurel. Tribunus pairs silver with a broad red stripe. Legatus adds the cloak, wreath and custom shield. These are fictional game badges. The frame on Centurio marks the active rank. At 4,720 XP, progress from 3,500 to 5,500 is 61%, with 780 XP remaining.

**Promotion.** This separate moment shows the player reaching 5,500 cumulative XP. The Primus Pilus wreath expands around the helmet and the ladder sits behind a dark scrim. The modal replaces the brief’s small toast for this concept. Continue returns to the updated rank. Keep sound off by default.

## Palette and materials

| Role | Colours | Treatment |
| --- | --- | --- |
| Oxblood | `#8F1C2E` · `#580C1B` · `#D03943` | Enamel on the current stop, silk folds on banners, recessed buttons |
| Polished gold | `#814315` · `#D29940` · `#F1CD83` · `#FFF8BF` | Alternate narrow reflection bands and broad shaded returns on rims |
| Bronze and silver | `#713E2B` · `#ED8743` · `#595758` · `#DAD6C4` | Copper reflections on hinted lamps, cool highlights on the tablet and helmet |
| Night and type | `#100E10` · `#231516` · `#C9B8A3` · `#FFF1D2` | Georgia for titles and numerals, Avenir Next with Arial fallback for compact UI |
| Valley | `#606336` · `#152C20` · `#388187` · `#E9BC73` | Olive slopes, deep firs, blue-green river and sunlit paving |

All the artwork is local SVG geometry. A seeded generator varies the stones, tree silhouettes, textile grain, metal scratches and embers. The same raised rim switches from warm reflected gold to dark bronze as it turns away from the light. The typography uses system fonts, so line widths can vary by platform. Use the PNGs for exact visual review.

## React handoff

1. **Keep controls in the DOM.** Share a header, navigation, title and primary button. Size the art with a responsive SVG viewBox. Reserve room for device safe areas outside the composition. At large text sizes let the content scroll and keep the main action reachable. Give icon buttons accessible names and at least 44 × 44 CSS pixels of touch area.
2. **Share SVG definitions.** Extract the gradients, shield, horse, lamp bodies and rank symbols from `build.mjs` into a single sprite. Reuse them with `<use href="#rank6" />` for Centurio. If rendering several inline SVG roots, prefix their IDs and every corresponding reference with React’s `useId()`. Separate images in the gallery already isolate the IDs.
3. **Keep the map static between solves.** Memoize the terrain, river, paving and buildings from `scene()`. Place a fog layer over the next section, then the marker groups, knight and banner. Position real stop buttons using percentage coordinates derived from the same viewBox. Save per-stop counts in `legio.stitches`. Apply the pass counts 4, 2, 2, 2, 2 and 3. Replay completed lessons, explain the preceding requirement on a locked tap and send Continue to the next unfinished exercise.
4. **Build a lamp from independent layers.** Render its contact shadow, reflected light, metal body, wick and flame in that order. Map `legio.lamps` to gold, bronze, grey for a revealed answer, or unlit. The example artwork includes the first two and unlit. For grey, reuse the silver gradient with a subdued lit wick. Give each lamp a date and text state for assistive technology. Render the board from FEN with the same position as the playable puzzle.
5. **Derive the ladder from XP.** Read `legio.xp` and compute the highest threshold reached. Use `(xp - floor) / (next - floor)` for the progress element. At Legatus show maximum rank and omit the next threshold. Compare the previous and new rank when recording an XP event, so reopening the screen cannot trigger a second promotion. Use a native modal dialog with a labelled heading, focus on Continue, Escape dismissal and focus restoration.
6. **Animate only small groups.** The SVG styles already stagger four wick flickers, move the fog slowly, pulse the XP glint and float the promotion embers. They run only under `prefers-reduced-motion: no-preference`. In React, animate a newly earned stitch with a short stroke reveal and move the knight after the lesson passes. Keep the board and labels still. For a live modal, dim the existing screen with a scrim and use CSS backdrop blur where supported.

## Rebuild

From the repository root run `node design-lab/astra-game/build.mjs`. It uses the repository’s Sharp installation with librsvg and Cairo. No browser, network, external art or additional packages are needed. The script regenerates the SVGs, PNGs, gallery and sheet in this folder. It checks duplicate IDs, missing references and phone dimensions. Edit the generator before rebuilding to preserve design changes.
