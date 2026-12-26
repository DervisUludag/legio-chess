# C4 — COLOURS + LEGION

**The one idea:** C3's flag (every army flies a flag whose stripes are the points spent per piece type) with Aquila's legion elements: bronze, Roman-numeral standards and a small legion mark.

**Palette**
- Night `#0B0E1A`, panel `#12162A`, dim text `#9AA1B8`
- Ivory `#F1ECDF`
- Bronze `#B98B4F`, bronze highlight `#E6C387` (hairlines, frames, level standards, logo)
- Queen = vermilion `#E8432E`, Rook = cobalt `#2C4BDB`, Bishop = saffron `#F3B62F`, Knight = ivory `#F1ECDF`, Pawn = graphite `#3B4152`
- Board: light `#D8D2C2`, dark (softened cobalt) `#4C5FA3`

**Fonts:** Archivo variable (condensed black for the masthead and score, expanded heavy for headings and buttons); Instrument Serif italic for the tagline, verdict and "vs".

**From C2 Aquila**
- Levels I–X are ten small swallow-tail standards: bronze = passed, light bronze and taller = current, dark = locked.
- Bronze hairlines between sections, a bronze frame around the board, the switches and the secondary button.
- Logo mark: an abstract standard — a pole, two chevron "wings", a crossbar and a four-stripe pennant in the unit colours. No copied emblem.
- Board ranks stay 1–8: Roman numerals do not fit the 22 px rank column at 12 px ("VIII"), and plain numbers match the notation lessons.

**Codex's fixes applied**
- Home: masthead is two short lines beside the mark (was about a quarter of the screen). CTA "Build armies" with "Stockfish plays both sides · 2 games" under it. One line explains the matchup.
- Army: White/Black editing switch. Both flags are scaled against 30 pts on a shared 0–30 ruler; unspent points show as a hatched area (not visible here because both sides spend all 30; the header says "0 unspent"). Labels sit outside the stripes as "2 rooks · 10 pts". A stripe too narrow for its glyph puts the glyph above it. The selected square has a light fill and dark corner marks.
- Result: "Three Minors win" in words at the top; piece symbols on both flags; one game per graph with a Game 1 / Game 2 switch, a move axis with ticks every 5 moves and a plain caption ("Black (Three Minors) won by checkmate").
- 2 games everywhere; result "Three Minors 1 – 0 · 1 draw".
- No text under 12 px (checked in the render script; piece glyphs excluded). Bottom tab bar Home / Battle / Play / Learn.

**Play:** the board with your army's flag above it; captured material leaves the flag stripe by stripe; level picker = the ten standards.
**Learn:** lessons carry a piece colour plus its name; progress is the 12-bar strip.

**Known limits**
- Contrast was chosen by calculation for the text colours, not measured with a tool on the PNGs.
- The unit tray is a narrow column right of the board (52 px wide chips); check tap size on a real phone.
- Eval curve, move counts and the lesson title are illustrative. Pieces are Unicode glyphs (Apple Symbols); the app should use its SVG set.
- Still a fixed 390 × 844 mockup; responsive behaviour and enlarged text are not tested.
