# Legio Chess · Scutum II

[View the comparison sheet](scutum2_sheet.png) at 100% for native sizes. Each row starts with C1_final. The 1024 px previews have rounded corners. The small icons appear at actual size and again at 4× for 48 px and 12× for 16 px, with individual pixels visible.

**V2 is my pick for the app.** Its three swept feathers on each side give the base a recognizable shape at 48 px. **V3** ties the mark most directly to the Legio name, especially at 180 px and above.

## What changed

C1_final’s pointed lower edge has become a broad arc that mirrors the top. The long sides bow out slightly at the waist. In relief, a vertical band of reflected light runs down the left of the oxblood field, with deep shadow along the right return. This gives the front view the curvature of a scutum. The flat drawing carries that shape in the outline alone.

All three masters keep the C1_final knight paths, including the almond eye, open throat, mane cuts and stepped foot. The knight scales uniformly to make room for the **umbo**, a domed metal boss on the vertical centreline. It overlaps the foot, leaving the horse’s profile clear. The ornament is original to these studies and uses no historical unit insignia or inscriptions.

| Study | Distinguishing detail | SVG masters |
| --- | --- | --- |
| **V1 · Subtle** | A pair of narrow lightning bolts emerges from a circular boss. The bolts angle down toward the two lower corners, drawing attention to the broad end of the scutum. This version keeps the largest knight. | [Gold relief](V1/icon_3d.svg) · [Flat](V1/icon_flat.svg) |
| **V2 · Wings** | Three blades sweep up each side from the boss. The outer tips frame the foot, and the two lowest feathers leave a narrow red slot under the dome. The gaps keep the wing pattern visible in solid gold. | [Gold relief](V2/icon_3d.svg) · [Flat](V2/icon_flat.svg) |
| **V3 · L monogram** | A custom Roman L sits in the dome on a clipped-corner plate. Four pins echo the shield rivets, and short zigzags flank the plate. The initial and the knight share one base. | [Gold relief](V3/icon_3d.svg) · [Flat](V3/icon_flat.svg) |

These are visual distinctions. No new trademark search or assessment of registrability was performed.

## Files and small sizes

Each variant folder contains two self-contained SVGs and eight opaque square PNGs. Choose `icon_3d_<size>.png` or `icon_flat_<size>.png` at 1024, 180, 48 or 16 px. The flat palette is oxblood `#8F1C2E`, polished gold `#D9B45A` and deep wine `#480918`. Relief adds pale gold `#FFF4BF` highlights and bronze recesses.

Use the supplied **48 px and 16 px** PNGs directly. At 48 px the eye is larger, the rim loses its rivets and the L has heavier strokes. At 16 px a separate drawing aligns the rails to the pixel grid, reduces each wing to one sweep and simplifies the boss. The knight and rim carry recognition at this size. The L is a few pixels across and can be hard to read.

Run `node design-lab/astra-logos/C1_scutum2/build.mjs` from the project root with the existing Sharp dependency. The script reads the C1_final PNGs for comparison, writes only in this folder and checks SVG references, PNG sizes and the native small samples on the sheet.
