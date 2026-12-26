# C5 — AQUILA COLOURS (dark) · app name: Legio Chess

**The one idea:** Aquila's look (oxblood, bronze, bone, banners, standards) carrying the Colours features: each army's flag is its points budget, the balance check and the result podium. The light theme is `../C5L/` and the steel theme `../C5S/`; all come from one generator (`../c5.mjs`, tokens `DARK` / `LIGHT` / `STEEL`; full list in `../THEME_TOKENS.md`).

**Palette — two hues plus neutrals**
- Ground `#120708` with one soft oxblood glow `#2E0C12`
- Hue 1, oxblood `#8F1C2E`: primary buttons, passed levels, Black army, logo banner
- Hue 2, bronze `#B98B4F`, highlight `#E6C387`: frames, hairlines, standards, active states only
- Neutrals: bone `#EBE0CA`, dim text `#B5A28C`, ink `#1A0A0B`
- White army stripes (bone tones): `#F4EBD8` `#E0D3B8` `#CDBD9E` `#B9A785` `#9C8A6B`
- Black army stripes (wine tones): `#A32238` `#8A1C2E` `#731726` `#5C121E` `#430D16`
- Board: light bone `#E2D6BE`, muted oxblood `#8C3F45`, flat bronze frame

**Fonts:** Cinzel only for titles, the score and the Roman level numerals. Cormorant Garamond italic only for the tagline, the verdict line and "vs". Inter (400–700), upright, 14–16 px for all UI text.

**Logo:** the C2 Aquila banner — an oxblood swallow-tail banner hanging from the top edge with the knight and a large "L" (70 × 128 on Home). Army and Result carry a compact knight + "L" banner (34 × 58). "LEGIO" did not fit the banner at a readable size, so the mark is the "L".

**Screens**
- Home: the featured battle runs at once ("Watch Stockfish fight (2 games)", with "Stockfish plays both sides." above it); "Edit armies" is secondary. Levels are two rows of five standards, 62 × 44 each, labelled "Difficulty 5/10". Play and Learn rows have chevrons.
- Edit armies: 44 px White/Black switch; both flags on a 0–30 "Points used" ruler with "30 / 30 · 0 pts left"; each stripe shows count + glyph ("2♜"); full "2 rooks · 10 pts" labels for the side being edited; a comparison line ("Equal points"); the hint "Tap a piece to remove or swap it"; a 352 px board (44 px squares); Remove (+9 pts) / Swap / Undo for the selected piece; the tray below the board; "Run 2 games" in the header.
- Result: "Three Minors win", big "1 – 0", then the one score line "Three Minors 1 – 0 · 1 draw". Flags keep Home's order (Queen left, Minors right) with "0 wins" / "1 win" beside the names; the winner's banner hangs longer. One game per graph with a 44 px game switch, move ticks, "Mate on move 47", a hatched fill under 0 and the caption "Above 0 = Queen side better, below 0 = Minors better". Share card, Rematch, Edit armies.
- Tab bar: Home · Start / Battle · Watch / Play · Challenge / Learn · Lessons.

**Checks run by `build5.mjs`:** no text under 14 px (piece glyphs excluded), nothing outside the screen or under the tab bar, text contrast at least 4.5:1 wherever the text sits on a solid colour (text over the page background gradient is not measured by the script).

**Known limits**
- The dots on c1, f1 and g1 show the valid-square marker for moving the selected queen; the same marker is meant for "after a tray pick", which is a different state and is not drawn.
- The Black flag shows its full labels only when Black is being edited (no room for both at 14 px).
- The Edit armies screen is full to the last pixel at 844 px; on shorter phones it must scroll. The graph's y-axis shows only 0 (no pawn scale, on purpose).
- Board ranks are 1–8. The knight stripe on the small banners is too narrow for a count. Eval curve, move counts and lesson title are illustrative. Pieces are Unicode glyphs.
