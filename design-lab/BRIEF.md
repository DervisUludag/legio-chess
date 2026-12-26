# Design brief: Chess Legion (working name)

The current MVP looks generic and "AI-made". We need **3 distinct, original visual concepts** before we restyle the app. This is design only: static mockups, no app code changes.

## The product
A free web app (PWA, phone-first) for curious chess fans who come from our "Who Wins?" shorts (channel: Decide in 3):
1. **Battle:** build two unequal armies with a points counter; Stockfish plays both sides N times; you see the score ("Queen 6–0").
2. **Play:** normal chess or your custom army vs Stockfish at levels 1–10.
3. **Learn:** short interactive lessons (castling, notation, piece values, tactics) with puzzles.
4. **Share:** a result card for Instagram.

Users: 16–40, casual to club level, many watch at night in dark mode. The tone is playful but premium, not childish, and not a dry expert tool.

## What to avoid (seen in competitors and in our MVP)
- Chess.com's green board with flat icons and Lichess's plain grey look. Kids' cartoon styles (ChessKid). Old paper looks (Dr. Wolf).
- Generic AI design: centred everything, rounded cards everywhere, purple-to-blue gradients, emoji icons, the same glassy card repeated, a cream background with a serif and a terracotta accent.
- Copying any real brand. Battle Chess (Interplay) uses cartoon warriors, so don't do that.

## What we want
- Each concept has **one strong idea from the world of armies, legions and war rooms**, translated into UI with restraint. Examples (pick your own, these are only hints): a "war room / tactical map" with grid coordinates, unit markers and a command console; "legion standards": banners, shield shapes, Roman numerals for levels, bronze and oxblood; "tournament night": black marble, a spotlight on the board, brass details.
- Dark by default. Premium materials and real typographic hierarchy (Google Fonts only).
- A **distinctive board** treatment: colours, frame and coordinates. Pieces stay standard Staunton shapes (Unicode glyphs or simple SVG) so they read at a glance.
- The **army builder** must feel like assembling a legion: units, a points budget, balance between the two sides.
- The **result screen** must feel like a verdict: big score, a short line ("The Queen holds: 6–0"), and an eval graph.

## Deliverables (your own folder only)
For each concept (C1, C2, C3):
- `C1/home.html`, `C1/army.html`, `C1/result.html`: three static phone screens, 390×844, self-contained HTML/CSS (Google Fonts allowed, no other network).
- Render each to PNG at 390×844 @2x with headless Chrome through playwright-core from the app repo: `node -e` script using `chromium.launch({executablePath:"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"})`. File names: `C1/home.png`, and so on.
- `C1/NOTES.md`: the concept name, the one idea, palette (hex), fonts, board treatment, what makes it different, and how it would scale to the Play and Learn screens.
- `concepts_sheet.png`: all 9 screens in a 3×3 grid, labelled.

Use real content: the app name "Chess Legion", the battle "Queen vs Three Minors", 30 pts vs 30 pts, the result "Three Minors 1 – 0 · 1 draw", and the levels "I–X".
