# Legio Chess — theme tokens (C5, Metal v4)

Source of truth: `c5.mjs` (objects `DARK_M4`, `LIGHT_M4`, `STEEL_M4`; each is the flat theme plus a `metal` block, and all three share the `GOLD` object). This file is generated from those objects, so the values match the mockups in `C5_metal4/dark`, `light` and `steel`. Metallic is the default look; the flat tokens below are the base colours and the fallbacks. Earlier rounds stay in `C5/`, `C5L/`, `C5S/` (Steel v2), `C5S_v1/`, `C5_metal/` (v2 bronze) and `C5_metal3/` (v3).

## Colour tokens

| Token | Use | Dark | Light | Steel |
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
| `--accent` | Hairlines, outlines, ruler ticks, secondary button border | `#C9A24A` | `#8F1C2E` | `#9AA4AE` |
| `--accent-text` | Accent text, active tab, chart curve | `#F0D27A` | `#7A1524` | `#D5DBE1` |
| `--active-bg` | Active state fill: switch, current level | `#F0D27A` | `#E7C24E` | `#D5DBE1` |
| `--active-fg` | Text on the active fill | `#1A0A0B` | `#1A0A0B` | `#111418` |
| `--primary` | Primary button fill | `#8F1C2E` | `#8F1C2E` | `#8F1C2E` |
| `--primary-fg` | Primary button text | `#FCEFD6` | `#FFF8F0` | `#F7F1EA` |
| `--primary-inline` | Primary button inner line | `#E7C24E` | `#E7C24E` | `#D5DBE1` |
| `--level-passed-bg` | Passed level standard, done lesson bar | `#8F1C2E` | `#6E4B22` | `#5C6670` |
| `--level-passed-fg` | Text on passed level | `#F4EBD8` | `#FBF3E2` | `#FFFFFF` |
| `--frame` | Board frame fill | `#C9A24A` | `#D4A82A` | `#9AA4AE` |
| `--frame-fg` | Board coordinates | `#1A0A0B` | `#1A0A0B` | `#111418` |
| `--frame-inline` | Board frame inner line | `#FFF8D6` | `#FFF8D6` | `#D5DBE1` |
| `--board-light` | Light squares | `#E2D6BE` | `#F5EDDB` | `#C9D0D7` |
| `--board-dark` | Dark squares | `#8C3F45` | `#B28C5C` | `#5E6975` |
| `--board-selected` | Selected square fill (plus ink corner marks) | `#F8E7A6` | `#F2C7BD` | `#FFFFFF` |
| `--army-white-queen` | White army stripe: queen | `#F4EBD8` | `#FCF8EE` | `#FFFFFF` |
| `--army-white-rook` | White army stripe: rook | `#E0D3B8` | `#F3EAD6` | `#EDF1F4` |
| `--army-white-bishop` | White army stripe: bishop | `#CDBD9E` | `#E8DBC0` | `#D9DFE5` |
| `--army-white-knight` | White army stripe: knight | `#B9A785` | `#D9C8A7` | `#C3CCD4` |
| `--army-white-pawn` | White army stripe: pawn | `#9C8A6B` | `#C4B08B` | `#A9B3BD` |
| `--army-white-fg` | Glyph and count on White stripes | `#1A0A0B` | `#1A0A0B` | `#111418` |
| `--army-black-queen` | Black army stripe: queen | `#A32238` | `#6E4C22` | `#4A5A70` |
| `--army-black-rook` | Black army stripe: rook | `#8A1C2E` | `#5F411D` | `#3F4D61` |
| `--army-black-bishop` | Black army stripe: bishop | `#731726` | `#503618` | `#354152` |
| `--army-black-knight` | Black army stripe: knight | `#5C121E` | `#412B15` | `#2B3644` |
| `--army-black-pawn` | Black army stripe: pawn | `#430D16` | `#2E1E0F` | `#222B37` |
| `--army-black-fg` | Glyph and count on Black stripes | `#F4EBD8` | `#FBF3E2` | `#FFFFFF` |
| `--flag-unspent` | Hatch lines for unspent points | `#5B4226` | `#B39A75` | `#4A525B` |
| `--chart-up` | Chart area above 0 (White side better) | `#E0D3B8` | `#FCF8EE` | `#DCE2E8` |
| `--chart-down` | Chart area below 0 (Black side better) | `#8F1C2E` | `#54381B` | `#354152` |
| `--chart-down-pattern` | Hatch lines over the area below 0 | `#F0D27A` | `#E8DBC0` | `#D5DBE1` |
| `--chart-line` | Chart curve | `#F0D27A` | `#7A1524` | `#D5DBE1` |
| `--chart-axis` | Zero line, tick labels | `#B5A28C` | `#56422F` | `#A3ADB8` |
| `--logo-bg` | Logo banner | `#8F1C2E` | `#8F1C2E` | `#8F1C2E` |
| `--logo-fg` | Knight and "L" on the banner | `#FFE9A6` | `#FFE9A6` | `#FFE9A6` |
| `--focus` | Focus ring (proposed, not drawn in the mockups) | `#F0D27A` | `#7A1524` | `#FFFFFF` |

Notes
- Two theme hues plus neutrals, plus the shared gold. Dark: oxblood + gold. Light: oxblood + gold on parchment. Steel: steel + oxblood, with gold keylines.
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
  --accent: #C9A24A;
  --accent-text: #F0D27A;
  --active-bg: #F0D27A;
  --active-fg: #1A0A0B;
  --primary: #8F1C2E;
  --primary-fg: #FCEFD6;
  --primary-inline: #E7C24E;
  --level-passed-bg: #8F1C2E;
  --level-passed-fg: #F4EBD8;
  --frame: #C9A24A;
  --frame-fg: #1A0A0B;
  --frame-inline: #FFF8D6;
  --board-light: #E2D6BE;
  --board-dark: #8C3F45;
  --board-selected: #F8E7A6;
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
  --chart-down-pattern: #F0D27A;
  --chart-line: #F0D27A;
  --chart-axis: #B5A28C;
  --logo-bg: #8F1C2E;
  --logo-fg: #FFE9A6;
  --focus: #F0D27A;
  --metal-ground: radial-gradient(85% 42% at 50% 46%,#40131B 0%,rgba(64,19,27,0) 72%),radial-gradient(120% 55% at 30% 0%,#2E0C12 0%,#120708 70%);
  --metal-frame: linear-gradient(135deg,#FFF8D6 0%,#EBCB6E 14%,#B08A24 32%,#F6DE8A 48%,#FFF8D6 52%,#D4AE44 66%,#B08A24 82%,#E9C860 100%);
  --metal-brushed: repeating-linear-gradient(90deg,rgba(255,255,255,.10) 0 1px,rgba(0,0,0,.05) 1px 2px,rgba(255,255,255,0) 2px 4px);
  --metal-hairline: linear-gradient(90deg,#7A5A08 0%,#FFF8D6 22%,#E0B93A 45%,#9A7410 60%,#FBE89A 80%,#7A5A08 100%);
  --metal-rod: linear-gradient(180deg,#FFFBE6 0%,#F2CE5A 25%,#B08A18 55%,#7A5A08 75%,#D4A82A 100%);
  --metal-rim: linear-gradient(180deg,#FFF8D6 0%,#F2CE5A 30%,#8A6608 55%,#D4A82A 80%,#FBE89A 100%);
  --metal-plate: linear-gradient(180deg,#35161B 0%,#240F12 48%,#170809 52%,#1F0C0E 100%);
  --metal-active: linear-gradient(180deg,#FFF9DC 0%,#F6DC7E 38%,#D8AE34 52%,#EBC95A 78%,#C99A1E 100%);
  --metal-passed: linear-gradient(180deg,#B02A40 0%,#9A2136 46%,#6E1322 50%,#7A1727 100%);
  --metal-locked: linear-gradient(180deg,#3A191E 0%,#2A1114 48%,#1C0A0D 52%,#240E11 100%);
  --metal-enamel: linear-gradient(180deg,#C63C52 0%,#B02A40 46%,#7E1626 50%,#8A1A2C 78%,#9E2236 100%);
  --metal-enamel-fg: #FFF8F0;
  --metal-tabbar: linear-gradient(180deg,#2A1014 0%,#14070A 55%,#0C0405 100%);
  --metal-sheen-light: linear-gradient(180deg,rgba(255,255,255,.5) 0%,rgba(255,255,255,0) 40%,rgba(0,0,0,.18) 100%);
  --metal-sheen-dark: linear-gradient(180deg,rgba(255,255,255,.08) 0%,rgba(255,255,255,0) 45%,rgba(0,0,0,.28) 100%);
  --metal-rim-hi: #FFF8D6;
  --metal-rim-mid: #C9A23A;
  --metal-rim-lo: #6E5208;
  --metal-chrome: linear-gradient(105deg,rgba(255,255,255,0) 60%,rgba(255,255,255,.12) 69%,rgba(255,255,255,0) 78%);
  --metal-flag-sheen-light: linear-gradient(115deg,rgba(255,255,255,0) 22%,rgba(255,255,255,.5) 38%,rgba(255,255,255,0) 54%);
  --metal-flag-sheen-dark: linear-gradient(115deg,rgba(255,255,255,0) 22%,rgba(255,255,255,.07) 38%,rgba(255,255,255,0) 54%);
  --metal-bevel-plate: inset 0 1px 0 rgba(255,236,190,.3),inset 0 -1px 0 rgba(0,0,0,.6),0 2px 5px rgba(0,0,0,.5);
  --metal-bevel-enamel: inset 0 1px 0 rgba(255,255,255,.55),inset 0 -2px 2px rgba(0,0,0,.35),0 3px 7px rgba(0,0,0,.5);
  --metal-bevel-active: inset 0 1px 0 #FFFFFF,inset 0 -1px 0 rgba(110,82,8,.6);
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
  --active-bg: #E7C24E;
  --active-fg: #1A0A0B;
  --primary: #8F1C2E;
  --primary-fg: #FFF8F0;
  --primary-inline: #E7C24E;
  --level-passed-bg: #6E4B22;
  --level-passed-fg: #FBF3E2;
  --frame: #D4A82A;
  --frame-fg: #1A0A0B;
  --frame-inline: #FFF8D6;
  --board-light: #F5EDDB;
  --board-dark: #B28C5C;
  --board-selected: #F2C7BD;
  --army-white-queen: #FCF8EE;
  --army-white-rook: #F3EAD6;
  --army-white-bishop: #E8DBC0;
  --army-white-knight: #D9C8A7;
  --army-white-pawn: #C4B08B;
  --army-white-fg: #1A0A0B;
  --army-black-queen: #6E4C22;
  --army-black-rook: #5F411D;
  --army-black-bishop: #503618;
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
  --logo-fg: #FFE9A6;
  --focus: #7A1524;
  --metal-ground: radial-gradient(85% 42% at 50% 46%,#F6ECD6 0%,rgba(246,236,214,0) 72%),linear-gradient(#EBDDC2,#E2D2B3);
  --metal-frame: linear-gradient(135deg,#FFF8D6 0%,#EBCB6E 14%,#B08A24 32%,#F6DE8A 48%,#FFF8D6 52%,#D4AE44 66%,#B08A24 82%,#E9C860 100%);
  --metal-brushed: repeating-linear-gradient(90deg,rgba(255,255,255,.10) 0 1px,rgba(0,0,0,.05) 1px 2px,rgba(255,255,255,0) 2px 4px);
  --metal-hairline: linear-gradient(90deg,#7A5A08 0%,#FFF8D6 22%,#E0B93A 45%,#9A7410 60%,#FBE89A 80%,#7A5A08 100%);
  --metal-rod: linear-gradient(180deg,#FFFBE6 0%,#F2CE5A 25%,#B08A18 55%,#7A5A08 75%,#D4A82A 100%);
  --metal-rim: linear-gradient(180deg,#FFF8D6 0%,#F2CE5A 30%,#8A6608 55%,#D4A82A 80%,#FBE89A 100%);
  --metal-plate: linear-gradient(180deg,#FFFBF0 0%,#F3EAD6 48%,#E4D6BA 52%,#EDE1C8 100%);
  --metal-active: linear-gradient(180deg,#FFF9DC 0%,#F6DC7E 38%,#D8AE34 52%,#EBC95A 78%,#C99A1E 100%);
  --metal-passed: linear-gradient(180deg,#8A6231 0%,#6E4B22 46%,#4A3014 50%,#5F411D 100%);
  --metal-locked: linear-gradient(180deg,#DCCBAA 0%,#CDBB98 48%,#BDA985 52%,#C8B592 100%);
  --metal-enamel: linear-gradient(180deg,#C63C52 0%,#B02A40 46%,#7E1626 50%,#8A1A2C 78%,#9E2236 100%);
  --metal-enamel-fg: #FFF8F0;
  --metal-tabbar: linear-gradient(180deg,#EFE3CB 0%,#DCCBAA 60%,#D2C09E 100%);
  --metal-sheen-light: linear-gradient(180deg,rgba(255,255,255,.5) 0%,rgba(255,255,255,0) 40%,rgba(0,0,0,.18) 100%);
  --metal-sheen-dark: linear-gradient(180deg,rgba(255,255,255,.08) 0%,rgba(255,255,255,0) 45%,rgba(0,0,0,.28) 100%);
  --metal-rim-hi: #FFF8D6;
  --metal-rim-mid: #C9A23A;
  --metal-rim-lo: #7A5A08;
  --metal-chrome: linear-gradient(105deg,rgba(255,255,255,0) 60%,rgba(255,255,255,.12) 69%,rgba(255,255,255,0) 78%);
  --metal-flag-sheen-light: linear-gradient(115deg,rgba(255,255,255,0) 22%,rgba(255,255,255,.5) 38%,rgba(255,255,255,0) 54%);
  --metal-flag-sheen-dark: linear-gradient(115deg,rgba(255,255,255,0) 22%,rgba(255,255,255,.1) 38%,rgba(255,255,255,0) 54%);
  --metal-bevel-plate: inset 0 1px 0 #FFFFFF,inset 0 -1px 0 rgba(74,48,20,.3),0 2px 5px rgba(74,48,20,.28);
  --metal-bevel-enamel: inset 0 1px 0 rgba(255,255,255,.55),inset 0 -2px 2px rgba(0,0,0,.35),0 3px 7px rgba(74,48,20,.4);
  --metal-bevel-active: inset 0 1px 0 #FFFFFF,inset 0 -1px 0 rgba(110,82,8,.5);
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
  --logo-fg: #FFE9A6;
  --focus: #FFFFFF;
  --metal-ground: radial-gradient(85% 42% at 50% 46%,#343E4A 0%,rgba(52,62,74,0) 72%),linear-gradient(#1F242B,#15181C);
  --metal-frame: linear-gradient(135deg,#FFFFFF 0%,#C9D1D9 14%,#8C97A3 32%,#E9EEF2 48%,#FFFFFF 52%,#AEB8C2 66%,#8C97A3 82%,#D5DBE1 100%);
  --metal-brushed: repeating-linear-gradient(90deg,rgba(255,255,255,.10) 0 1px,rgba(0,0,0,.05) 1px 2px,rgba(255,255,255,0) 2px 4px);
  --metal-hairline: linear-gradient(90deg,#3A424B 0%,#FFFFFF 22%,#9AA4AE 45%,#5C6670 60%,#E8ECF0 80%,#3A424B 100%);
  --metal-rod: linear-gradient(180deg,#FFFFFF 0%,#C9D1D9 25%,#6A7480 55%,#3F4750 75%,#8C97A3 100%);
  --metal-rim: linear-gradient(180deg,#FFFFFF 0%,#B9C2CB 30%,#4A525B 55%,#9AA4AE 80%,#E8ECF0 100%);
  --metal-plate: linear-gradient(180deg,#353D46 0%,#2A3139 48%,#1C2127 52%,#262C33 100%);
  --metal-active: linear-gradient(180deg,#FFFFFF 0%,#F1F4F7 38%,#C3CBD3 52%,#D9DFE5 78%,#B4BDC7 100%);
  --metal-passed: linear-gradient(180deg,#6B7683 0%,#56606B 46%,#3E464F 50%,#4C555F 100%);
  --metal-locked: linear-gradient(180deg,#343C45 0%,#262C34 48%,#1B2026 52%,#22282F 100%);
  --metal-enamel: linear-gradient(180deg,#C63C52 0%,#B02A40 46%,#7E1626 50%,#8A1A2C 78%,#9E2236 100%);
  --metal-enamel-fg: #FFF8F0;
  --metal-tabbar: linear-gradient(180deg,#303841 0%,#1A1F24 55%,#111418 100%);
  --metal-sheen-light: linear-gradient(180deg,rgba(255,255,255,.5) 0%,rgba(255,255,255,0) 40%,rgba(0,0,0,.18) 100%);
  --metal-sheen-dark: linear-gradient(180deg,rgba(255,255,255,.08) 0%,rgba(255,255,255,0) 45%,rgba(0,0,0,.28) 100%);
  --metal-rim-hi: #FFFFFF;
  --metal-rim-mid: #9AA4AE;
  --metal-rim-lo: #2E353D;
  --metal-chrome: linear-gradient(105deg,rgba(255,255,255,0) 60%,rgba(255,255,255,.12) 69%,rgba(255,255,255,0) 78%);
  --metal-flag-sheen-light: linear-gradient(115deg,rgba(255,255,255,0) 22%,rgba(255,255,255,.5) 38%,rgba(255,255,255,0) 54%);
  --metal-flag-sheen-dark: linear-gradient(115deg,rgba(255,255,255,0) 22%,rgba(255,255,255,.07) 38%,rgba(255,255,255,0) 54%);
  --metal-bevel-plate: inset 0 1px 0 rgba(255,255,255,.35),inset 0 -1px 0 rgba(0,0,0,.55),0 2px 5px rgba(0,0,0,.45);
  --metal-bevel-enamel: inset 0 1px 0 rgba(255,255,255,.55),inset 0 -2px 2px rgba(0,0,0,.35),0 3px 7px rgba(0,0,0,.5);
  --metal-bevel-active: inset 0 1px 0 #FFFFFF,inset 0 -1px 0 rgba(0,0,0,.4);
}
```

## Gold: the shared brand set (identical in all three themes)

Gold is the one constant. It is used only for the brand mark, rims, keylines and active states, never for large areas or body text.

| Token | Use | Value |
|---|---|---|
| `--gold-fill` | Active fills: current level standard, current lesson bar, active-tab diamond, selected switch side (Dark, Light) | `linear-gradient(180deg,#FFF9DC 0%,#F6DC7E 38%,#D8AE34 52%,#EBC95A 78%,#C99A1E 100%)` |
| `--gold-rim` | Rim of primary enamel buttons (border-box layer) | `linear-gradient(180deg,#FFF8D6 0%,#F2CE5A 30%,#8A6608 55%,#D4A82A 80%,#FBE89A 100%)` |
| `--gold-hairline` | Horizontal gold line with a moving highlight (Dark and Light hairlines, tab rail) | `linear-gradient(90deg,#7A5A08 0%,#FFF8D6 22%,#E0B93A 45%,#9A7410 60%,#FBE89A 80%,#7A5A08 100%)` |
| `--gold-rod` | Logo banner cap; banner rod in Dark and Light | `linear-gradient(180deg,#FFFBE6 0%,#F2CE5A 25%,#B08A18 55%,#7A5A08 75%,#D4A82A 100%)` |
| `--gold-text` | Wordmark "LEGIO" (background-clip: text) | `linear-gradient(180deg,#FFF6C9 0%,#F4D15E 38%,#C8981C 52%,#E9C24A 70%,#B8860F 100%)` |
| `--gold-frame` | Board frame in Dark and Light (135°) | `linear-gradient(135deg,#FFF8D6 0%,#EBCB6E 14%,#B08A24 32%,#F6DE8A 48%,#FFF8D6 52%,#D4AE44 66%,#B08A24 82%,#E9C860 100%)` |
| `--gold-line` | Flat keyline: logo outline, board inner line, selected-switch keyline | `#E7C24E` |
| `--gold-hi` | Brightest gold edge | `#FFF8D6` |
| `--gold-lo` | Darkest gold edge: outer line beside a keyline | `#6E5208` |
| `--gold-on-banner` | Knight and "L" on the oxblood banner | `#FFE9A6` |
| `--gold-ink` | Text on gold fills | `#1A0A0B` |

```css
:root {
  --gold-fill: linear-gradient(180deg,#FFF9DC 0%,#F6DC7E 38%,#D8AE34 52%,#EBC95A 78%,#C99A1E 100%);
  --gold-rim: linear-gradient(180deg,#FFF8D6 0%,#F2CE5A 30%,#8A6608 55%,#D4A82A 80%,#FBE89A 100%);
  --gold-hairline: linear-gradient(90deg,#7A5A08 0%,#FFF8D6 22%,#E0B93A 45%,#9A7410 60%,#FBE89A 80%,#7A5A08 100%);
  --gold-rod: linear-gradient(180deg,#FFFBE6 0%,#F2CE5A 25%,#B08A18 55%,#7A5A08 75%,#D4A82A 100%);
  --gold-text: linear-gradient(180deg,#FFF6C9 0%,#F4D15E 38%,#C8981C 52%,#E9C24A 70%,#B8860F 100%);
  --gold-frame: linear-gradient(135deg,#FFF8D6 0%,#EBCB6E 14%,#B08A24 32%,#F6DE8A 48%,#FFF8D6 52%,#D4AE44 66%,#B08A24 82%,#E9C860 100%);
  --gold-line: #E7C24E;
  --gold-hi: #FFF8D6;
  --gold-lo: #6E5208;
  --gold-on-banner: #FFE9A6;
  --gold-ink: #1A0A0B;
}
```

Where gold goes
- Wordmark: `.legio { background: var(--gold-text); -webkit-background-clip: text; background-clip: text; color: transparent; }`. "CHESS" takes the theme colour: `#EBE0CA` on Dark, `#7A1524` on Light, `#D5DBE1` on Steel. On Light only, add `-webkit-text-stroke: 0.7px #7A5A08` so the gold holds against the parchment.
- Logo banner (all themes): outer shape `background: var(--gold-rod) top/100% 7px no-repeat, var(--gold-line)` (gold cap plus a 2 px gold outline); the oxblood field is an inner shape inset 2 px with the same swallow-tail clip-path; knight and "L" in `--gold-on-banner`.
- Primary button: `background: var(--metal-chrome) padding-box, var(--metal-enamel) padding-box, var(--gold-rim) border-box`.
- Board: inner keyline `box-shadow: 0 0 0 1px var(--gold-line), 0 0 0 2px var(--gold-lo)` around the squares.
- Current level standard, current lesson bar, active-tab diamond: `var(--gold-fill)` with `--gold-ink` text.
- Selected switch side: Dark and Light use `var(--gold-fill)`; Steel keeps its polished-silver fill. All add `box-shadow: inset 0 0 0 1.5px var(--gold-line)`.

Per-theme changes in v4
- Dark: bronze became gold. `--metal-frame`, `--metal-rim`, `--metal-hairline`, `--metal-rod` and `--metal-active` now equal the gold set; flat accents moved to `#C9A24A` / `#F0D27A`.
- Light: brass became gold in the same five metal tokens; oxblood stays the flat accent for lines and accent text.
- Steel: plates, frames, hairlines and the flag rod stay steel. Gold appears only as the keylines listed above, the wordmark and the logo.

## Metal gradients (per theme)

CSS only: multi-stop linear gradients, one repeating-linear-gradient for the brushed texture, no images and no blur filters. Text never sits on a moving highlight: labels are on the dark plate, the enamel or the light frame, each checked by hand at 4.5:1 or better against the gradient's worst stop.

| Token | Use | Dark (bronze) | Light (brass) | Steel |
|---|---|---|---|---|
| `--metal-ground` | Page ground with a soft sheen behind the main card or board | `radial-gradient(85% 42% at 50% 46%,#40131B 0%,rgba(64,19,27,0) 72%),radial-gradient(120% 55% at 30% 0%,#2E0C12 0%,#120708 70%)` | `radial-gradient(85% 42% at 50% 46%,#F6ECD6 0%,rgba(246,236,214,0) 72%),linear-gradient(#EBDDC2,#E2D2B3)` | `radial-gradient(85% 42% at 50% 46%,#343E4A 0%,rgba(52,62,74,0) 72%),linear-gradient(#1F242B,#15181C)` |
| `--metal-frame` | Board frame (polished, 135°); coordinates sit on it in --frame-fg | `linear-gradient(135deg,#FFF8D6 0%,#EBCB6E 14%,#B08A24 32%,#F6DE8A 48%,#FFF8D6 52%,#D4AE44 66%,#B08A24 82%,#E9C860 100%)` | `linear-gradient(135deg,#FFF8D6 0%,#EBCB6E 14%,#B08A24 32%,#F6DE8A 48%,#FFF8D6 52%,#D4AE44 66%,#B08A24 82%,#E9C860 100%)` | `linear-gradient(135deg,#FFFFFF 0%,#C9D1D9 14%,#8C97A3 32%,#E9EEF2 48%,#FFFFFF 52%,#AEB8C2 66%,#8C97A3 82%,#D5DBE1 100%)` |
| `--metal-brushed` | Brushed texture, layered over --metal-frame, --metal-rod and the tab rail | `repeating-linear-gradient(90deg,rgba(255,255,255,.10) 0 1px,rgba(0,0,0,.05) 1px 2px,rgba(255,255,255,0) 2px 4px)` | `repeating-linear-gradient(90deg,rgba(255,255,255,.10) 0 1px,rgba(0,0,0,.05) 1px 2px,rgba(255,255,255,0) 2px 4px)` | `repeating-linear-gradient(90deg,rgba(255,255,255,.10) 0 1px,rgba(0,0,0,.05) 1px 2px,rgba(255,255,255,0) 2px 4px)` |
| `--metal-hairline` | Section hairline (2 px) and tab-bar top rail (3 px) | `linear-gradient(90deg,#7A5A08 0%,#FFF8D6 22%,#E0B93A 45%,#9A7410 60%,#FBE89A 80%,#7A5A08 100%)` | `linear-gradient(90deg,#7A5A08 0%,#FFF8D6 22%,#E0B93A 45%,#9A7410 60%,#FBE89A 80%,#7A5A08 100%)` | `linear-gradient(90deg,#3A424B 0%,#FFFFFF 22%,#9AA4AE 45%,#5C6670 60%,#E8ECF0 80%,#3A424B 100%)` |
| `--metal-rod` | Banner rod (6 px) and the logo banner cap (7 px) | `linear-gradient(180deg,#FFFBE6 0%,#F2CE5A 25%,#B08A18 55%,#7A5A08 75%,#D4A82A 100%)` | `linear-gradient(180deg,#FFFBE6 0%,#F2CE5A 25%,#B08A18 55%,#7A5A08 75%,#D4A82A 100%)` | `linear-gradient(180deg,#FFFFFF 0%,#C9D1D9 25%,#6A7480 55%,#3F4750 75%,#8C97A3 100%)` |
| `--metal-rim` | Button and switch rim, used as the border-box layer | `linear-gradient(180deg,#FFF8D6 0%,#F2CE5A 30%,#8A6608 55%,#D4A82A 80%,#FBE89A 100%)` | `linear-gradient(180deg,#FFF8D6 0%,#F2CE5A 30%,#8A6608 55%,#D4A82A 80%,#FBE89A 100%)` | `linear-gradient(180deg,#FFFFFF 0%,#B9C2CB 30%,#4A525B 55%,#9AA4AE 80%,#E8ECF0 100%)` |
| `--metal-plate` | Secondary button and switch body, "vs" disc | `linear-gradient(180deg,#35161B 0%,#240F12 48%,#170809 52%,#1F0C0E 100%)` | `linear-gradient(180deg,#FFFBF0 0%,#F3EAD6 48%,#E4D6BA 52%,#EDE1C8 100%)` | `linear-gradient(180deg,#353D46 0%,#2A3139 48%,#1C2127 52%,#262C33 100%)` |
| `--metal-active` | Active fill: selected switch side, current level, active tab marker | `linear-gradient(180deg,#FFF9DC 0%,#F6DC7E 38%,#D8AE34 52%,#EBC95A 78%,#C99A1E 100%)` | `linear-gradient(180deg,#FFF9DC 0%,#F6DC7E 38%,#D8AE34 52%,#EBC95A 78%,#C99A1E 100%)` | `linear-gradient(180deg,#FFFFFF 0%,#F1F4F7 38%,#C3CBD3 52%,#D9DFE5 78%,#B4BDC7 100%)` |
| `--metal-passed` | Passed level standard, done lesson bar | `linear-gradient(180deg,#B02A40 0%,#9A2136 46%,#6E1322 50%,#7A1727 100%)` | `linear-gradient(180deg,#8A6231 0%,#6E4B22 46%,#4A3014 50%,#5F411D 100%)` | `linear-gradient(180deg,#6B7683 0%,#56606B 46%,#3E464F 50%,#4C555F 100%)` |
| `--metal-locked` | Locked level standard | `linear-gradient(180deg,#3A191E 0%,#2A1114 48%,#1C0A0D 52%,#240E11 100%)` | `linear-gradient(180deg,#DCCBAA 0%,#CDBB98 48%,#BDA985 52%,#C8B592 100%)` | `linear-gradient(180deg,#343C45 0%,#262C34 48%,#1B2026 52%,#22282F 100%)` |
| `--metal-enamel` | Primary button: polished oxblood enamel with a gloss band | `linear-gradient(180deg,#C63C52 0%,#B02A40 46%,#7E1626 50%,#8A1A2C 78%,#9E2236 100%)` | `linear-gradient(180deg,#C63C52 0%,#B02A40 46%,#7E1626 50%,#8A1A2C 78%,#9E2236 100%)` | `linear-gradient(180deg,#C63C52 0%,#B02A40 46%,#7E1626 50%,#8A1A2C 78%,#9E2236 100%)` |
| `--metal-enamel-fg` | Primary button text | `#FFF8F0` | `#FFF8F0` | `#FFF8F0` |
| `--metal-tabbar` | Tab bar body | `linear-gradient(180deg,#2A1014 0%,#14070A 55%,#0C0405 100%)` | `linear-gradient(180deg,#EFE3CB 0%,#DCCBAA 60%,#D2C09E 100%)` | `linear-gradient(180deg,#303841 0%,#1A1F24 55%,#111418 100%)` |
| `--metal-sheen-light` | Highlight layer over White army stripes and tray chips | `linear-gradient(180deg,rgba(255,255,255,.5) 0%,rgba(255,255,255,0) 40%,rgba(0,0,0,.18) 100%)` | `linear-gradient(180deg,rgba(255,255,255,.5) 0%,rgba(255,255,255,0) 40%,rgba(0,0,0,.18) 100%)` | `linear-gradient(180deg,rgba(255,255,255,.5) 0%,rgba(255,255,255,0) 40%,rgba(0,0,0,.18) 100%)` |
| `--metal-sheen-dark` | Highlight layer over Black army stripes | `linear-gradient(180deg,rgba(255,255,255,.08) 0%,rgba(255,255,255,0) 45%,rgba(0,0,0,.28) 100%)` | `linear-gradient(180deg,rgba(255,255,255,.08) 0%,rgba(255,255,255,0) 45%,rgba(0,0,0,.28) 100%)` | `linear-gradient(180deg,rgba(255,255,255,.08) 0%,rgba(255,255,255,0) 45%,rgba(0,0,0,.28) 100%)` |
| `--metal-rim-hi` | Bright edge: stripe dividers | `#FFF8D6` | `#FFF8D6` | `#FFFFFF` |
| `--metal-rim-mid` | Mid edge: flag outline, chip outline | `#C9A23A` | `#C9A23A` | `#9AA4AE` |
| `--metal-rim-lo` | Dark edge: board frame outer line, bevel bottom | `#6E5208` | `#7A5A08` | `#2E353D` |
| `--metal-chrome` | Chrome reflection: first background layer of the primary button | `linear-gradient(105deg,rgba(255,255,255,0) 60%,rgba(255,255,255,.12) 69%,rgba(255,255,255,0) 78%)` | `linear-gradient(105deg,rgba(255,255,255,0) 60%,rgba(255,255,255,.12) 69%,rgba(255,255,255,0) 78%)` | `linear-gradient(105deg,rgba(255,255,255,0) 60%,rgba(255,255,255,.12) 69%,rgba(255,255,255,0) 78%)` |
| `--metal-flag-sheen-light` | Diagonal sheen across the whole White flag (overlay under the text) | `linear-gradient(115deg,rgba(255,255,255,0) 22%,rgba(255,255,255,.5) 38%,rgba(255,255,255,0) 54%)` | `linear-gradient(115deg,rgba(255,255,255,0) 22%,rgba(255,255,255,.5) 38%,rgba(255,255,255,0) 54%)` | `linear-gradient(115deg,rgba(255,255,255,0) 22%,rgba(255,255,255,.5) 38%,rgba(255,255,255,0) 54%)` |
| `--metal-flag-sheen-dark` | Diagonal sheen across the whole Black flag (overlay under the text) | `linear-gradient(115deg,rgba(255,255,255,0) 22%,rgba(255,255,255,.07) 38%,rgba(255,255,255,0) 54%)` | `linear-gradient(115deg,rgba(255,255,255,0) 22%,rgba(255,255,255,.1) 38%,rgba(255,255,255,0) 54%)` | `linear-gradient(115deg,rgba(255,255,255,0) 22%,rgba(255,255,255,.07) 38%,rgba(255,255,255,0) 54%)` |
| `--metal-bevel-plate` | box-shadow for secondary buttons and switches: bright top edge, dark bottom edge, soft drop | `inset 0 1px 0 rgba(255,236,190,.3),inset 0 -1px 0 rgba(0,0,0,.6),0 2px 5px rgba(0,0,0,.5)` | `inset 0 1px 0 #FFFFFF,inset 0 -1px 0 rgba(74,48,20,.3),0 2px 5px rgba(74,48,20,.28)` | `inset 0 1px 0 rgba(255,255,255,.35),inset 0 -1px 0 rgba(0,0,0,.55),0 2px 5px rgba(0,0,0,.45)` |
| `--metal-bevel-enamel` | box-shadow for primary buttons | `inset 0 1px 0 rgba(255,255,255,.55),inset 0 -2px 2px rgba(0,0,0,.35),0 3px 7px rgba(0,0,0,.5)` | `inset 0 1px 0 rgba(255,255,255,.55),inset 0 -2px 2px rgba(0,0,0,.35),0 3px 7px rgba(74,48,20,.4)` | `inset 0 1px 0 rgba(255,255,255,.55),inset 0 -2px 2px rgba(0,0,0,.35),0 3px 7px rgba(0,0,0,.5)` |
| `--metal-bevel-active` | box-shadow for the selected switch side | `inset 0 1px 0 #FFFFFF,inset 0 -1px 0 rgba(110,82,8,.6)` | `inset 0 1px 0 #FFFFFF,inset 0 -1px 0 rgba(110,82,8,.5)` | `inset 0 1px 0 #FFFFFF,inset 0 -1px 0 rgba(0,0,0,.4)` |

How they are applied (see the `MCSS` block in `c5.mjs`)
- Rimmed button: `border: 1.5px solid transparent; background: var(--metal-plate) padding-box, var(--metal-rim) border-box;` plus `box-shadow: var(--metal-bevel-plate)`.
- Primary button: `border: 2px solid transparent; background: var(--metal-chrome) padding-box, var(--metal-enamel) padding-box, var(--metal-rim) border-box; box-shadow: var(--metal-bevel-enamel); color: var(--metal-enamel-fg)`.
- Board frame: `background: var(--metal-brushed), var(--metal-frame)` with `box-shadow: inset 0 1px 0 rgba(255,255,255,.9), inset 0 -1px 0 var(--metal-rim-lo), 0 0 0 1px var(--metal-rim-lo), 0 8px 22px rgba(0,0,0,.5)`. Squares stay flat.
- Army stripes: flat tone as `background-color`, sheen as `background-image`; dividers `inset 1px 0 0 var(--metal-rim-hi), inset 2px 0 0 rgba(0,0,0,.4)`. The diagonal sheen is one `::after` overlay per flag with `z-index: 1`; counts and glyphs sit at `z-index: 2` so the sheen never washes the text.
- Level standards: a 1 px top highlight layer over `--metal-passed` / `--metal-active` / `--metal-locked`.

## Motion: light sweep (spec, not in the static mockups)

A narrow highlight slides once across primary buttons and the logo banner about every 6 s, and once on press. It is an overlay above the fill and below the label, so the text never changes contrast for more than a moment; it is off for users who ask for reduced motion.

```css
:root { --metal-sweep: linear-gradient(105deg, rgba(255,255,255,0) 40%, rgba(255,255,255,.32) 50%, rgba(255,255,255,0) 60%); }

.btn-primary, .logo-banner { position: relative; overflow: hidden; isolation: isolate; }
.btn-primary > *, .logo-banner > * { position: relative; z-index: 2; }
.btn-primary::after, .logo-banner::after {   /* on the logo, put this on the inner oxblood shape */
  content: ""; position: absolute; inset: 0; z-index: 1; pointer-events: none;
  background: var(--metal-sweep); background-size: 220% 100%; background-repeat: no-repeat;
  background-position: 160% 0; animation: legio-sweep 6s ease-in-out infinite;
}
.logo-banner::after { animation-delay: 3s; }                 /* never sweep both at once */
.btn-primary:active::after { animation: legio-sweep-once .5s ease-out; }

@keyframes legio-sweep {            /* moves during the first ~14 % of the cycle, then rests */
  0%   { background-position: 160% 0; }
  14%  { background-position: -60% 0; }
  100% { background-position: -60% 0; }
}
@keyframes legio-sweep-once {
  from { background-position: 160% 0; }
  to   { background-position: -60% 0; }
}
@media (prefers-reduced-motion: reduce) {
  .btn-primary::after, .logo-banner::after {   /* on the logo, put this on the inner oxblood shape */ animation: none; background: none; }
}
```

Notes: only `background-position` animates (no layout, no blur). Use one primary button per screen so only one sweep is visible. The logo banner needs its clip-path on the same element so the sweep is clipped to the swallow-tail.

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
