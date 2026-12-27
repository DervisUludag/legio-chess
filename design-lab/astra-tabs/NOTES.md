# Legio Chess · Bottom navigation

[Compare the tabs](tabs_sheet.png) at 50% for the intended CSS sizes. Each bar measures 390 × 62 CSS px before the bottom safe area. The sheet shows all four destinations active in turn on flat Dark and Light, then the enamel treatment across all nine colour themes. [W3 midgame](../astra-wood/W3/midgame.png) shows the Menu and Play icons in context.

## I · Navigation

| Name | Meaning | Visible label or accessible name | Tooltip |
| --- | --- | --- | --- |
| `tab-home` | Temple | Home | Home |
| `tab-battle` | Crossed swords | Battle | Battle |
| `tab-play` | Chess knight | Play | Play |
| `tab-learn` | Open book with bookmark | Learn | Learn |
| `menu` | Open the drawer | Menu | Menu |

**Keep Home, Battle, Play and Learn visible below their icons.** Use the existing buttons inside `<nav aria-label="Main">`. Let each label name its button. Set `aria-hidden="true"` on the icon or its wrapper. For external gold artwork, use `<img alt="" aria-hidden="true">`. Keep keyboard focus on the button and preserve the existing focus outline.

Keep `aria-current="page"` on the current destination only. Battle maps to `build` and stays current during `sim`. Play also covers `online`. The diamond above the current item remains visible in both finishes. Menu belongs in the upper left. Keep its button’s `aria-label="Menu"`, `aria-controls="drawer"` and live `aria-expanded` value.

## Drawing and colour

- Use 24 px icons above 14 px bold labels. Each button spans 97.5 × 62 px at 390 px. Preserve the safe area below. All five drawings share the toolbar’s 24 × 24 grid, 1.75 stroke and round joins. The outline stays the same when active, keeping the temple columns, knight’s eye and bookmark open at 22 px.
- Inline the [currentColor SVGs](svg/) so they inherit CSS colour. Use `--muted` for inactive icons and `--text` for labels. For flat active buttons, use `--tab-gold` for both. On Light, use `--accent-text` for both to raise label contrast from 4.32:1 to 6.72:1. Keep the diamond gold.
- Place [gold SVGs](gold/) on the active enamel plate and use `--metal-enamel-fg` for its label. The plate belongs to the button. [bar.mjs](bar.mjs) shades the upper enamel with black at 25% on Dark, Light, Steel and Blossom, 32% on Lilac, 33% on Neon, 38% on Emerald and 40% on Ice and Mint. The shade fades to 12% behind the label. Use separate image documents for gold artwork or scope gradient IDs for repeated inline copies.
- The five source files match the root expected by [icons-gen.mjs](../../scripts/icons-gen.mjs). That script reads the toolbar folder and writes app files. This set stays separate. [gold.mjs](gold.mjs) borrows the toolbar lamp’s gold stops, lower bevel and fine reflection. The new paths are original. The sheet uses the repository’s Scutum and reads the colour tokens from [theme.css](../../src/styles/theme.css).

## Reproduce and check

Run from the project root. Headless Chrome exited with SIGABRT at launch, so the sheet uses Sharp with librsvg/Cairo and system fonts. These are static design previews. Browser layout and interaction remain untested.

```sh
node design-lab/astra-tabs/gold.mjs
node design-lab/astra-tabs/render.mjs
node design-lab/astra-tabs/verify.mjs
```

The verifier checks both sets at 22, 24 and 26 px for clipping. It samples the rendered bar beside the icon and label at each height. Across the nine metal bars the darkest gold face colour measures at least 3.20:1 against the shaded plate. Inactive icons reach 5.80:1 and labels reach 7.62:1 or higher. These comparisons use solid foreground colours, excluding antialiasing and the decorative bevel. Each output row lists the active and inactive icon ratios, active and inactive label ratios, then the flat active, flat label and flat inactive icon ratios.
