# Legio Chess

A mobile-first chess web app / PWA from the Decide in 3 "Who Wins?" chess shorts. Raise two armies, let the engine judge.

- **Battle:** build two armies with a live points counter and material limits, or load a battle from our videos.
- **Who wins?:** Stockfish plays both sides in a series of games, colours swapped every game, with a score and a move-by-move replay.
- **Play:** normal chess (or any battle) vs Stockfish at 10 levels or an exact depth (8–22), with undo, hint (shows the eval), draw offer and resign; or **play a friend on the same device** (pass & play, optional board flip every turn).
- **Points:** Classic (1-3-3-5-9) or Kaufman 1999 values on the flags, ruler and result.
- **Watching a battle:** engine strength (Fast / Normal / Deep / exact depth) is separate from the watch speed (0.25–2 s per shown move, pause, step, ×4, skip game, show result). An (i) panel explains depth and the evaluation.
- **Learn:** six short lessons (piece moves, castling, notation, piece values, Stockfish depth/eval, tactics with five engine-checked puzzles). Each ends with a link to its short.
- **Featured daily battle:** one tap runs 2 fast engine games; tapping a flag first records your guess.
- **Three themes** (C5 "Aquila Colours"): Dark (default), Light and Steel (preview), picked in Settings and saved on the device.
- **Daily battle** (a simple rotation), **share card** (PNG) and deep links like `/?battle=queen-vs-3-minors`.

Everything runs in the browser: Stockfish 19 (lite NNUE, single-threaded WebAssembly) in a Web Worker. No account, no ads, no cookies; only anonymous visit counts (Cloudflare Web Analytics).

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

- `node scripts/make-icons.mjs`: renders the PWA icons (banner logo) with Chrome; needs `npm run preview` running.
- `npm run verify-puzzles`: checks every Learn puzzle with Stockfish (multipv 3) and chess.js.
- `npm run screenshots`: phone-size screenshots of the main screens in every theme into `screenshots/<theme>/` (`THEMES=dark,light` to limit) (needs `npm run preview` running, and Google Chrome installed). It also works as an end-to-end smoke test: simulation, share card, play and puzzle flows.

## Docs

- `docs/MULTIPLAYER_PLAN.md`: online play between two phones (Durable Objects rooms), effort and cost.
- `docs/STORE_PLAN.md`: App Store / Google Play via Capacitor, licence routes, effort, decisions.
- `docs/ACCOUNTS_NOTE.md`: why there are no accounts, what is stored on the device.

## Deploy (Cloudflare Pages)

Live at https://legiochess.com (Pages project `legio-chess`). Deploy only after Derviş's OK:

```bash
npm run deploy       # build → staging copy of dist → wrangler pages deploy --project-name legio-chess --branch main
```

`scripts/deploy.mjs` reads `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` from `.env.cloudflare` (gitignored, chmod 600, never printed or committed). It refuses to deploy with uncommitted changes in `src/`, `public/` or `index.html`.

## Deep links

| Link | Opens |
|---|---|
| `/?battle=<slug>` | a battle from our videos in the builder (`queen-vs-3-minors`, `queen-vs-2-rooks`, `8-pawns-vs-queen`, `8-queens`, `3-queens-vs-16-pieces`, `5-knights-vs-5-bishops`, `queen-vs-knight-bishop-3-pawns`, `every-pawn-a-queen`) |
| `/?battle=<slug>&view=sim` | straight to the simulation |
| `/?fen=<board part of a FEN>` | a custom battle (the share card uses this for custom builds) |
| `/?view=play` / `/?view=about` | Play / Settings (theme picker and credits) |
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
src/lib/theme.ts      theme picker (dark / light / steel), saved in localStorage
src/lib/progress.ts   lessons opened (Learn progress on Home)
src/styles/theme.css  colour tokens from design-lab/fable/THEME_TOKENS.md + app extras + metal gradient slots
src/components/       Ui (logo, flags, standards, switch), Board, Home, Builder, Simulate, Play, Learn, Settings, ShareModal, AdSlot
public/sw.js          offline cache (production only)
```

## Themes

All colours are CSS variables in `src/styles/theme.css`, one block per `html[data-theme]`. The three token blocks are copied unchanged from `design-lab/fable/THEME_TOKENS.md`; to update a theme, replace its block. The `--metal-*` variables (frame, button, active, passed level, rod, logo) are full CSS `background` values and default to the flat fills, so a metallic version (gradients, highlights) only has to set them per theme. Fonts: Cinzel and Cormorant Garamond italic for display only, Inter for all UI text (bundled with Fontsource, OFL).

## Monetisation hooks (not active)

- `src/lib/pro.ts`: `isPro()` / `setPro()` for a future one-time "remove ads" purchase; `ADS_ENABLED = false`.
- `src/components/AdSlot.tsx`: a reserved 320 × 50 slot above the tab bar. It renders nothing unless ads are switched on and the user is not Pro.

## Licence

GPL-3.0-or-later (see `LICENSE`), because the app ships Stockfish. Source: https://github.com/DervisUludag/legio-chess (public). The name, logo, Legion pieces and theme artwork are brand assets outside the GPL: see `TRADEMARKS.md`. Stockfish's complete source (the stockfish.js 19.0.2 publish commit, from `vendor/stockfish-source/`) is served at `/engine/source/`, next to the engine, as GPL-3 §6 asks. Third-party credits are in `ATTRIBUTIONS.md` and on the in-app Settings page.
