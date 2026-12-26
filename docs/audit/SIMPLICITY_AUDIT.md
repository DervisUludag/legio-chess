# Legio Chess · Mobile simplicity audit

**Open on Watch.** Keep the wide board, shield and flags. Home currently offers ten difficulty levels alongside the daily battle. Battle opens an editor. The separate setup shows eight strength and speed choices while Start sits off-screen.

Reviewed `src/` and all nine themes in `release3/{sheet_core,sheet_watch_play,sheet_more}.jpg`, with individual captures checked for detail. Play setup and lessons I–V were assessed from code. This is a design review without user testing.

## Screen decisions

Use one primary action per screen. In play, that's the board. Keep all 64 squares, the turn or task and the essential controls together. Drop tab subtitles and hide video chips with empty links.

### Watch

| Screen | One job | What competes today | Proposed cut |
|---|---|---|---|
| Home | Start today's battle | Oversized brand, channel, slogan, description, repeated points/names, guess instructions, Edit, video chip, levels, progress, eight presets | Keep crest, gear, matchup, tappable prediction flags and **Watch battle**. Move levels to Play, progress to Learn and presets to All battles. |
| Battle setup · army editor | Build a valid position | Intro, side switch, flags, legend, ruler, totals, deficit and hints push editing tools off-screen. Piece counts, resets, presets, Play, Share, scoring and engine help add clutter. | Make editing optional. Put totals in side selectors. Keep board, tray, Undo and **Watch battle** together. Show Remove/Swap on selection and errors beside Watch. Move resets, presets, Play and Share to More, scoring to Settings. |
| Battle setup · run options | Launch the series | Six-game default, description, colour explanation, strength, depth, four delays, count and engine help before Start | Default to “2 games · swap colours”. Fold count, strength, depth and help into the editor's Advanced sheet. Move speed to Watch. |
| Battle watch | Follow the moves | Repeated names, move counter, disabled Step, ×4, Skip, Result, Stop, queue size, speed text, game table and engine notes | Keep sticky board, “1/2 · Knights as White · 0–0”, **Pause**, speed and a Result shortcut. Show Step when paused. Move Skip/Stop to More, records to Result. Drop diagnostics. |
| Result | Understand who won | Headline, two scores, podium, flags, material, flourish, guess, graph tabs, legend, game table, Moves, Share, Rematch, Edit, scoring, video outcome and rerun settings | Give one named verdict including draws. Replace the Ice screen's 0–0 with **Both games drawn**. Keep optional pick. Lead with **Rematch**, then Share. Fold graph, games and replay into Review. Move Edit/settings to More. Drop duplicate Run again. |
| Replay | Inspect a move | Five transport buttons, every move, long status, footer and bottom Close | Put Back at top. Keep board, move number, previous, **Play/Pause** and next. Fold notation into Moves with start/end jumps. |

### Play

| Screen | One job | What competes today | Proposed cut |
|---|---|---|---|
| Play setup | Start a game | Inactive board, instructions, opponent, position, colour, ten Roman levels, depth override and engine help before Start | Show Computer / Friend on this phone, editable “White · Level 5” and **Start**. Use standard chess unless entering from a battle. Keep exact depth in Advanced, showing it when active. |
| Play game | Make the next move | Level twice, hint prose, evaluation key, four buttons, move log, promotion note, restart, battle return and engine link | Keep turn, board, Undo, visual Hint and More. Move history, evaluation, draw, resign and exit to More. Confirm destructive exits. Explain promotion when imminent. Show **New game** at the end. |
| Play a friend | Hand over the phone | Flip instructions, “Black to move (Black)”, five buttons, hint/help, history, promotion note, restart and mode summary | Keep auto-flip, **Black to move**, Undo and More. Put flip preference and end-game actions in More. Remove engine features. Require both players to agree to a draw. |

### Learn

Replace the large back button and long title with a back arrow and short topic. Move video links and sources to optional reading after the exercise.

| Screen | One job | What competes today | Proposed cut |
|---|---|---|---|
| Learn list | Resume the next task | Count, “up next”, bar, six numbered banners, blurbs, dots, status, chevrons and Settings. The Mint capture suggests lesson I while VI says “Continue · puzzle 2 of 5”. | Lead with **Continue** for the last unfinished task. Give each other stop a short name and completion mark. Keep Settings on the gear. |
| I · Piece moves | Learn one piece's reach | Six text selectors, rule, static highlighted diagram and square count | Start with “Where can the knight land?” Let the learner tap a square, then reveal legal targets. Offer other pieces after success. |
| II · Castling | Castle legally | Rules, notation, two boards, two resets, exception, legal citation and FEN note | Show one board and “Move the king from e1 to g1.” Offer the long-side challenge next. Explain a blocked attempt in place. |
| III · Notation | Find a named square | Six-row glossary, score, feedback, repeated axes and endless targets | Start with **Tap e4** above the board. Finish after three hits. Put symbols in a reference drawer. |
| IV · Piece values | Compare two armies | Two scales, fractions, bishop bonus, episode, game outcome, depth, evaluation and historical revisions | Ask “Which side has more points?” Show queen vs three minor pieces, with **Equal** as an option. Reveal Classic arithmetic first. Expand Kaufman on demand. |
| V · Engine | Read an evaluation | Depth table, position counts, test hardware, probability, jargon and episode result | Ask “+2.7 · Who's ahead?” Offer White / Black and one sentence of feedback. Move search details to Advanced. |
| VI · Tactics | Find the winning move | Five puzzle tabs, repeated theme definition, prompt, engine line revealing the answer, verdict, Next and Try again | Show one prompt and board. Offer the theme as a hint. Retry in place. Reveal the explanation and **Next** only on success. Resume by first unsolved ID. |

### Utilities

| Screen | One job | What competes today | Proposed cut |
|---|---|---|---|
| Settings | Find a preference | Full theme grid, metal copy, save note, piece samples, product pitch, licences, credits, sources and engine caveat | Use rows showing current Theme, Pieces and Scoring. Group full notices and sources in **About & licences**. Keep Done visible. |
| Theme picker (currently inline) | Choose a readable board | Nine framed miniatures with mock buttons, two group headings, names, check, finish explanation and default note | Open a separate sheet with one live board, nine named swatches and a check. Apply on tap. Keep a simple Metallic switch where supported. |
| Engine help | Explain the current setting | A scrolling article repeats lesson V, benchmarks, video methodology and evaluation rules before Close | Give one inline answer, e.g. “Speed changes how quickly moves appear.” Link to lesson V for detail. |
| Share card | Send the matchup | Four similar buttons. The image repeats branding, flags, points, score, colour rules and a long URL. | Keep crest, matchup, large board and one result or pre-game question. Send the playable link with the image. Use **Share** or **Copy link** if file sharing is unavailable. Put Save image under More and × at top. |

## Navigation and first launch

**Watch · Play · Learn.** Merge Home and Battle into Watch. Ordinary visits show today's matchup. All battles offers eight presets with Watch and secondary Edit. Keep setup, live board and results inside Watch. Pilot daily practice in Learn. Add **Puzzles** as a fourth tab once there's enough fresh material for repeat visits.

**One tap, counting the video link itself**

Today `?battle=<slug>` opens Edit armies. Adding `view=sim` still opens idle setup (`state.ts`, `App.tsx`).

1. Link the short to `/?battle=5-knights-vs-5-bishops&watch=1`. Consume the proposed flag once for a valid preset. Preserve ordinary edit links.
2. Show that board immediately. Reuse Home's two fast games with colours reversed in game two. Skip intro, prediction and setup.
3. Unknown matchup → today's card with a notice. Engine failure → **Retry** in place. Verify move one appears unaided and Back never restarts play.

## A reason to come back

**Learn · The Standard Bearer.** A knight carries a pennant past six milestones. Centre the current stone, tap earlier ones to replay and add a coloured stitch per completed exercise. Track success separately from visits. Today Home counts opened lessons as done, while Learn counts tactics solves but reopens puzzle one.

**Puzzles · Seven Lamps.** Each local day's first solve lights one lamp on a seven-arch bridge. Allow hints and retries. After seven days, start a new span and keep counting. After a missed day, the next solve starts at one. Save the best streak locally. Pilot with five existing positions and two new verified puzzles.

## Delivery order

Rough person-days for one developer including mobile checks, reusing existing artwork and engine.

| Priority | Work in order | Effort |
|---|---|---|
| **P0 · must** | Add and test the video launch flag (1 day). Trim Home, tab subtitles and dead chips (½). Put Start above options in both setups and collapse the result graph (½–1). Hide puzzle answers until solved (½). | **2½–3 days** |
| **P1** | Merge Watch and simplify editor, playback, result and replay (2–3). Streamline Play and handoff (1–2). Separate settings, help and sharing (1–2). Fix lesson completion and resume (1). | **5–8 days** |
| **P2** | Build six interactive stops and the pennant path (4–6). Pilot Seven Lamps with two additional checked positions (3–5). Estimate a larger puzzle library after the pilot. | **7–11 days** |

**Release check** · At 360 × 800 and 390 × 844, verify Start needs no scroll, the tab bar covers no essential control, and a new viewer can name the winner or draw without opening Review.
