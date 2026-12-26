# Chess Legion C5 · Mobile UX review

Static review of all three PNGs and HTML files at 390 × 844. Sizes are CSS pixels. Contrast ratios use CSS colours. Interactions are inferred.

## Critical

1. **First edit.** Both armies are full. The queen is highlighted twice with no clue how to free points. Rename “Muster the Legions” to “Edit armies”. Show one inline hint, “Tap a piece to remove or swap it.” Offer **Remove (+9 pts)**, affordable swaps and **Undo**. Highlight valid squares after a tray pick.

## Major

2. **First five seconds.** “Who wins?” and **Build armies** stand out, but setup looks mandatory. Put “Stockfish plays both sides” above **Run 2 games**. Make **Edit armies** secondary.
3. **Flags and ruler.** One icon represents two rooks. Stripe width means points, and “= Level” sounds like difficulty. Label the ruler “Points used”. Show “Equal points” or “White has 3 more” and update “0 pts left” live instead of “0 unspent”.
4. **Winner clear, score ambiguous.** “Three Minors win” works, but “1 ½ 0” looks like 1½–0. Promote **Three Minors 1–0 · 1 draw** above the flags. Keep armies in Home’s left/right order with wins beside names.
5. **Several targets miss 44 × 44.** Side and game switches are 36 high, level flags mostly 30 × 42, squares 33.25 wide. Enlarge switches, split levels into two rows and move the 50-wide tray below a 352-wide board. Offer list editing on narrower phones. The 52-high buttons and 62-high tab bar work well.
6. **Night reading and accessibility.** Dim text has good contrast (7.1:1 on the base), but 12 px Cinzel caps and 15 px Cormorant italics slow scanning. Reserve both for display. Use upright 14–16 px UI text. Replace fixed, clipped layouts with scrollable reflow. Build real links and buttons with visible focus, named squares, selected states and spoken budget updates.
7. **Graph and colour.** “Queen ahead” and “Minors ahead” survive colour loss. Bone and oxblood fills separate well (6:1), but oxblood fades into the background (2.2:1). Keep the bright curve, add a patterned fill and explain “0 = even · 1 = one pawn of advantage”. Replace “47 #” with “Mate on move 47”. Provide a screen-reader summary of the lead change.

## Minor

8. **Navigation.** The diamond keeps Battle identifiable through results. Distinguish “Battle · Watch Stockfish” from “Play · Challenge Stockfish”. Add chevrons to Play and Learn rows and **Edit armies** near Rematch.
9. **Chess vocabulary.** Keep Home’s explanation of “Three Minors”. Repeat “2 bishops + 1 knight” on shared results. Pair “V of X” with “Difficulty 5/10”.

## Usability · 6/10

Easy to spot the featured battle and winner. Changing the lineup and reading the score take too much interpretation.

**Top five before building**

1. Make removal, swaps and undo explicit.
2. Let viewers run the featured battle immediately.
3. Show one unambiguous score.
4. Make every target at least 44 × 44 and support text enlargement.
5. Explain the flags with live point totals and a plain-language comparison.
