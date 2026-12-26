# C1 — GRID NORTH

**The one idea:** the app is a war room. Every screen is a tactical map or a report from it: the battle is an "operation", the army builder is an "order of battle", the result is an "after-action report".

**Palette**
- Night map `#090E11`, panel `#0E161A`, grid line `#22333B`
- Ink `#DDE9E5`, dim `#6C8389`
- White force (cyan) `#5AD8CA`, Black force / action (signal orange) `#FF5630`
- Board: light `#93AAA9`, dark `#4A636C`

**Fonts:** Big Shoulders Display (600/800/900) for titles and numbers; IBM Plex Mono (400/500/600) for labels and data.

**Board:** a map sheet in two sea-greys with a fine survey grid over it, a 1 px ink outline, orange registration brackets at the corners, and coordinates outside the board as ruler ticks (ranks left, files below). Selected square = orange box.

**What makes it different:** no cards, no rounded corners, no gradients. Hairline rules, left alignment, one outlined word in the title, and two force colours used only as data (cyan = White, orange = Black and the primary action). Far from the brown-and-gold MVP and from chess.com / Lichess.

**Play:** the same map full width; the move list becomes a mono "signal log"; levels I–X are the ten-cell scale already on the home screen; the eval bar is a vertical gauge on the map's edge.
**Learn:** each lesson is a numbered "briefing" (01–12) with the map on top and one objective line; puzzles mark the target square with the orange brackets.

**Known limits:** condensed caps and mono labels are small (10 px) — they need a size check on real phones. Pieces are Unicode glyphs (Apple Symbols); the app would use its SVG set.
