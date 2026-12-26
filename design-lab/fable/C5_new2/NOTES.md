# C5_new2 — three light modern themes (mockups)

Same layout, UX and metal system as `../C5_metal4/`, with the same brand constants: gold "LEGIO" wordmark (with the 0.7 px dark-gold outline used on light grounds), the oxblood banner logo with gold cap and outline, gold keylines (board inner line, primary-button rim, current level, selected switch side, active-tab diamond). Generator: `../c5.mjs` (`BLOSSOM_M4`, `MINT_M4`, `LILAC_M4`); render with `node design-lab/fable/build_new_themes2.mjs`. Sheet: `../new_themes2_sheet.png`. Tokens: `../THEME_TOKENS.md`, section "Light modern themes".

| Folder | Ground | Accent and primary button | Metal | Board | Armies |
|---|---|---|---|---|---|
| `blossom/` Blossom | soft rose `#FDF1F4 → #F8E1E8` | deep plum `#8E2A62` enamel | polished gold frame, rims and hairlines | `#FBEFF3` / muted rose `#CF8FA8` | White: white-rose tones. Black: plum tones |
| `mint/` Mint | pale mint `#F1FAF6 → #DDF0E8` | teal `#0B7A72` enamel; graphite text and passed levels | polished silver frame, mint-steel hairlines | `#F3FAF6` / muted teal `#7FB8A8` | White: white-mint tones. Black: graphite-teal tones |
| `lilac/` Lilac | pale lavender `#F7F3FE → #E9E1FA` | violet `#6D3FDB` enamel | polished silver frame, lilac-steel hairlines | `#F5F1FD` / muted violet `#A590DC` | White: white-lilac tones. Black: deep violet tones |

I chose these three because they are three different hue families (pink, green, violet) and none is close to an existing theme. "Porcelain" (white, blue-grey, cobalt) would sit next to Ice, and "Sand Modern" (off-white, terracotta) next to the existing Light.

**Board:** the dark squares are muted mid-tones, not the full accent, so both piece colours read on them and the board stays calm for long play.

**Contrast:** text colours were chosen and checked by hand at 4.5:1 or better against each ground and each gradient's worst stop; the render script checks only size and overflow.

**Known limits**
- On these light grounds the gold "LEGIO" relies on its dark-gold outline, as on Light and Ice.
- Lilac is in the same hue family as Neon Arena (one light, one dark); they could be offered as a light/dark pair.
- The piece glyphs keep the warm ivory and dark-brown colours of the other themes.
