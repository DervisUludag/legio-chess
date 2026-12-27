import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {bar, glyph, gradient, names, palette, raster, rect, text} from './bar.mjs';

process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const W=1290,H=932,cols=[36,450,864];
const cream='#fff2dc',gold='#eac589',muted='#ccb59e',serif='Georgia,serif';
const t=palette('dark');
const small=(x,y,s,c=gold,anchor='start')=>text(x,y,s,11,c,700,anchor,1.8);
const title=(x,y,s,size=22)=>text(x,y,s,size,cream,700,'start',0,serif);
const hair=(x,y,w)=>rect(x,y,w,1,'#6d4b32');
const layers=[];
const place=(input,x,y)=>layers.push({input,left:x*2,top:y*2});
let b=`<defs>
  <linearGradient id="head"><stop stop-color="#33171b"/><stop offset=".64" stop-color="#190f13"/><stop offset="1" stop-color="#291519"/></linearGradient>
  ${gradient('wire',t['gold-hairline'])}
  ${gradient('red',t['metal-enamel'])}
  ${gradient('gold',t['gold-fill'])}
</defs>`;
b+=rect(0,0,W,H,'#130f11')+rect(0,0,W,102,'url(#head)')+rect(0,100,W,2,'url(#wire)');
place(await sharp('../../public/brand/scutum.svg',{density:288}).resize(110,126,{fit:'contain',background:'#0000'}).png().toBuffer(),36,18);
b+=small(111,36,'LEGIO CHESS')+title(110,74,'Bottom navigation',33);
for(const [i,[v,s]] of [['390 × 62','TAB BAR'],['24 × 24','ICON GRID'],['1.75','STROKE'],['Round','CAPS &amp; JOINS']].entries()){
  const x=758+139*i;
  b+=rect(x-70,30,1,42,'#60432f')+text(x,49,v,21,cream,700,'middle',0,serif)+small(x,72,s,gold,'middle');
}
function heading(x,y,s,note) {
  return title(x,y,s)+small(x+390,y-1,note,gold,'end')+hair(x,y+14,390);
}
b+=heading(cols[0],146,'Dark','FLAT')+heading(cols[1],146,'Light','FLAT')+heading(cols[2],146,'Icon sizes','CSS PX');
for(const [i,id] of ['dark','light'].entries()){
  for(let active=0;active<4;active++){
    const x=cols[i],y=181+active*80;
    b+=rect(x-1,y-1,392,64,'#4e3729');
    place(await bar(id,active,false),x,y-6);
  }
}
// Show all three working sizes and a larger inspection sample of the gold finish.
const x=cols[2];
for(const [i,label] of ['FILE','22','24','26','GOLD · 44'].entries())
  b+=small(x+[12,144,198,252,339][i],188,label,muted,i?'middle':'start');
for(const [i,name] of names.entries()){
  const y=199+57*i;
  b+=rect(x,y,390,57,i%2?'#24191a':'#1e1517')+rect(x+288,y,102,57,'url(#red)');
  b+=text(x+12,y+34,name,15,cream,500,'start');
  for(const [k,size] of [22,24,26].entries())b+=glyph(name,x+144+54*k,y+28.5,size,t['accent-text']);
  b+=glyph(name,x+339,y+28.5,44,null);
}

b+=small(36,532,'METAL')+rect(110,527,870,1,'url(#wire)')+small(W-36,532,'GOLD ON ACTIVE ENAMEL',gold,'end');
for(const [i,id] of ['dark','light','steel','neon','emerald','ice','blossom','mint','lilac'].entries()){
  const x=cols[i%3],y=587+120*Math.floor(i/3);
  b+=title(x,y-19,id[0].toUpperCase()+id.slice(1),19);
  b+=rect(x-1,y-1,392,64,'#483629');
  place(await bar(id,[0,1,2,3,1,0,2,3,0][i]),x,y-6);
}
b+=rect(0,H-3,W,3,'url(#wire)');
await raster(W,H,b).composite(layers).png().toFile('tabs_sheet.png');
