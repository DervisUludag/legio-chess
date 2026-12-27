import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {bar,names,palette} from './bar.mjs';

process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const expected=names.map(n=>n+'.svg').sort();
const root=readFileSync('../astra-icons/svg/hint.svg','utf8').split('\n')[0];
for(const folder of ['svg','gold']){
  assert.deepEqual(readdirSync(folder).filter(f=>f.endsWith('.svg')).sort(),expected);
  for(const name of names){
    const src=readFileSync(`${folder}/${name}.svg`,'utf8');
    const paint='url(#lc-'+name+'-gold)';
    assert(src.startsWith(folder==='svg'?root:root.replace('currentColor',paint)));
    if(folder==='gold')assert(!src.includes('currentColor')&&src.includes(`id="lc-${name}-gold"`));
    // Rasterise with a margin to detect escaped strokes, including the lower bevel.
    for(const size of [22,24,26]){
      const padded=src.replace('viewBox="0 0 24 24"','viewBox="-2 -2 28 28"');
      const pixels=await sharp(Buffer.from(padded),{density:336}).resize(size*4+16).ensureAlpha().extractChannel(3).raw().toBuffer();
      const width=size*4+16;
      assert(pixels.includes(255));
      for(let i=0;i<pixels.length;i++)if(pixels[i]){
        const x=i%width,y=Math.floor(i/width);
        assert(Math.min(x,y,width-1-x,width-1-y)>=7,`${folder}/${name} clipped at ${size}px`);
      }
    }
  }
}
const hex = s=>s.slice(1).match(/../g).map(c=>parseInt(c,16));
const lum = rgb=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
  .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],.05);
function contrast(a,b){
  const r=lum(hex(a))/lum(b);
  return Math.max(r,1/r);
}
for(const id of ['dark','light','steel','neon','emerald','ice','blossom','mint','lilac']){
  const t=palette(id);
  // Read the actual backgrounds alongside the artwork at each height.
  const pixels=await sharp(await bar(id,0)).removeAlpha().raw().toBuffer();
  function least(x,y0,y1,ink){
    let min=Infinity;
    for(let y=2*(y0+6);y<2*(y1+6);y++){
      const p=3*(780*y+2*x);
      min=Math.min(min,contrast(ink,Array.from(pixels.subarray(p,p+3))));
    }
    return min;
  }
  const checks=[
    least(20,11,35,'#d49438'),least(118,11,35,t.muted),
    least(20,37,54,t['metal-enamel-fg']),least(118,37,54,t.text),
    contrast(id==='light'?t['accent-text']:t['tab-gold'],hex(t.surface)),
    contrast(t.text,hex(t.surface)),contrast(t.muted,hex(t.surface))
  ];
  console.log(id,checks.map(n=>n.toFixed(2)).join(' '));
  checks.forEach((n,i)=>assert(n>=([0,1,6].includes(i)?3:4.5),id+' contrast '+i));
}
const sheet=await sharp('tabs_sheet.png').metadata();
assert.equal(sheet.width,2580);
assert.equal(sheet.height,1864);
