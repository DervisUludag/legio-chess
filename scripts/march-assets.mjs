// Signifer's March map assets. Chapter I (Astra, design-lab/astra-march/) → public/march/italia/:
// one seal per stop and state (Astra's locked / next / done seals with the stop's numeral; the boss seal locked,
// next = without the padlock, done = with the gold check), the walker poses, the mist and the unlock card.
// The base plate is re-encoded separately (WebP q 42, 780 × 2800 ≈ 286 KB):
//   ~/.venvs/hc-geo/bin/python -c "from PIL import Image; Image.open('design-lab/astra-march/italia-base.jpg').save('public/march/italia/base.webp', quality=42, method=6)"
//   node scripts/march-assets.mjs
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const SRC = "design-lab/astra-march/";
const OUT = "public/march/italia/";
mkdirSync(OUT, { recursive: true });
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
const read = (f) => readFileSync(SRC + f, "utf8");
// Astra's numeral sizes: 21 px for one or two letters, 16 for three, 14 for four (with their baselines)
const SIZE = { 1: [21, 8.35], 2: [21, 8.35], 3: [16, 6.6], 4: [14, 5.9] };
function numeral(svg, r) {
  const [fs, y] = SIZE[r.length];
  let k = 0;
  const out = svg.replace(/<text x="0" y="[\d.]+" (fill="[^"]+") font-family="Georgia,serif" letter-spacing="-0.6" font-size="\d+" font-weight="700" text-anchor="middle" >[IVX]+<\/text>/g, (_m, fill) => {
    const yy = k++ === 0 ? y : y - 1;
    return `<text x="0" y="${yy}" ${fill} font-family="Georgia,serif" letter-spacing="-0.6" font-size="${fs}" font-weight="700" text-anchor="middle" >${r}</text>`;
  });
  if (k !== 2) throw new Error(`numeral: ${k} texts replaced`);
  return out;
}
for (const state of ["locked", "next", "done"]) {
  const t = read(`stop-${state}.svg`);
  for (let n = 1; n <= 9; n++) writeFileSync(`${OUT}seal-${n}-${state}.svg`, numeral(t, ROMAN[n - 1]));
}
// the boss: Astra's seal is the locked fort; next drops the padlock badge; done puts the done seal's check there
const boss = read("stop-boss.svg");
const lockStart = boss.indexOf('<g transform="translate(0 23)');
const lockEnd = boss.indexOf('<g transform="translate(0 -25)');
if (lockStart < 0 || lockEnd < lockStart) throw new Error("boss: padlock badge not found");
const done = read("stop-done.svg");
const cs = done.indexOf('<g transform="translate(17 17)');
const ce = done.indexOf('<g transform="translate(-16 -18)', cs);
const check = done.slice(cs, ce).replace('translate(17 17)', 'translate(0 23)');
writeFileSync(`${OUT}seal-10-locked.svg`, boss);
writeFileSync(`${OUT}seal-10-next.svg`, boss.slice(0, lockStart) + boss.slice(lockEnd));
writeFileSync(`${OUT}seal-10-done.svg`, boss.slice(0, lockStart) + check + boss.slice(lockEnd));
for (let i = 0; i < 4; i++) copyFileSync(`${SRC}signifer-${i}.svg`, `${OUT}signifer-${i}.svg`);
copyFileSync(`${SRC}mist.webp`, `${OUT}mist.webp`);
copyFileSync(`${SRC}unlock.svg`, `${OUT}unlock.svg`);
// the route (stop centres, distances along the via) and the via path itself
copyFileSync(`${SRC}route.json`, `${OUT}route.json`);
const via = read("via.svg").match(/ d="([^"]+)"/)[1];
writeFileSync(`${OUT}via.json`, JSON.stringify({ d: via }));
console.log(`seals, walker, mist, unlock card and route → ${OUT}`);

// Chapter II (Astra, design-lab/astra-march/gallia/): her seals already carry XI–XX and the boss's next / done
// states; the walker and the mist are Italia's byte for byte; the unlock card opens III · Britannia. The base plate:
//   ~/.venvs/hc-geo/bin/python -c "from PIL import Image; Image.open('design-lab/astra-march/gallia/gallia-base.jpg').save('public/march/gallia/base.webp', quality=42, method=6)"
const G = `${SRC}gallia/`;
const GOUT = "public/march/gallia/";
mkdirSync(GOUT, { recursive: true });
for (const state of ["locked", "next", "done"]) for (let n = 1; n <= 10; n++) copyFileSync(`${G}seal-${n}-${state}.svg`, `${GOUT}seal-${n}-${state}.svg`);
for (const f of ["unlock.svg", "route.json", "via.json"]) copyFileSync(G + f, GOUT + f);
console.log(`Gallia seals, unlock card and route → ${GOUT}`);
