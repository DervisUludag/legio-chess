// Legio Chess · "Vexilla" army banners (Astra O1, design-lab/astra-banners/O1.svg, picked by Derviş 26 Dec 2026).
// Cuts the approved mockup into static layers; everything that depends on the army stays live in
// src/components/Vexillum.tsx (emblem choice, name, composition rows, stripe, points, pick state).
//
// Output (public/banners/):
//   art-{0,1}.webp    poles, crossbar, finial, fringe, trim and cloth in Astra's colours (side A, side B)
//   shade-{0,1}.webp  the cloth only: grey shading map (RGB) + coverage (alpha). The app paints
//                     var(--cloth-a/b) through it with mix-blend-mode: hard-light, so the cloth colour is a
//                     CSS token pair (src/index.css) and needs no re-bake.
//   glow-{0,1}.webp   the gold contour glow behind the picked banner
//   seal.webp         the check seal on the fringe
//   emblem-{Q,R,B,N,P}.webp, laurel.webp   embroidered piece emblems (piece + laurel + glint)
//   mini-{Q,R,B,N,P}.webp                  small gold pieces for the composition rows
//   vs.webp                                the bronze VS medallion
// Run: node scripts/banner-art.mjs   (writes public/banners/geometry.json for the component's layout)
import sharp from "sharp";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const SRC = "design-lab/astra-banners/O1.svg";
const OUT = "public/banners/";
const K = 3; // pixels per mockup unit (the mockup is 390 wide, like a phone in CSS px)
mkdirSync(OUT, { recursive: true });

const svg = readFileSync(SRC, "utf8");
const defsEnd = svg.indexOf("</defs>");
const defs = svg.slice(svg.indexOf("<defs>") + 6, defsEnd);
const body = svg.slice(defsEnd);

/** The balanced <g …>…</g> element that starts at index i. */
function element(s, i) {
  const re = /<g[\s>]|<\/g>/g;
  re.lastIndex = i;
  let depth = 0;
  for (let m; (m = re.exec(s)); ) {
    depth += m[0] === "</g>" ? -1 : 1;
    if (depth === 0) return s.slice(i, m.index + 4);
  }
  throw new Error("unbalanced");
}
const groupWith = (s, needle) => {
  const at = s.indexOf(needle);
  return element(s, s.lastIndexOf("<g", at));
};
/** Inner part of a group (without its own opening and closing tag). */
const inner = (g) => g.slice(g.indexOf(">") + 1, -4);

const doc = (vb, content, extraDefs = "", k = K) =>
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${vb.join(" ")}" width="${vb[2] * k}" height="${vb[3] * k}" stroke-linejoin="round" stroke-linecap="round"><defs>${defs}${extraDefs}</defs>${content}</svg>`;

const render = (vb, content, extra, k = K) => sharp(Buffer.from(doc(vb, content, extra, k))).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const webp = async (name, raw, q = 82) => {
  const r = await sharp(raw.data, { raw: raw.info }).webp({ quality: q, alphaQuality: 90, effort: 6 }).toFile(OUT + name + ".webp");
  console.log(name, `${r.width}×${r.height}`, `${(r.size / 1024).toFixed(1)} KiB`);
};

// ---- the two banners ----------------------------------------------------------------------------
// Banner box in the group's own units (x = pole, y as in the mockup). Glow box is larger.
const ART = [-90, 136, 180, 300];
const GLOW = [-128, 118, 256, 352];
const geometry = { k: K, art: ART, glow: GLOW, cloth: {}, emblem: null, mini: null, seal: null };

for (const side of [0, 1]) {
  const army = groupWith(body, `id="army${side}"`);
  let g = inner(army);
  // live parts out: the pick glow and seal ("lit"), emblem, labels, stripe, the lozenge under the points
  const lit = [];
  for (let i; (i = g.indexOf('<g class="lit">')) >= 0; ) {
    const e = element(g, i);
    lit.push(e);
    g = g.replace(e, "");
  }
  const emblem = groupWith(g, 'xlink:href="#laurel"');
  const tail = g.indexOf(emblem);
  const after = g.slice(tail + emblem.length);
  // keep only the glint on the crossbar from what follows the emblem
  const star = after.match(/<use xlink:href="#star" transform="translate\(-?60 191\)[^>]*\/>/)?.[0] ?? "";
  g = g.slice(0, tail) + star;

  // 1) art in true colour
  const art = await render(ART, g);
  await webp(`art-${side}`, art);

  // 2) coverage of the cloth colour (cloth image + crossbar sleeves), respecting what is drawn on top:
  //    the same stack painted black, with the coloured parts white.
  const blk = '<filter id="blk"><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0"/></filter>';
  let m = g
    .replace(/(fill|stroke)="(?!none)[^"]*"/g, '$1="#000"')
    .replace(/<image [^>]*\/>/g, (t) => t.replace(/<image /, "<rect ").replace(/xlink:href="[^"]*"/, 'fill="#fff"'))
    .replace(/<use /g, '<use filter="url(#blk)" ');
  // the sleeves: rects that were filled with loop0/loop1
  const sleeves = [...g.matchAll(/<rect [^>]*fill="url\(#loop\d\)"[^>]*\/>/g)].map((x) => x[0]);
  let mi = 0;
  m = m.replace(/<rect [^>]*\/>/g, (t) => {
    const orig = t.replace('fill="#000"', "");
    return sleeves.some((s) => s.replace(/fill="[^"]*"/, "") === orig) && mi++ >= 0 ? t.replace('fill="#000"', 'fill="#fff"') : t;
  });
  // the clip path in the cloth's <clipPath> is drawn white: keep it as is (it isn't painted)
  const cov = await render(ART, m, blk);

  // 3) grey shading map: luminance of the true colour, scaled so the cloth's typical colour is 50 % grey
  const n = art.info.width * art.info.height;
  const lum = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
  const L = [];
  const rgb = [0, 0, 0];
  let wsum = 0;
  for (let p = 0; p < n; p++) {
    const a = cov.data[p * 4] / 255; // white = coloured part
    if (a > 0.95 && art.data[p * 4 + 3] > 250) {
      L.push(lum(art.data, p * 4));
      for (let c = 0; c < 3; c++) rgb[c] += art.data[p * 4 + c];
      wsum++;
    }
  }
  L.sort((x, y) => x - y);
  const Lc = L[Math.floor(L.length / 2)];
  // the token's default: the cloth pixel colour whose luminance is the median
  let best = 0;
  for (let p = 0, d = 1e9; p < n; p++) {
    if (cov.data[p * 4] < 250 || art.data[p * 4 + 3] < 250) continue;
    const dd = Math.abs(lum(art.data, p * 4) - Lc);
    if (dd < d) {
      d = dd;
      best = p;
    }
  }
  const hex = "#" + [0, 1, 2].map((c) => art.data[best * 4 + c].toString(16).padStart(2, "0")).join("");
  const lc = Lc / 255;
  const shade = Buffer.alloc(n * 4);
  for (let p = 0; p < n; p++) {
    const l = lum(art.data, p * 4) / 255;
    const s = l / lc; // shading relative to the base colour
    const gv = s <= 1 ? s / 2 : 0.5 + Math.min(0.5, (lc * (s - 1)) / (1 - lc) / 2);
    const v = Math.round(Math.max(0, Math.min(1, gv)) * 255);
    shade[p * 4] = shade[p * 4 + 1] = shade[p * 4 + 2] = v;
    shade[p * 4 + 3] = Math.round((cov.data[p * 4] / 255) * art.data[p * 4 + 3]);
  }
  await webp(`shade-${side}`, { data: shade, info: art.info }, 80);
  geometry.cloth[side] = { base: hex, mean: "#" + rgb.map((v) => Math.round(v / wsum).toString(16).padStart(2, "0")).join("") };

  // 4) pick glow (behind) and the seal
  const glowPart = lit[0];
  await webp(`glow-${side}`, await render(GLOW, glowPart, "", 1.5), 70);
  if (side === 0) {
    const seal = lit[1];
    const SEAL = [-20, 393, 40, 40];
    await webp("seal", await render(SEAL, seal));
    geometry.seal = SEAL;
  }
}

// ---- emblems ------------------------------------------------------------------------------------
// As in the mockup: laurel at the origin, the piece (100-unit drawing) at (-41 -42) scale .82, a glint.
const EMB = [-66, -56, 132, 104];
geometry.emblem = EMB;
for (const k of ["Q", "R", "B", "N", "P"])
  await webp(`emblem-${k}`, await render(EMB, `<use xlink:href="#laurel"/><use xlink:href="#${k}" transform="translate(-41 -42) scale(0.82)"/><use xlink:href="#star" transform="translate(10 -26) scale(0.66)"/>`));
await webp("laurel", await render(EMB, `<use xlink:href="#laurel"/>`));
const MINI = [4, 0, 92, 100];
geometry.mini = MINI;
for (const k of ["Q", "R", "B", "N", "P"]) {
  const r = await sharp(Buffer.from(doc(MINI, `<use xlink:href="#${k}"/>`, "", 0.5))).webp({ quality: 85, alphaQuality: 90, effort: 6 }).toFile(OUT + `mini-${k}.webp`);
  console.log(`mini-${k}`, `${r.width}×${r.height}`, `${(r.size / 1024).toFixed(1)} KiB`);
}

// the bronze VS medallion between the banners (its own coordinates: centre 0 0)
const vsAt = body.indexOf('<g transform="translate(195 300) scale(0.98)"');
// 84 units square: the medallion (54 units) plus room for its soft shadow to fade to nothing (no clipped edge)
const VS = [-42, -42, 84, 84];
geometry.vs = VS;
await webp("vs", await render(VS, inner(element(body, vsAt))));

writeFileSync(OUT + "geometry.json", JSON.stringify(geometry, null, 1) + "\n");
console.log(geometry.cloth);
