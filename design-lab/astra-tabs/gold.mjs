// Reuse the Astra toolbar's enamel finish while keeping svg/ as the editable artwork.
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8').trim();
const root = read('../astra-icons/svg/hint.svg').split('\n')[0];
const defs = read('../astra-icons/gold/hint.svg').match(/  <defs>[\s\S]*?<\/defs>/)[0];
for (const id of ['tab-home', 'tab-battle', 'tab-play', 'tab-learn', 'menu']) {
  const source = read(`svg/${id}.svg`);
  assert(source.startsWith(root) && source.endsWith('</svg>'));
  const lines = source.split('\n').slice(1,-1);
  const paint = `url(#lc-${id}-gold)`;
  const shadow = lines.map(line => '  ' + line.replace('fill="currentColor" stroke="none"', 'stroke-width=".48" fill="#743610"'));
  const highlights = lines.filter(line => !line.includes('stroke="none"')).map(line => '  ' + line);
  const gold = [
    root.replace('currentColor',paint),
    defs.replace('lc-hint-gold',`lc-${id}-gold`),
    '  <g transform="translate(0 .38)" stroke="#743610" stroke-width="2.15">',
    ...shadow,
    '  </g>',
    ...lines.map(line => line.replaceAll('currentColor',paint)),
    '  <g transform="translate(-.12 -.48)" stroke="#fffbd2" stroke-width=".45" opacity=".86">',
    ...highlights,
    '  </g>',
    '</svg>', ''
  ].join('\n');
  writeFileSync(new URL(`gold/${id}.svg`, import.meta.url),gold);
}
