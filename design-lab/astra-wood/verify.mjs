import {fileURLToPath} from 'node:url';
import {readFileSync,statSync} from 'node:fs';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import postcss from 'postcss';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const lum=rgb=>rgb.map(c=>c/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
const ratio=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
const rgb=h=>h.slice(1).match(/../g).map(v=>parseInt(v,16));
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const fmt=a=>a.map(x=>x.toFixed(6)).join('   ');
for(const [dir,theme] of Object.entries({W1:'walnut',W2:'ebony',W3:'greenwood'})){
 const vars={};
 for(const css of [dir+'/theme.css','board.css'])postcss.parse(readFileSync(css,'utf8')).walkRules(rule=>{
   if(rule.selector.includes(`[data-theme="${theme}"]`))rule.walkDecls(d=>vars[d.prop]=d.value);
 });
 assert.equal(vars['--wood-grid'],`url("./${dir}/board.webp")`);
 assert.equal(vars['--wood-frame'],`url("./${dir}/frame.webp")`);
 const color=t=>rgb(vars['--'+t]);
 const overlay=t=>vars['--'+t].match(/[\d.]+/g).map(Number);
 for(const [name,w,h] of [['board.png',2048,2048],['board.webp',2048,2048],['frame.webp',2240,2240],...['start','midgame','vexilla','classic'].map(n=>[n+'.png',780,1688])]){
   const path=dir+'/'+name, size=statSync(path).size,m=await sharp(path).metadata();
   assert(m.width===w&&m.height===h);
   console.log(path,size);
   if(name==='board.webp')assert(size<400000);
   if(name==='frame.webp'){
     const alpha=await sharp(path).extractChannel('alpha').raw().toBuffer();
     for(let y=0;y<h;y++)for(let x=0;x<w;x++)assert.equal(alpha[x+y*w],Math.min(x,y,w-1-x,h-1-y)<96?255:0);
   }
 }
 // Trace the two-pixel stringing through all seven seams on both axes.
 const master=await sharp(dir+'/board.png').raw().toBuffer();
 for(let seam=256;seam<2048;seam+=256)for(let axis of [0,1]){
   for(const k of [seam-1,seam]){
     const red=j=>master[3*(axis?k+2048*j:j+2048*k)];
     let total=0;
     for(let j=0;j<2048;j++)total+=red(j);
     assert(total/2048<110);
   }
 }
 const av=[[],[]],seen=new Set();
 const pixels=await sharp(dir+'/board.webp').raw().toBuffer();
 for(let j=0;j<8;j++)for(let i=0;i<8;i++){
   let sum=[0,0,0];
   for(let y=3;y<253;y++)for(let x=3;x<253;x++){
     const idx=((256*j+y)*2048+i*256+x)*3;
     for(let c=0;c<3;c++)sum[c]+=pixels[idx+c];
   }
   let v=sum.map(c=>c/62500);
   assert((i+j)%2?lum(v)<.2:lum(v)>.4);
   av[(i+j)%2].push(v);seen.add(v.join());
 }
 assert.equal(seen.size,64);
 const L=av.map(a=>a.map(lum));
 assert(ratio(Math.min(...L[0]),Math.max(...L[1]))>=3);
 console.log('L light and dark, mean ratio, least separation',fmt([mean(L[0]),mean(L[1]),ratio(...L.map(mean)),ratio(Math.min(...L[0]),Math.max(...L[1]))]));
 for(let k=0;k<2;k++){
   const label=k?'dark':'light',dot=lum(color(k?'wood-ivory':'wood-ink')),bracket=lum(color('wood-ink')),alert=lum(color('wood-check-'+label)),last=lum(color('wood-last-'+label));
   const calc=av[k].map(v=>{
     function blend(t){let o=overlay(t);return lum(v.map((x,i)=>o[3]*o[i]+(1-o[3])*x))}
     let base=lum(v),l=blend('last-'+label),s=blend('board-selected');
     return [base,ratio(base,l),ratio(base,last),ratio(base,s),ratio(bracket,s),ratio(dot,base),ratio(alert,base),ratio(lum(rgb('#D71D38')),base)];
   });
   console.log(label,'base, last fill, keyline, selection fill, corner vs selection, dot, check keyline, check body');
   for(const row of calc)for(const col of [2,4,5,6])assert(row[col]>=3,dir+' '+label+' marker '+col);
   for(const f of [mean,a=>Math.min(...a)])console.log(fmt(calc[0].map((_,i)=>f(calc.map(r=>r[i])))));
 }
 console.log('rim vs dot',ratio(...['wood-ink','wood-ivory'].map(c=>lum(color(c)))));
}
for(const [file,h] of [['wood_sheet.png',2624],['readability.png',1412]]){
 const meta=await sharp(file).metadata();
 assert.equal(meta.width,3456);
 assert.equal(meta.height,h);
}
