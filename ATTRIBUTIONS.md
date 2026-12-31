# Attributions

| Component | Author | Licence | Source |
|---|---|---|---|
| Stockfish 19 (chess engine) | The Stockfish developers | GPL-3.0 | https://github.com/official-stockfish/Stockfish |
| stockfish.js (WebAssembly build, npm `stockfish` 19.0.2) | Nathan Rugg and contributors | GPL-3.0 (engine), see `public/engine/Copying.txt` | https://github.com/nmrugg/stockfish.js |
| chess.js | Jeff Hlywa | BSD-2-Clause | https://github.com/jhlywa/chess.js |
| Chess pieces "cburnett" (`public/pieces/*.svg`) | Colin M.L. Burnett | CC BY-SA 3.0 | Wikimedia Commons; files as distributed by Lichess (lichess-org/lila, `public/piece/cburnett`) |
| React, React DOM | Meta and contributors | MIT | https://react.dev |
| Vite | Evan You and contributors | MIT | https://vitejs.dev |
| playwright-core (dev only, screenshots) | Microsoft | Apache-2.0 | https://github.com/microsoft/playwright |

The board component is our own (no third-party board library). The Stockfish engine runs as a separate program in a Web Worker and talks to the app over UCI.

Lesson sources: FIDE Laws of Chess (2023), art. 3.8.2; L. Kaufman, "The Evaluation of Material Imbalances", Chess Life, March 1999; Stockfish FAQ / UCI docs. Battle positions come from the Decide in 3 shorts (Stockfish 19 games).

## Fonts

- Cinzel by Natanael Gama, SIL Open Font License 1.1.
- Cormorant Garamond by Christian Thalmann, SIL Open Font License 1.1.
- Inter by Rasmus Andersson, SIL Open Font License 1.1.
- Roboto Medium (Roboto 3 by Christian Robertson and Google), SIL Open Font License 1.1: only the letters of "Continue with Google" (`public/fonts/roboto-500-google.woff2`, a Google Fonts subset), for Google's sign-in button.

Bundled through Fontsource (`@fontsource/cinzel`, `@fontsource/cormorant-garamond`, `@fontsource-variable/inter`).

## Pieces

- Default "Legion" set (K3 laurel king): made for this app by the design team (`design-lab/fable/pieces/P2_final2`).
- Optional "Classic" set: cburnett by Colin M.L. Burnett, CC BY-SA 3.0.

## Design

- C5 "Aquila Colours" themes (Dark, Light, Steel) and logo, made for this app (`design-lab/`).
