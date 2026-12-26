# Legio Chess — theme tokens (C5)

Source of truth: `c5.mjs` (objects `DARK`, `LIGHT`, `STEEL2`; metal gradients in `STEEL2.metal` and `DARK_METAL.metal`). Steel is v2 (metallic); the flat v1 values are the `STEEL` object and the renders in `C5S_v1/`. This file is generated from those objects, so the values match the mockups in `C5/`, `C5L/` and `C5S/`.

## Colour tokens

| Token | Use | Dark (C5) | Light (C5L) | Steel (C5S) |
|---|---|---|---|---|
| `--bg` | Page ground (flat) | `#120708` | `#E6D7BA` | `#1A1E23` |
| `--bg-gradient` | Page ground as rendered (one smooth gradient, optional) | `radial-gradient(120% 55% at 30% 0%,#2E0C12 0%,#120708 70%)` | `linear-gradient(#EBDDC2,#E2D2B3)` | `linear-gradient(#1F242B,#15181C)` |
| `--surface` | Raised surface: tab bar | `#0C0405` | `#DCCBAA` | `#111418` |
| `--surface-muted` | Locked level, empty progress bar | `#2A1114` | `#D2C09E` | `#262C34` |
| `--text` | Main text | `#EBE0CA` | `#1A0A0B` | `#E8ECF0` |
| `--text-soft` | Tagline, verdict line | `#D9CCB4` | `#3A2A1E` | `#CBD2D9` |
| `--muted` | Secondary text | `#B5A28C` | `#56422F` | `#A3ADB8` |
| `--muted-on-surface` | Text on locked levels | `#B5A28C` | `#4A3828` | `#A3ADB8` |
| `--ink` | Dark text on light fills (flags, chips, selected square marks) | `#1A0A0B` | `#1A0A0B` | `#111418` |
| `--accent` | Hairlines, outlines, ruler ticks, secondary button border | `#B98B4F` | `#8F1C2E` | `#9AA4AE` |
| `--accent-text` | Accent text, active tab, chart curve | `#E6C387` | `#7A1524` | `#D5DBE1` |
| `--active-bg` | Active state fill: switch, current level | `#E6C387` | `#8F1C2E` | `#D5DBE1` |
| `--active-fg` | Text on the active fill | `#1A0A0B` | `#FBF3E2` | `#111418` |
| `--primary` | Primary button fill | `#8F1C2E` | `#5F3F1C` | `#8F1C2E` |
| `--primary-fg` | Primary button text | `#FCEFD6` | `#FBF3E2` | `#F7F1EA` |
| `--primary-inline` | Primary button inner line | `#E6C387` | `#D9B77E` | `#D5DBE1` |
| `--level-passed-bg` | Passed level standard, done lesson bar | `#8F1C2E` | `#5F3F1C` | `#5C6670` |
| `--level-passed-fg` | Text on passed level | `#F4EBD8` | `#FBF3E2` | `#FFFFFF` |
| `--frame` | Board frame fill | `#B98B4F` | `#8F1C2E` | `#9AA4AE` |
| `--frame-fg` | Board coordinates | `#1A0A0B` | `#FBF3E2` | `#111418` |
| `--frame-inline` | Board frame inner line | `#E6C387` | `#C4788A` | `#D5DBE1` |
| `--board-light` | Light squares | `#E2D6BE` | `#F5EDDB` | `#C9D0D7` |
| `--board-dark` | Dark squares | `#8C3F45` | `#B28C5C` | `#5E6975` |
| `--board-selected` | Selected square fill (plus ink corner marks) | `#F3DFA9` | `#F2C7BD` | `#FFFFFF` |
| `--army-white-queen` | White army stripe: queen | `#F4EBD8` | `#FCF8EE` | `#FFFFFF` |
| `--army-white-rook` | White army stripe: rook | `#E0D3B8` | `#F3EAD6` | `#EDF1F4` |
| `--army-white-bishop` | White army stripe: bishop | `#CDBD9E` | `#E8DBC0` | `#D9DFE5` |
| `--army-white-knight` | White army stripe: knight | `#B9A785` | `#D9C8A7` | `#C3CCD4` |
| `--army-white-pawn` | White army stripe: pawn | `#9C8A6B` | `#C4B08B` | `#A9B3BD` |
| `--army-white-fg` | Glyph and count on White stripes | `#1A0A0B` | `#1A0A0B` | `#111418` |
| `--army-black-queen` | Black army stripe: queen | `#A32238` | `#7A5527` | `#4A5A70` |
| `--army-black-rook` | Black army stripe: rook | `#8A1C2E` | `#674621` | `#3F4D61` |
| `--army-black-bishop` | Black army stripe: bishop | `#731726` | `#54381B` | `#354152` |
| `--army-black-knight` | Black army stripe: knight | `#5C121E` | `#412B15` | `#2B3644` |
| `--army-black-pawn` | Black army stripe: pawn | `#430D16` | `#2E1E0F` | `#222B37` |
| `--army-black-fg` | Glyph and count on Black stripes | `#F4EBD8` | `#FBF3E2` | `#FFFFFF` |
| `--flag-unspent` | Hatch lines for unspent points | `#5B4226` | `#B39A75` | `#4A525B` |
| `--chart-up` | Chart area above 0 (White side better) | `#E0D3B8` | `#FCF8EE` | `#DCE2E8` |
| `--chart-down` | Chart area below 0 (Black side better) | `#8F1C2E` | `#54381B` | `#354152` |
| `--chart-down-pattern` | Hatch lines over the area below 0 | `#E6C387` | `#E8DBC0` | `#D5DBE1` |
| `--chart-line` | Chart curve | `#E6C387` | `#7A1524` | `#D5DBE1` |
| `--chart-axis` | Zero line, tick labels | `#B5A28C` | `#56422F` | `#A3ADB8` |
| `--logo-bg` | Logo banner | `#8F1C2E` | `#8F1C2E` | `#8F1C2E` |
| `--logo-fg` | Knight and "L" on the banner | `#E6C387` | `#FBF3E2` | `#E8ECF0` |
| `--focus` | Focus ring (proposed, not drawn in the mockups) | `#E6C387` | `#7A1524` | `#FFFFFF` |

Notes
- Two hues per theme plus neutrals. Dark: oxblood + bronze. Light: oxblood + deep bronze. Steel: steel + oxblood.
- `--accent` is for lines and borders; use `--accent-text` when the accent colour carries text.
- `--focus` is a proposal: a 2 px ring with a 2 px gap in `--bg`. The mockups show no focus state.
- The piece glyphs in the mockups use fixed colours (white `#FCF6E8` with a `#2A1208` edge, black `#170A0A` with a light edge); the app's SVG pieces replace them.
- Text contrast was checked by script at 4.5:1 or better for text on solid fills. Text over `--bg-gradient` was not measured by the script.

## CSS variables

```css
:root, [data-theme="dark"] {
  --bg: #120708;
  --bg-gradient: radial-gradient(120% 55% at 30% 0%,#2E0C12 0%,#120708 70%);
  --surface: #0C0405;
  --surface-muted: #2A1114;
  --text: #EBE0CA;
  --text-soft: #D9CCB4;
  --muted: #B5A28C;
  --muted-on-surface: #B5A28C;
  --ink: #1A0A0B;
  --accent: #B98B4F;
  --accent-text: #E6C387;
  --active-bg: #E6C387;
  --active-fg: #1A0A0B;
  --primary: #8F1C2E;
  --primary-fg: #FCEFD6;
  --primary-inline: #E6C387;
  --level-passed-bg: #8F1C2E;
  --level-passed-fg: #F4EBD8;
  --frame: #B98B4F;
  --frame-fg: #1A0A0B;
  --frame-inline: #E6C387;
  --board-light: #E2D6BE;
  --board-dark: #8C3F45;
  --board-selected: #F3DFA9;
  --army-white-queen: #F4EBD8;
  --army-white-rook: #E0D3B8;
  --army-white-bishop: #CDBD9E;
  --army-white-knight: #B9A785;
  --army-white-pawn: #9C8A6B;
  --army-white-fg: #1A0A0B;
  --army-black-queen: #A32238;
  --army-black-rook: #8A1C2E;
  --army-black-bishop: #731726;
  --army-black-knight: #5C121E;
  --army-black-pawn: #430D16;
  --army-black-fg: #F4EBD8;
  --flag-unspent: #5B4226;
  --chart-up: #E0D3B8;
  --chart-down: #8F1C2E;
  --chart-down-pattern: #E6C387;
  --chart-line: #E6C387;
  --chart-axis: #B5A28C;
  --logo-bg: #8F1C2E;
  --logo-fg: #E6C387;
  --focus: #E6C387;
}
[data-theme="light"] {
  --bg: #E6D7BA;
  --bg-gradient: linear-gradient(#EBDDC2,#E2D2B3);
  --surface: #DCCBAA;
  --surface-muted: #D2C09E;
  --text: #1A0A0B;
  --text-soft: #3A2A1E;
  --muted: #56422F;
  --muted-on-surface: #4A3828;
  --ink: #1A0A0B;
  --accent: #8F1C2E;
  --accent-text: #7A1524;
  --active-bg: #8F1C2E;
  --active-fg: #FBF3E2;
  --primary: #5F3F1C;
  --primary-fg: #FBF3E2;
  --primary-inline: #D9B77E;
  --level-passed-bg: #5F3F1C;
  --level-passed-fg: #FBF3E2;
  --frame: #8F1C2E;
  --frame-fg: #FBF3E2;
  --frame-inline: #C4788A;
  --board-light: #F5EDDB;
  --board-dark: #B28C5C;
  --board-selected: #F2C7BD;
  --army-white-queen: #FCF8EE;
  --army-white-rook: #F3EAD6;
  --army-white-bishop: #E8DBC0;
  --army-white-knight: #D9C8A7;
  --army-white-pawn: #C4B08B;
  --army-white-fg: #1A0A0B;
  --army-black-queen: #7A5527;
  --army-black-rook: #674621;
  --army-black-bishop: #54381B;
  --army-black-knight: #412B15;
  --army-black-pawn: #2E1E0F;
  --army-black-fg: #FBF3E2;
  --flag-unspent: #B39A75;
  --chart-up: #FCF8EE;
  --chart-down: #54381B;
  --chart-down-pattern: #E8DBC0;
  --chart-line: #7A1524;
  --chart-axis: #56422F;
  --logo-bg: #8F1C2E;
  --logo-fg: #FBF3E2;
  --focus: #7A1524;
}
[data-theme="steel"] {
  --bg: #1A1E23;
  --bg-gradient: linear-gradient(#1F242B,#15181C);
  --surface: #111418;
  --surface-muted: #262C34;
  --text: #E8ECF0;
  --text-soft: #CBD2D9;
  --muted: #A3ADB8;
  --muted-on-surface: #A3ADB8;
  --ink: #111418;
  --accent: #9AA4AE;
  --accent-text: #D5DBE1;
  --active-bg: #D5DBE1;
  --active-fg: #111418;
  --primary: #8F1C2E;
  --primary-fg: #F7F1EA;
  --primary-inline: #D5DBE1;
  --level-passed-bg: #5C6670;
  --level-passed-fg: #FFFFFF;
  --frame: #9AA4AE;
  --frame-fg: #111418;
  --frame-inline: #D5DBE1;
  --board-light: #C9D0D7;
  --board-dark: #5E6975;
  --board-selected: #FFFFFF;
  --army-white-queen: #FFFFFF;
  --army-white-rook: #EDF1F4;
  --army-white-bishop: #D9DFE5;
  --army-white-knight: #C3CCD4;
  --army-white-pawn: #A9B3BD;
  --army-white-fg: #111418;
  --army-black-queen: #4A5A70;
  --army-black-rook: #3F4D61;
  --army-black-bishop: #354152;
  --army-black-knight: #2B3644;
  --army-black-pawn: #222B37;
  --army-black-fg: #FFFFFF;
  --flag-unspent: #4A525B;
  --chart-up: #DCE2E8;
  --chart-down: #354152;
  --chart-down-pattern: #D5DBE1;
  --chart-line: #D5DBE1;
  --chart-axis: #A3ADB8;
  --logo-bg: #8F1C2E;
  --logo-fg: #E8ECF0;
  --focus: #FFFFFF;
  --metal-ground: radial-gradient(85% 42% at 50% 46%,#303945 0%,rgba(48,57,69,0) 72%),linear-gradient(#1F242B,#15181C);
  --metal-frame: linear-gradient(135deg,#F4F6F8 0%,#C3CBD3 30%,#9FA9B3 55%,#D8DEE4 80%,#A7B1BB 100%);
  --metal-brushed: repeating-linear-gradient(90deg,rgba(255,255,255,.10) 0 1px,rgba(0,0,0,.05) 1px 2px,rgba(255,255,255,0) 2px 4px);
  --metal-hairline: linear-gradient(90deg,#4F5861 0%,#F2F5F8 28%,#9AA4AE 55%,#DDE3E9 78%,#4F5861 100%);
  --metal-rod: linear-gradient(180deg,#F7F9FB 0%,#AEB8C2 40%,#5C6670 100%);
  --metal-rim: linear-gradient(180deg,#F2F5F8 0%,#9AA4AE 45%,#59626C 100%);
  --metal-plate: linear-gradient(180deg,#323A43 0%,#22282F 100%);
  --metal-active: linear-gradient(180deg,#FFFFFF 0%,#DDE3E9 42%,#B4BDC7 100%);
  --metal-passed: linear-gradient(180deg,#687380 0%,#56606B 50%,#454D56 100%);
  --metal-locked: linear-gradient(180deg,#2E353E 0%,#20262D 100%);
  --metal-enamel: linear-gradient(180deg,#BE364B 0%,#A2243A 47%,#86192A 53%,#961F31 100%);
  --metal-enamel-fg: #FFF8F0;
  --metal-tabbar: linear-gradient(180deg,#2A3138 0%,#14181C 100%);
  --metal-sheen-light: linear-gradient(180deg,rgba(255,255,255,.55) 0%,rgba(255,255,255,0) 40%,rgba(0,0,0,.16) 100%);
  --metal-sheen-dark: linear-gradient(180deg,rgba(255,255,255,.12) 0%,rgba(255,255,255,0) 45%,rgba(0,0,0,.25) 100%);
  --metal-rim-hi: #E8ECF0;
  --metal-rim-mid: #9AA4AE;
  --metal-rim-lo: #3A424B;
}
/* Dark with metallic bronze (C5_metal): the Dark tokens plus these */
[data-theme="dark"][data-metal] {
  --metal-ground: radial-gradient(85% 42% at 50% 46%,#3A1118 0%,rgba(58,17,24,0) 72%),radial-gradient(120% 55% at 30% 0%,#2E0C12 0%,#120708 70%);
  --metal-frame: linear-gradient(135deg,#F6E2B5 0%,#D9B273 30%,#B98B4F 55%,#E9CB92 80%,#C39A5C 100%);
  --metal-brushed: repeating-linear-gradient(90deg,rgba(255,255,255,.10) 0 1px,rgba(0,0,0,.05) 1px 2px,rgba(255,255,255,0) 2px 4px);
  --metal-hairline: linear-gradient(90deg,#6E4B22 0%,#F6E2B5 28%,#B98B4F 55%,#E9CB92 78%,#6E4B22 100%);
  --metal-rod: linear-gradient(180deg,#F6E2B5 0%,#B98B4F 45%,#6E4B22 100%);
  --metal-rim: linear-gradient(180deg,#F6E2B5 0%,#B98B4F 45%,#6E4B22 100%);
  --metal-plate: linear-gradient(180deg,#2C1317 0%,#190A0C 100%);
  --metal-active: linear-gradient(180deg,#FFF1CC 0%,#E6C387 45%,#C9A363 100%);
  --metal-passed: linear-gradient(180deg,#A82A3E 0%,#8F1C2E 50%,#741524 100%);
  --metal-locked: linear-gradient(180deg,#32161A 0%,#220D10 100%);
  --metal-enamel: linear-gradient(180deg,#BE364B 0%,#A2243A 47%,#86192A 53%,#961F31 100%);
  --metal-enamel-fg: #FFF8F0;
  --metal-tabbar: linear-gradient(180deg,#220D10 0%,#0C0405 100%);
  --metal-sheen-light: linear-gradient(180deg,rgba(255,255,255,.55) 0%,rgba(255,255,255,0) 40%,rgba(0,0,0,.16) 100%);
  --metal-sheen-dark: linear-gradient(180deg,rgba(255,255,255,.12) 0%,rgba(255,255,255,0) 45%,rgba(0,0,0,.25) 100%);
  --metal-rim-hi: #F6E2B5;
  --metal-rim-mid: #B98B4F;
  --metal-rim-lo: #4A3014;
}
```

## Metal gradients (Steel v2 and Dark-metal)

CSS only: multi-stop linear gradients, one repeating-linear-gradient for the brushed texture, no images and no blur filters. Text never sits on a moving highlight: labels are on the dark plate, the enamel or the light frame, each checked by hand at 4.5:1 or better against the gradient's worst stop.

| Token | Use | Steel (C5S v2) | Dark-metal (C5_metal) |
|---|---|---|---|
| `--metal-ground` | Page ground with a soft sheen behind the main card or board | `radial-gradient(85% 42% at 50% 46%,#303945 0%,rgba(48,57,69,0) 72%),linear-gradient(#1F242B,#15181C)` | `radial-gradient(85% 42% at 50% 46%,#3A1118 0%,rgba(58,17,24,0) 72%),radial-gradient(120% 55% at 30% 0%,#2E0C12 0%,#120708 70%)` |
| `--metal-frame` | Board frame (polished, 135°); coordinates sit on it in --frame-fg | `linear-gradient(135deg,#F4F6F8 0%,#C3CBD3 30%,#9FA9B3 55%,#D8DEE4 80%,#A7B1BB 100%)` | `linear-gradient(135deg,#F6E2B5 0%,#D9B273 30%,#B98B4F 55%,#E9CB92 80%,#C39A5C 100%)` |
| `--metal-brushed` | Brushed texture, layered over --metal-frame, --metal-rod and the tab rail | `repeating-linear-gradient(90deg,rgba(255,255,255,.10) 0 1px,rgba(0,0,0,.05) 1px 2px,rgba(255,255,255,0) 2px 4px)` | `repeating-linear-gradient(90deg,rgba(255,255,255,.10) 0 1px,rgba(0,0,0,.05) 1px 2px,rgba(255,255,255,0) 2px 4px)` |
| `--metal-hairline` | Section hairline (2 px) and tab-bar top rail (3 px) | `linear-gradient(90deg,#4F5861 0%,#F2F5F8 28%,#9AA4AE 55%,#DDE3E9 78%,#4F5861 100%)` | `linear-gradient(90deg,#6E4B22 0%,#F6E2B5 28%,#B98B4F 55%,#E9CB92 78%,#6E4B22 100%)` |
| `--metal-rod` | Banner rod (6 px) and the logo banner cap (7 px) | `linear-gradient(180deg,#F7F9FB 0%,#AEB8C2 40%,#5C6670 100%)` | `linear-gradient(180deg,#F6E2B5 0%,#B98B4F 45%,#6E4B22 100%)` |
| `--metal-rim` | Button and switch rim, used as the border-box layer | `linear-gradient(180deg,#F2F5F8 0%,#9AA4AE 45%,#59626C 100%)` | `linear-gradient(180deg,#F6E2B5 0%,#B98B4F 45%,#6E4B22 100%)` |
| `--metal-plate` | Secondary button and switch body, "vs" disc | `linear-gradient(180deg,#323A43 0%,#22282F 100%)` | `linear-gradient(180deg,#2C1317 0%,#190A0C 100%)` |
| `--metal-active` | Active fill: selected switch side, current level, active tab marker | `linear-gradient(180deg,#FFFFFF 0%,#DDE3E9 42%,#B4BDC7 100%)` | `linear-gradient(180deg,#FFF1CC 0%,#E6C387 45%,#C9A363 100%)` |
| `--metal-passed` | Passed level standard, done lesson bar | `linear-gradient(180deg,#687380 0%,#56606B 50%,#454D56 100%)` | `linear-gradient(180deg,#A82A3E 0%,#8F1C2E 50%,#741524 100%)` |
| `--metal-locked` | Locked level standard | `linear-gradient(180deg,#2E353E 0%,#20262D 100%)` | `linear-gradient(180deg,#32161A 0%,#220D10 100%)` |
| `--metal-enamel` | Primary button: polished oxblood enamel with a gloss band | `linear-gradient(180deg,#BE364B 0%,#A2243A 47%,#86192A 53%,#961F31 100%)` | `linear-gradient(180deg,#BE364B 0%,#A2243A 47%,#86192A 53%,#961F31 100%)` |
| `--metal-enamel-fg` | Primary button text | `#FFF8F0` | `#FFF8F0` |
| `--metal-tabbar` | Tab bar body | `linear-gradient(180deg,#2A3138 0%,#14181C 100%)` | `linear-gradient(180deg,#220D10 0%,#0C0405 100%)` |
| `--metal-sheen-light` | Highlight layer over White army stripes and tray chips | `linear-gradient(180deg,rgba(255,255,255,.55) 0%,rgba(255,255,255,0) 40%,rgba(0,0,0,.16) 100%)` | `linear-gradient(180deg,rgba(255,255,255,.55) 0%,rgba(255,255,255,0) 40%,rgba(0,0,0,.16) 100%)` |
| `--metal-sheen-dark` | Highlight layer over Black army stripes | `linear-gradient(180deg,rgba(255,255,255,.12) 0%,rgba(255,255,255,0) 45%,rgba(0,0,0,.25) 100%)` | `linear-gradient(180deg,rgba(255,255,255,.12) 0%,rgba(255,255,255,0) 45%,rgba(0,0,0,.25) 100%)` |
| `--metal-rim-hi` | Bright edge: stripe dividers | `#E8ECF0` | `#F6E2B5` |
| `--metal-rim-mid` | Mid edge: flag outline, chip outline | `#9AA4AE` | `#B98B4F` |
| `--metal-rim-lo` | Dark edge: board frame outer line, bevel bottom | `#3A424B` | `#4A3014` |

How they are applied (see the `MCSS` block in `c5.mjs`)
- Rimmed button: `border: 1.5px solid transparent; background: var(--metal-plate) padding-box, var(--metal-rim) border-box;` plus the bevel `box-shadow: inset 0 1px 0 rgba(255,255,255,.16), inset 0 -1px 0 rgba(0,0,0,.4)`.
- Primary button: the same with `var(--metal-enamel)`, a 2 px rim and `box-shadow: inset 0 1px 0 rgba(255,255,255,.45), inset 0 -2px 2px rgba(0,0,0,.28), 0 2px 6px rgba(0,0,0,.45)`.
- Board frame: `background: var(--metal-brushed), var(--metal-frame)` with `box-shadow: inset 0 1px 0 rgba(255,255,255,.9), inset 0 -1px 0 var(--metal-rim-lo), 0 0 0 1px var(--metal-rim-lo), 0 8px 22px rgba(0,0,0,.5)`. Squares stay flat.
- Army stripes: flat tone as `background-color`, sheen as `background-image`; dividers `inset 1px 0 0 var(--metal-rim-hi), inset 2px 0 0 rgba(0,0,0,.28)`.
- Level standards: a 1 px top highlight layer over `--metal-passed` / `--metal-active` / `--metal-locked`.

## Font roles

| Role | Font | Weight | Size | Where |
|---|---|---|---|---|
| Display title | Cinzel | 900 | 34 px (masthead), 22 px (screen title), 21 px (winner line) | "Legio Chess", "Edit armies", "Three Minors win" |
| Display heading | Cinzel | 700 | 20–21 px | Battle title, "Play", "Learn" |
| Score | Cinzel | 900 | 70 px | "1 – 0" |
| Level numeral | Cinzel | 700 / 900 (current) | 15 px | Roman numerals I–X on the standards |
| Logo letter | Cinzel | 900 | 30 px (Home), 16 px (compact) | "L" on the banner |
| Display italic | Cormorant Garamond italic | 600 | 22–25 px | Tagline, verdict line, "vs" (19 px) |
| UI text | Inter | 500 | 14 px, line 18 px | Body, labels, captions |
| UI strong | Inter | 600–700 | 14–16 px | Names, totals, score line (16 px), tab labels |
| Button | Inter | 700 | 16 px (primary), 15 px (secondary, switches) | All buttons and switches |
| Board coordinates | Inter | 700 | 14 px | 1–8, a–h |

Rules: Cinzel and Cormorant italic are display only. All UI text is upright Inter at 14–16 px. Numbers are Arabic; Roman numerals appear only on the level standards. Google Fonts request used in the mockups: `Cinzel:wght@700;900`, `Cormorant+Garamond:ital,wght@1,600`, `Inter:wght@400;500;600;700`.
