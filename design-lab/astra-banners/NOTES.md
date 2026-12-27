# Legio Chess · Today’s battle

[Compare the four screens at 2×](banners_sheet.png)

**I’d ship O1.** The count, piece and total sit together on one tap target. The rigid crossbar keeps the two names aligned even as the fringe and folds catch the light. On parchment, the same red and blue cloth preserves the contrast of the gold thread. For mixed armies, borrow O3’s rows.

| Concept | Tap to preview | Editable art | 780 × 1688 still | Initial pick | HTML, gzip |
| --- | --- | --- | --- | --- | --- |
| O1 · Vexilla | [Dark](O1.html) | [SVG](O1.svg) | [PNG](O1.png) | 5 Knights | 131 KiB |
| O2 · On the ledge | [Dark](O2.html) | [SVG](O2.svg) | [PNG](O2.png) | None | 184 KiB |
| O3 · Enamel shields | [Dark](O3.html) | [SVG](O3.svg) | [PNG](O3.png) | Two Rooks | 39 KiB |
| O1 · Vexilla | [Light](O1-light.html) | [SVG](O1-light.svg) | [PNG](O1-light.png) | None | 126 KiB |

Open any HTML file locally. Tap either army, switch sides, or tap the current choice again to clear it. Tab and Space or Enter work through native buttons. The halo, check seal and text below the duel all reflect the choice. Reloading resets the preview. The other Home controls are visual context only.

Each mockup uses a 390 × 844 viewBox. The HTML scales down on smaller devices. Each SVG includes editable text, gradients, reusable reliefs and embedded textures. The cloth weave, stone, lighting and landscape were generated for this set. The chess pieces, eagle finials, crest and lamp are original drawings. The eagles are fictional ornaments. Nothing is loaded from the network. The PNGs preserve the reference typography if Georgia or Avenir Next is unavailable.

## Data and composition

- O1 and O2 show the app’s `5-knights-vs-5-bishops` preset. Each side scores 5 × 3 = 15 Classic points. Each gold stripe is a single full-width segment. In O2 the stripe follows the cloth and the names and scores stay fixed on the stone.
- O3 uses `queen-vs-2-rooks`. The Queen scores 9 + 6 + 6 + 8 = 29. Two Rooks scores 10 + 6 + 6 + 8 = 30. Each side also has two bishops, two knights and eight pawns. The four stripe segments follow the row order. The small dark remainder on the left is the unused point. As on Home, kings have no material value and are omitted.
- Oxblood represents side A (White), midnight blue represents B (Black). These are concept colours for both themes. The compact Astra-style header and four Home tabs leave room for the taller flags, primary action and daily puzzle. The rank, puzzle and streak are illustrative.

## Home implementation

1. In `src/components/Home.tsx`, keep the existing two `duel__side` buttons, daily pick storage, watch action and edit action. Replace only the featured flag artwork. Place a noninteractive VS medallion between the buttons. Preserve `aria-pressed`, a visible keyboard focus ring and a live status line. Include the name, piece counts and formatted total in each button’s accessible name.
2. In `src/components/Ui.tsx`, reuse `budgetOf(board)`, `pointsOf` and `fmtPts`. Subscribe to the active points system. For each nonzero count in Q, R, B, N, P order, set the stripe fraction to `stripeValue(kind, count) / budget`. Retain unused space and the Kaufman bishop-pair bonus. For a single type, combine the army name and count as shown. For two to five types, shorten the emblem area and use O3’s live rows. Let long names wrap and the panel grow with text size. Keep all counts visible even when a stripe is very narrow.
3. Share the gold gradients, piece paths and finials in an SVG sprite. Prefix IDs per instance when inlining multiple roots. Paint a CSS radial spotlight behind the poles, then the contour glow, cloth, trim, piece and live labels. Use clipped repeating linear gradients for stitching and alternating pale gold, amber and bronze stops for reflective edges. The check belongs above the fringe. Only the selected button shows the glow and seal.
4. For a smaller DOM, bake each static cloth, trim and fringe combination into a transparent 2× WebP. Cache the two layers across themes. Leave the emblems, stripes, names, scores and pick controls live. The contact sheet and full-screen PNGs are review assets. The transfer sizes above are for each complete standalone HTML preview measured with gzip.
5. Only O2 moves. Its CSS skews each cloth by at most 0.63° and varies its width by 0.6% about its pole over 5.6 seconds. The poles, ledge, text, medallion and buttons stay fixed. Keep both the wave and selection transition inside `@media (prefers-reduced-motion: no-preference)` so the static state is the default.

## Verification

The four exported PNGs match their SVG renders and the corresponding sheet regions pixel for pixel. The embedded button handlers passed simulated selection, switching and clearing checks for all four files. The browser connection was unavailable for live device testing.
