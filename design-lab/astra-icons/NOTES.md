# Legio Chess toolbar icons

[Open the icon sheet](icons_sheet.png) at 100% to compare the 20, 24 and 48 px samples. The editor and play mockups use 24 px gold icons. The last row shows the same lamp in all nine app themes.

The brief names 31 actions, so both folders include all 31. Each name below is the file stem in [svg/](svg/) and [gold/](gold/). For example, compare the [theme lamp](svg/hint.svg) with the [gold lamp](gold/hint.svg).

## Using the SVGs

- **Theme buttons.** Inline the SVG and set the button’s CSS `color` to `var(--accent-text)`. The sheet pairs this token with `--bg` from `src/styles/theme.css`. An external SVG loaded with `<img>` has its own document and cannot inherit the button colour.
- **Enamel buttons.** Use the gold files on oxblood or dark bronze. The warm lower edge, gold reflection bands and fine upper highlight are part of the artwork. The button frame belongs to the toolbar. Use `<img alt="">` for these fixed colours, or give repeated inline copies unique gradient IDs and update their `url(#…)` references.
- **Sizing.** Each drawing uses a 24 × 24 viewBox, a 1.75-unit main stroke and round caps and joins. Set width and height together. Filled details such as the eight back-rank pieces, flame and laurel leaves help at 20 px. Give the button a hit area of at least 44 × 44 CSS px.
- **Accessible names.** Put the suggested `aria-label` on the button and hide inline artwork with `aria-hidden="true"`. Show tooltips on focus as well as hover. Use the current side in the mirror label and the current action for play or pause. If ×4 toggles, keep its name stable and update `aria-pressed`.

## I · Editor

| Name | Meaning | Suggested aria-label | Tooltip |
| --- | --- | --- | --- |
| `undo` | Reverse the last change or move | Undo last change | Undo |
| `redo` | Reapply the change just undone | Redo last change | Redo |
| `clear-board` | Sweep the board, keeping both kings | Clear board except for kings | Clear board · keep kings |
| `normal-start` | Restore the standard starting position | Set up the standard chess position | Normal start |
| `mirror` | Copy the selected army to the opposite side | Copy White’s army to Black | Mirror White’s army |
| `swap-colours` | Exchange the armies’ colours and sides | Swap army colours | Swap colours |
| `remove-piece` | Take the selected piece off the board | Remove selected piece | Remove piece |
| `swap-piece` | Choose a replacement on the same square | Replace selected piece | Swap piece |
| `promote` | Turn one pawn into another piece (added 27 Dec 2026 for the editor's pawn row) | Promote a pawn | Promote a pawn: turn one pawn into another piece. Extra rooks, bishops, knights or queens need a pawn to promote. |

## II · Play

| Name | Meaning | Suggested aria-label | Tooltip |
| --- | --- | --- | --- |
| `hint` | Light the Roman oil lamp to reveal a move | Show a hint | Get a hint |
| `flip-board` | Rotate the view while keeping the position | Flip board orientation | Flip board |
| `offer-draw` | Propose sharing the point | Offer a draw | Offer draw |
| `resign` | Concede the game | Resign game | Resign |
| `more` | Open the remaining actions | More actions | More |
| `options` | Open game settings | Open game options | Options |
| `review-graph` | Inspect who was ahead over the course of a game | View game evaluation graph | Review graph |
| `save-progress` | Save progress for use across devices | Save my progress | Save progress |

## III · Playback

| Name | Meaning | Suggested aria-label | Tooltip |
| --- | --- | --- | --- |
| `play` | Start or resume playback | Play game replay | Play |
| `pause` | Hold playback at this move | Pause playback | Pause |
| `fast-forward-x4` | Run playback at four times normal speed | Four times playback speed | Fast-forward ×4 |
| `skip-to-end` | Skip the remaining moves of this game | Skip to the end of this game | Skip game |
| `show-result` | Skip playback to see the overall outcome | Show the final result | Show result |
| `speed-slow` | Reduce playback speed | Slow down playback | Slower |
| `speed-fast` | Increase playback speed | Speed up playback | Faster |
| `watch-short` | Open the short video for this battle | Watch the battle short | Watch short |

## IV · Share and navigate

| Name | Meaning | Suggested aria-label | Tooltip |
| --- | --- | --- | --- |
| `share` | Open sharing choices | Share this battle | Share |
| `copy-link` | Copy the shareable URL to the clipboard | Copy battle link | Copy link |
| `save-image` | Download the result card as an image | Save result image | Save image |
| `edit` | Return to the army editor | Edit armies | Edit armies |
| `back` | Return to the previous screen | Go back | Back |
| `close` | Dismiss the current panel | Close panel | Close |
| `done` | Finish editing and accept changes | Finish editing | Done |
