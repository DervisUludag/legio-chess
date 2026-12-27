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
async function checkPieces(L){
 // Median opaque pixel per piece at 90% of 43 CSS px, 2×. Compare with the
 // two square groups before any extra CSS rim. This is a body proxy only.
 for(const set of ['legion','vexilla','classic'])for(const side of ['w','b']){
   const body=[];
   for(const type of 'KQRBNP'){
     const buf=await sharp('../../public/pieces/'+set+'/'+side+type+'.svg',{density:360})
       .resize(77).ensureAlpha().raw().toBuffer();
     const samples=[];
     for(let i=0;i<buf.length;i+=4)if(buf[i+3]===255)samples.push(lum([...buf.subarray(i,i+3)]));
     assert(samples.length);
     body.push(samples.sort((a,b)=>a-b)[Math.floor(samples.length/2)]);
   }
   console.log(set,side,'body vs mean light/dark, worst light/dark',fmt([
     ...L.map(a=>ratio(mean(body),mean(a))),
     ...L.map(a=>Math.min(...a.flatMap(y=>body.map(p=>ratio(y,p)))))
   ]));
 }
 for(const h of ['#1B1F25','#EADCC2','#FFF4D5']){
   const least=L.map(a=>Math.min(...a.map(y=>ratio(lum(rgb(h)),y))));
   console.log(h,'least edge vs light/dark',fmt(least));
   assert(least[h==='#1B1F25'?0:1]>=3);
 }
}
async function checkExports(){
 const reference=await sharp('W4/board.png').extract({left:0,top:0,width:1024,height:1024}).resize(128).raw().toBuffer();
 const thumb=await sharp('W4/thumb.webp').raw().toBuffer();
 const error=thumb.reduce((s,v,i)=>s+Math.abs(v-reference[i]),0)/thumb.length;
 console.log('thumbnail mean absolute channel error',error);
 assert(error<6);
 // The controls and player plates must match exactly in the two Play views.
 for(const [y,height] of [[0,336],[1092,596]]){
   const strips=await Promise.all([48,876].map(left=>sharp('W4/dark-vs-w4.png')
     .extract({left,top:182+y,width:780,height}).raw().toBuffer()));
   assert(strips[0].equals(strips[1]));
 }
}
// Each file and rank must switch colour at every eighth. Skip the single
// dark thread on each side of a seam and sample parallel lines just inside.
function checkSeams(pixels,side){
 const width=8*side;
 for(let edge=1;edge<8;edge++)for(let cell=0;cell<8;cell++)for(const vertical of [true,false]){
   function green(offset){
     const pos=edge*side+offset;
     let sum=0;
     for(let j=cell*side+4;j<(cell+1)*side-4;j++)
       sum+=pixels[3*(vertical?pos+width*j:j+width*pos)+1];
     return sum/(side-8);
   }
   assert((green(1)-green(-2))*((cell+edge)%2?-1:1)>100);
 }
}
async function checkRail(color){
 const data=await sharp('W4/frame-1120.webp').extract({left:0,top:48,width:48,height:1024}).resize(32,688,{fit:'fill'}).removeAlpha().raw().toBuffer();
 const base=await sharp('W4/frame-1120.webp').extract({left:48,top:1072,width:1024,height:48}).resize(688,32,{fit:'fill'}).removeAlpha().raw().toBuffer();
 const ratios=[];
 for(let i=0;i<8;i++)for(const rank of [true,false]){
   const sum=[0,0,0];
   for(let j=0;j<22;j++)for(let k=0;k<18;k++){
     const offset=rank?(i*86+32+j)*32+6+k:(6+j)*688+i*86+34+k;
     for(let c=0;c<3;c++)sum[c]+=(rank?data:base)[offset*3+c];
   }
   ratios.push(ratio(lum(color),lum(sum.map(v=>v/(22*18)))));
 }
 console.log('least coordinate vs rail patch',Math.min(...ratios));
 assert(Math.min(...ratios)>=4.5);
}
for(const [dir,theme] of Object.entries({W1:'walnut',W2:'ebony',W3:'greenwood',W4:'legionwood'})){
 const vars={};
 const w4=dir==='W4';
 for(const css of [dir+'/theme.css','board.css']){
  postcss.parse(readFileSync(css,'utf8')).walkRules(rule=>{
   if(rule.selector.includes(`[data-theme="${theme}"]`))rule.walkDecls(d=>vars[d.prop]=d.value);
  });
  if(w4&&css!=='board.css')for(const [key,file] of Object.entries({grid:'board-1024',frame:'frame-1120',thumb:'thumb'}))
    assert.equal(vars['--wood-'+key],`url("./${file}.webp")`);
 }
 assert.equal(vars['--wood-grid'],`url("./${dir}/board.webp")`);
 assert.equal(vars['--wood-frame'],`url("./${dir}/frame.webp")`);
 const color=t=>rgb(vars['--'+t]);
 const overlay=t=>vars['--'+t].match(/[\d.]+/g).map(Number);
 const extras=w4?[['board-1024.webp',1024,1024],['frame-1120.webp',1120,1120],['thumb.webp',128,128],
   ['readability.png',1152,1724],['dark-vs-w4.png',1704,1900]]:[];
 for(const [name,w,h] of [['board.png',2048,2048],['board.webp',2048,2048],['frame.webp',2240,2240],...extras,...['start','midgame','vexilla','classic'].map(n=>[n+'.png',780,1688])]){
   const path=dir+'/'+name, size=statSync(path).size,m=await sharp(path).metadata();
   assert(m.width===w&&m.height===h);
   console.log(path,size);
   if(name==='board.webp')assert(size<400000);
   if(name.startsWith('frame')){
     const alpha=await sharp(path).extractChannel('alpha').raw().toBuffer();
     const slice=w===2240?96:48;
     for(let y=0;y<h;y++)for(let x=0;x<w;x++)assert.equal(alpha[x+y*w],Math.min(x,y,w-1-x,h-1-y)<slice?255:0);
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
 if(w4){
   await checkExports();
   await checkRail(color('frame-fg'));
 }
 for(const file of w4?['board.webp','board-1024.webp']:['board.webp']){
   console.log(dir,file);
   const av=[[],[]],seen=new Set();
   const {data:pixels,info:{width}}=await sharp(dir+'/'+file).raw().toBuffer({resolveWithObject:true});
   const side=width/8;
   if(w4)checkSeams(pixels,side);
   for(let j=0;j<8;j++)for(let i=0;i<8;i++){
     let sum=[0,0,0];
     for(let y=3;y<side-3;y++)for(let x=3;x<side-3;x++){
       const idx=((side*j+y)*width+i*side+x)*3;
       for(let c=0;c<3;c++)sum[c]+=pixels[idx+c];
     }
     let v=sum.map(c=>c/(side-6)**2);
     assert((i+j)%2?lum(v)<.2:lum(v)>.4);
     av[(i+j)%2].push(v);seen.add(v.join());
   }
   assert.equal(seen.size,64);
   const L=av.map(a=>a.map(lum));
   if(w4){
     for(const [k,key] of ['board-light','board-dark'].entries()){
       const channels=[0,1,2].map(i=>mean(av[k].map(v=>v[i])));
       console.log(key,fmt(channels));
       assert.deepEqual(channels.map(Math.round),color(key));
     }
     if(side===128)await checkPieces(L);
   }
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
}
for(const [file,h] of [['wood_sheet.png',2624],['readability.png',1412]]){
 const meta=await sharp(file).metadata();
 assert.equal(meta.width,4608);
 assert.equal(meta.height,h);
}
