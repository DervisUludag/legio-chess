// "Vexilla" piece set (Derviş, blue round 2): the Legion pieces recoloured, no new art.
// White = red-gold enamel, Black = blue-silver; the gold trims stay. Reads public/pieces/legion/*.svg and
// writes public/pieces/vexilla/*.svg.  npm run art:vexilla
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

const SRC = new URL("../public/pieces/legion/", import.meta.url).pathname;
const OUT = new URL("../public/pieces/vexilla/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

// Legion colour → Vexilla colour (case-insensitive hex match), per side
const MAP = {
  w: {
    // body gradient "b" (polished silver → red enamel, a light streak keeps the metal look)
    "#8A939E": "#5C0A16",
    "#F3F5F7": "#D63A4A",
    "#FFFFFF": "#FFB0A8",
    "#D3D9DF": "#B01E30",
    "#76818D": "#4A0712",
    // outline and inner lines
    "#1B1F25": "#1A0508",
    "#2A3038": "#3A0810",
  },
  b: {
    // body gradient "b" (near-black red → blue-silver)
    "#070102": "#1F3E70",
    "#3E0C16": "#7FA3D6",
    "#7A2333": "#E8F0FA",
    "#240509": "#3D69AA",
    "#040000": "#17305A",
    "#5A1622": "#24467A",
    // the light outline becomes dark navy, so the pieces stay sharp on light squares too
    "#EADCC2": "#081326",
  },
};

let n = 0;
for (const f of readdirSync(SRC).filter((x) => /^[wb][KQRBNP]\.svg$/.test(x))) {
  const map = MAP[f[0]];
  let svg = readFileSync(SRC + f, "utf8");
  svg = svg.replace(/#[0-9a-fA-F]{6}\b/g, (c) => map[c.toUpperCase()] ?? c);
  writeFileSync(OUT + f, svg);
  n++;
}
console.log(`Vexilla: ${n} pieces → public/pieces/vexilla/`);
