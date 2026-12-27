// 390 × 62 design proof. One standalone SVG per bar keeps paint servers local.
import {readFileSync} from 'node:fs';
import postcss from 'postcss';
import sharp from 'sharp';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const themes = postcss.parse(read('../../src/styles/theme.css'));
export function palette(id) {
  const result = {};
  const collect = rule => {
    if (rule.selectors.some(s => s === ':root' || s.endsWith(`[data-theme="${id}"]`)))
      rule.walkDecls(d => result[d.prop.slice(2)] = d.value);
  };
  themes.walkRules(collect);
  if (id === 'greenwood') postcss.parse(read('../astra-wood/W3/theme.css')).walkRules(collect);
  return result;
}

export const labels = ['Home','Battle','Play','Learn'];
export const names = labels.map(s => 'tab-'+s.toLowerCase()).concat('menu');
export function glyph(name, x, y, size, color) {
  const src = read(`${color ? 'svg' : 'gold'}/${name}.svg`);
  const svg = src.replace('width="24" height="24"',`x="${x-size/2}" y="${y-size/2}" width="${size}" height="${size}"`);
  return color ? svg.replaceAll('currentColor',color) : svg;
}

export function gradient(id,css) {
  const stops = [...css.matchAll(/(#[0-9a-f]{6})(?:\s+(\d+%))?/gi)];
  const dir = css.includes('(90deg') ? 'x2="1" y2="0"' : 'x2="0" y2="1"';
  return `<linearGradient id="${id}" ${dir}>` + stops.map(([,hex,at],i) =>
    `<stop offset="${at || i/(stops.length-1)}" stop-color="${hex}"/>`).join('') + '</linearGradient>';
}
export const rect = (x,y,w,h,c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
export function text(x,y,s,size,c,weight=600,anchor='middle',spacing=0,font='Arial,sans-serif') {
  return `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${font}" font-size="${size}" letter-spacing="${spacing}" font-weight="${weight}" fill="${c}">${s}</text>`;
}
export const raster = (w,h,body) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w*2}" height="${h*2}" viewBox="0 0 ${w} ${h}">${body}</svg>`));

export function bar(id,active,metal=true) {
  const t = palette(id);
  const flatInk = id==='light' ? t['accent-text'] : t['tab-gold'];
  // Keep the bronze bands legible against the brighter enamel ramps.
  const shade = {ice:.40,mint:.40,emerald:.38,neon:.33,lilac:.32}[id] ?? .25;
  let b = '<defs>'+['metal-tabbar','metal-hairline','metal-enamel','gold-fill','gold-rim']
    .map(key => gradient(key,t[key])).join('')+
    `<linearGradient id="shade" x2="0" y2="1">
      <stop offset=".35" stop-opacity="${shade}"/><stop offset=".65" stop-opacity=".12"/>
    </linearGradient></defs>`;
  b += rect(0,0,390,62,metal?'url(#metal-tabbar)':t.surface);
  b += rect(0,0,390,metal?4:1,metal?'url(#metal-hairline)':t.accent);
  for (const [i,label] of labels.entries()) {
    const x = 97.5*(i+.5), on = i===active;
    if (on && metal) {
      b += `<g transform="translate(${x} 0)">
        <path d="M-38 3H38V51L32 57H-32L-38 51Z" fill="url(#metal-enamel)"/>
        <path d="M-38 3H38V51L32 57H-32L-38 51Z" fill="url(#shade)" stroke="url(#gold-rim)" stroke-width="1.25"/>
        <path d="M-36 5V50L-31 55H31L36 50V5" fill="none" stroke="#fff5c6" stroke-opacity=".26" stroke-width=".75"/>
      </g>`;
    }
    if (on) b += `<path d="M${x} -4l6 6-6 6-6-6Z" fill="${metal?'url(#gold-fill)':t['tab-gold']}" stroke="${metal?t['gold-lo']:t.surface}"/>`;
    b += glyph(names[i],x,23,24,on?(metal?null:flatInk):t.muted);
    b += text(x,50,label,14,on?(metal?t['metal-enamel-fg']:flatInk):t.text,700);
  }
  // The diamond protrudes by four pixels above the top rail.
  return raster(390,68,`<g transform="translate(0 6)">${b}</g>`).png().toBuffer();
}
