# Legio Chess · Five emblem studies

**C1 Scutum is my pick for the app.** The large knight and the curve beneath its jaw make chess recognizable before you notice the shield. C4 Denarius is the strongest choice if the initials should lead.

[Compare the five designs](logos_sheet.png) at 100% zoom to see the 48 px row at native resolution. The preview rounds the icons with a corner radius of 22% of their width. The exported tiles are opaque, full-bleed squares so a phone can apply its own corner mask. The emblems fit within the preview mask.

## Design and small-size review

All five share oxblood **#8F1C2E**, polished gold **#D9B45A** and pale reflections **#FFF4BF**. The gold uses separate gradients for the broad face, cut edges and rounded mouldings. The diamond on the emblems repeats in the lettering.

| Study | Idea | Additional palette | What holds at 48 px |
| --- | --- | --- | --- |
| [C1 · Scutum](C1/C1_icon.svg) | A chess knight in relief on a bowed shield. A double engraved border follows the riveted rim. | Red lacquer #A52735 and wine #460819 | The ear, muzzle, open throat and stepped base stay distinct. The rivets become points of light. |
| [C2 · Aquila](C2/C2_icon.svg) | The knight crowns a winged standard. Four sweeping feathers on each side converge on a crossbar with a diamond boss. | Honey gold #E9BB5D and bronze #733208 | The upturned wings frame the knight clearly. The feather grooves merge and the lower diamond reads as a single point. |
| [C3 · Laureate](C3/C3_icon.svg) | Paired, folded laurel leaves encircle a dark enamel medal. An open gap at the top holds a single lozenge. | Garnet #570C1C and leaf highlight #FFE282 | The dark centre separates the horse from the leaves. The leaf pairs read as a wreath, with little detail left in the veins. |
| [C4 · Denarius](C4/C4_icon.svg) | A rook forms the top of the L. Its foot cradles the C inside a gold coin with a turned border and four enamel insets. | Minted gold #FCE398 and recessed red #2F0610 | The initials and coin are especially clear. The rook's notches are small and the rim fluting becomes a fine ring. |
| [C5 · Vexillum](C5/C5_icon.svg) | A right-facing knight sits above a two-row chessboard hem on a pointed standard. Folded straps attach it to a gold rail. | Crimson #BC3441 and fold shadow #600B1D | The crossbar, forward-facing profile and pointed hem survive. The checks read as a patterned band and the small fasteners recede. |

## Asset guide

Each folder uses its concept number as a prefix. For example, C1 contains the following files.

| SVG master | PNG exports | Application |
| --- | --- | --- |
| C1_icon.svg | C1_icon_1024.png and C1_icon_48.png | Full-bleed app tile |
| C1_mark.svg | C1_mark_1024.png | Full-colour emblem on transparency |
| C1_mark_mono.svg | C1_mark_mono_1024.png and C1_mark_mono_48.png | Single-ink emblem with transparent cutouts |
| C1_lockup.svg | C1_lockup.png | Horizontal signature for dark backgrounds, 1600 × 480 |
| C1_lockup_mono.svg | C1_lockup_mono.png | Horizontal signature in oxblood for light backgrounds, 1600 × 480 |

LEGIO uses custom Roman capitals. CHESS uses smaller, widely spaced capitals. Both are paths in every lockup and require no font installation. To recolour a one-ink SVG, replace #8F1C2E throughout that file.

The 48 px PNGs are direct reductions of their 1024 px counterparts. The SVGs are self-contained. To regenerate the set and sheet from this project, run `node design-lab/astra-logos/build.mjs` from the repository root with the project's Sharp dependency installed. The comparison sheet uses system fonts for its labels.

The illustrations and lettering were drawn for Legio Chess. They use invented emblems without historical unit insignia or inscriptions. No trademark clearance search was performed.
