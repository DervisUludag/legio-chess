# Decide in 3: Who Wins? (working name)

A mobile-first chess web app / PWA from the Decide in 3 "Who Wins?" shorts.

- **Battle:** build two armies with a live points counter and material limits, or load a battle from our videos.
- **Who wins?:** Stockfish plays both sides in a series of games, colours swapped every game, with a score and a move-by-move replay.
- **Play:** normal chess (or any battle) vs Stockfish at 10 levels, with undo, hint, draw offer and resign.
- **Learn:** six short lessons (piece moves, castling, notation, piece values, Stockfish depth/eval, tactics with five engine-checked puzzles). Each ends with a link to its short.
- **Daily battle** (a simple rotation), **share card** (PNG) and deep links like `/?battle=queen-vs-3-minors`.

Everything runs in the browser: Stockfish 19 (lite NNUE, single-threaded WebAssembly) in a Web Worker. No server, no account, no ads, no tracking.

## Run it locally

Requires Node 20+.

```bash
npm install
npm run dev          # http://localhost:5173 (also on your LAN, for testing on a phone)
```

Production build and preview (this is what a static host would serve; the service worker / PWA only runs in this mode):

```bash
npm run build
npm run preview      # http://localhost:4173
```

`npm run dev` and `npm run build` first copy the engine (`node_modules/stockfish/bin/stockfish-19-lite-single.{js,wasm}` + its licence) into `public/engine/`.

Other scripts:

- `npm run verify-puzzles`: checks every Learn puzzle with Stockfish (multipv 3) and chess.js.
- `npm run screenshots`: phone-size screenshots of the main screens into `screenshots/` (needs `npm run preview` running, and Google Chrome installed). It also works as an end-to-end smoke test: simulation, share card, play and puzzle flows.

## Deep links

| Link | Opens |
|---|---|
| `/?battle=<slug>` | a battle from our videos in the builder (`queen-vs-3-minors`, `queen-vs-2-rooks`, `8-pawns-vs-queen`, `8-queens`, `3-queens-vs-16-pieces`, `5-knights-vs-5-bishops`, `queen-vs-knight-bishop-3-pawns`, `every-pawn-a-queen`) |
| `/?battle=<slug>&view=sim` | straight to the simulation |
| `/?fen=<board part of a FEN>` | a custom battle (the share card uses this for custom builds) |
| `/?view=play` / `/?view=about` | Play / credits |
| `/?adslot=1` | shows the reserved (empty) banner area, for layout checks |

## Structure

```
src/lib/position.ts   board model, FEN, mirror (colour swap), points, material limits
src/lib/engine.ts     Stockfish worker wrapper (UCI), strength levels, simulation speeds
src/lib/sim.ts        engine-vs-engine games, end detection, score
src/lib/battles.ts    presets from our videos + daily rotation
src/lib/puzzles.ts    Learn puzzles (engine-checked)
src/lib/shareCard.ts  1080x1350 PNG share card (canvas)
src/lib/pro.ts        Pro flag + ADS_ENABLED switch (both off in the MVP)
src/lib/links.ts      links to our shorts (URLs to be filled in)
src/components/       Board, Home, Builder, Simulate, Play, Learn, ShareModal, AdSlot, About
public/sw.js          offline cache (production only)
```

## Monetisation hooks (not active)

- `src/lib/pro.ts`: `isPro()` / `setPro()` for a future one-time "remove ads" purchase; `ADS_ENABLED = false`.
- `src/components/AdSlot.tsx`: a reserved 320 × 50 slot above the tab bar. It renders nothing unless ads are switched on and the user is not Pro.

## Licence

GPL-3.0-or-later (see `LICENSE`), because the app ships Stockfish. Third-party credits are in `ATTRIBUTIONS.md` and on the in-app Info page.
