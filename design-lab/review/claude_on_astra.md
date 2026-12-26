# Claude on Astra: review of C1 / C2 / C3

Images reviewed: `astra/chrome/*.png` and `chrome_sheet.jpg` (real Chrome renders), plus HTML source and NOTES/SUMMARY.

## Scores (1–10)

| | C1 Signal Corps | C2 House of Tides | C3 The Vanguard |
|---|---|---|---|
| Originality (not generic AI) | 6 | 5 | 8 |
| Fit to brief + "Chess Legion" | 7 | 4 | 7 |
| Phone readability at night | 7 | 8 | 5 |
| Understandable for casual fan | 7 | 8 | 7 |
| Feasibility in React | 8 | 5 | 7 |
| Scales to Play + Learn | 8 | 6 | 7 |
| **Total / 60** | **43** | **36** | **41** |

## Problem affecting all three: the HTML is not HTML

Every `*.html` is one Cairo-exported `<svg>` with all text outlined to paths (0 `<text>` nodes, no Google Fonts link, 0.85–1.4 MB per screen). So:
- None of the fonts in the NOTES (Inter Display, Lora, Merriweather, Roboto Mono) can be checked, and nothing can be copied into components. Each screen has to be rebuilt by hand.
- Screen readers get only the long `aria-label` on the svg. Text cannot be selected, scaled or translated (TR later).
- The brief asked for self-contained HTML/CSS. Treat these files as pictures, not as specs.

**Content mismatch on all army screens:** the side called "Three Minors" has **four** minors on the board (2N + 2B). The "Queen" side keeps Q + N (it lost Bc1, Bf1, Ng1). The points are right (30 = 30), but a casual fan who counts pieces will be confused. Show the trade as a difference ("Queen ⇄ 3 minors") or highlight the removed and added units. Also, no board labels which colour belongs to which army. Only C2 puts the army names at the board edges.

## C1 Signal Corps (carbon + lime field display)

- **Good:** the clearest "war room" idea. Twin 30-segment meters plus "EQUAL MATERIAL" show the balance at a glance. The registration-corner board frame is distinctive and cheap to build in CSS. The verdict screen is strong (huge 1–0, trace ending in lime). It has the best path to Play (clocks in the meters) and Learn (corners as a focus cue).
- **Lime on near-black, italic condensed black type** is the esports/fintech look. It is close to generic dark "tech" UI and says "Signal Corps" more than "Legion". Nothing on any screen shows Roman numerals or legion standards. Levels I–X appear only as text.
- **Tiny mono labels:** on Home "OPERATIONS" and "DAILY BATTLE"; on Army "EQUAL MATERIAL" and "WHITE UNITS"; on Result "STOCKFISH / 2 GAMES", "MATE / 44" and the graph axes "Minors", "Queen" and "Move". All are about 9–11 px, and the steel-grey ones are low contrast. Raise to ≥ 12 px and lighten the steel text.
- Result: "1 DRAW" is tiny and floats over the radar rings, away from the score. It is part of the verdict, so it needs weight.
- Army: black pieces on the steel dark squares (#617887) are only medium contrast. The roster tile "B 0" looks disabled rather than meaning "0 left".
- No persistent navigation: Home lists Battle/Play/Learn, but the other screens have only a hamburger menu.

## C2 House of Tides (navy chart table, fleets)

- **Theme vs name:** fleets, ships and tides are naval. "Legion" is a land army. This is the weakest fit to the name, and the subtitle "House of Tides" competes with the brand.
- **Generic risk:** a flat-vector ship with a big orange sun, a navy and coral palette, serif headlines and a soft coral pill button. This is the stock "illustrated landing page" look, close to the cream/serif/terracotta pattern the brief bans, only darker.
- **Feasibility:** it depends on a large custom illustration (home + result flagship), and every new battle would need art. It also uses three typefaces (Lora + Merriweather + Inter), one more than it needs.
- **Good:** the best board (coordinates on all four sides, brass double rule, army name and points at each edge). It is the easiest screen to read at night, has a bottom tab bar and the two crest buttons for "Who wins?". Borrow the board edge labels whatever wins.
- The Result score "1 – 0" in thin Lora is the least verdict-like of the three. The win does not hit.

## C3 The Vanguard (screenprint regiment poster)

- **Good:** the most original. Halftone, stamped "1 DRAW", and the poster silhouette reads at thumbnail size, which matches the Shorts channel. The Result is a real verdict ("Three Minors win" over a huge 1–0). The two-row roster on Army (both sides aligned, missing units easy to spot) is the best army-builder idea in the set. The diverging bar eval graph is clearer for casual fans than a line.
- **Night readability:** full-bleed vermilion (#FF4829) covers the top half of Home and Result. That is glaring in a dark room and works against "dark by default". Keep vermilion for accents and the score block, and set the hero on plum with red ink.
- **Contrast:** pink text on vermilion (the "Three Minors" points band on Army, "THREE MINORS / QUEEN" labels on Result) is weak. Black pieces on the clay squares (#BE716C) are muddy. The Army roster counts are small superscripts beside the glyphs.
- Result: the draw stamp covers part of the "0". Move it off the digit.
- **Legion fit:** reads as "regiment poster / propaganda print". It is martial but not Roman-legion, and the staircase and sunburst motif comes close to political-poster pastiche. Keep the ink and stamps, and drop the rays.
- No bottom navigation (same as C1).

## Winner: C1 Signal Corps, taking two parts from C3 and one from C2

C1 is the safest to build and the clearest system across Battle, Play and Learn. It is also the only one whose core idea (a live instrument for material and eval) is functional rather than decoration. It needs more "Legion" and less "esports" before building:

1. **Give it a Legion identity:** add one bronze/oxblood secondary next to the lime (or swap lime for a signal amber), show Roman-numeral levels I–X as a visible selector, and use a standard/banner mark in the logo instead of the slanted bars. Keep the corner-mark board.
2. **Fix the army content and its legibility:** add C3's two-row roster (both armies visible at once), C2's army names and points on the board edges, and an explicit "Queen ⇄ 3 minors" trade marker so the four-minors board makes sense. Black pieces need a lighter dark square or a keyline.
3. **Readability and accessibility pass:** no text under 12 px, steel grey lightened to ≥ 4.5:1 on carbon, "1 DRAW" moved under the score at real size, a bottom tab bar (Home/Battle/Play/Learn), and rebuild as real HTML/CSS text with Google Fonts (not outlined SVG) so it can be checked and turned into React.
