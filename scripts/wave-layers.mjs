// Banner wave v2 assets: Astra's layer set (design-lab/astra-banners-layers, dark/ textures; light/ is identical)
// cropped to each layer's bbox at 2× (+2 px gutter for filtering) and saved as small lossy WebPs, plus a manifest
// for src/lib/clothGL.ts (bbox, pivot, parent, z, the hem and the attachment line).
// Run: node scripts/wave-layers.mjs
import sharp from "sharp";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const SRC = "design-lab/astra-banners-layers/";
const OUT = "public/banners/wave/";
const K = 2; // texture pixels per layout unit
const GUTTER = 1; // layout units of transparent margin around each crop
const IDS = ["static", "tassel-top-left", "tassel-top-right", "fringe", "tassel-hem-left", "tassel-hem-right", "cloth-blank", "shading"];
const man = JSON.parse(readFileSync(SRC + "layers.json", "utf8"));
const out = { canvas: man.canvas, k: K, attachment: man.attachment, sides: {} };
let total = 0;
for (const side of ["red", "blue"]) {
  const s = man.sides[side];
  mkdirSync(OUT + side, { recursive: true });
  out.sides[side] = { appSide: s.appSide, hem: s.hem, layers: {} };
  for (const id of IDS) {
    const L = s.layers.find((l) => l.id === id);
    const [x, y, w, h] = L.bbox;
    const bx = Math.max(0, x - GUTTER), by = Math.max(0, y - GUTTER);
    const bw = Math.min(man.canvas[0] - bx, w + 2 * GUTTER), bh = Math.min(man.canvas[1] - by, h + 2 * GUTTER);
    const file = `${OUT}${side}/${id}.webp`;
    const r = await sharp(`${SRC}dark/${side}/${id}@${K}x.webp`)
      .extract({ left: bx * K, top: by * K, width: bw * K, height: bh * K })
      .webp(id === "shading" ? { quality: 80, alphaQuality: 80 } : { quality: 88, alphaQuality: 92, effort: 6 })
      .toFile(file);
    total += r.size;
    out.sides[side].layers[id] = { bbox: [bx, by, bw, bh], pivot: L.pivot, parent: L.parent, z: L.z };
  }
}
writeFileSync(OUT + "layers.json", JSON.stringify(out, null, 1) + "\n");
console.log(`wave layers: ${(total / 1024).toFixed(1)} KiB for both sides`);
