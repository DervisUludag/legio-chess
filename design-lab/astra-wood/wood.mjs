// Run with node wood.mjs from the directory containing this file.
import sharp from 'sharp';
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const sq=256,N=sq*8,B=96,F=N+2*B;
const {sin,cos,exp,sqrt,abs,min,max,floor,PI}=Math, tau=2*PI;
let seed;
function rnd(){ seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296 }
const mix=(a,b,t)=>a+(b-a)*t, sat=x=>max(0,min(1,x)), byte=x=>min(255,max(0,Math.round(x)));
seed=0xa18a75;
const table=Float32Array.from({length:1024*1024},()=>2*rnd()-1);
function noise(x,y){
  const a=floor(x),b=floor(y),l=a&1023,r=(a+1)&1023,t=(b&1023)<<10,d=((b+1)&1023)<<10;
  x-=a;y-=b;x*=x*(3-2*x);y*=y*(3-2*y);
  return mix(mix(table[t+l],table[t+r],x),mix(table[d+l],table[d+r],x),y)
}
const data=[
  [[231,202,161],[131,81,55],[76,38,23]],
  [[225,196,147],[67,53,46],[40,30,26]],
  [[239,220,185],[76,117,100],[28,62,51]],
  [[226,214,191],[144,66,72],[77,25,29]]
];
// u follows the fibres, v goes across them. A tangential slice crosses
// successively older annual rings as it approaches the pith.
function cut(w,kind){
  const pale=kind===0,rail=kind===2, ebony=w===1&&!pale,stained=w===2&&!pale,mahogany=w===3&&!pale;
  const a=700*rnd(),b=700*rnd(),q=rnd(),straight=rail||q<.62,
        theta=(rnd()-.5)*(rail?.056:.31)+(rail?0:tau*.25*(rnd()<.26?1:0)+(rnd()<.5?PI:0)),
        ca=cos(theta),sa=sin(theta),
        growth=(pale?10:ebony?8:6.5)*(.66+.87*rnd()),
        bow=straight?.02+.10*rnd():.51+.42*rnd(),
        centre=straight?1.4+rnd()*2:(rnd()-.5)*.85,
        tilt=(rnd()>.5?1:-1)*(straight?.05:.1+.13*rnd()),
        tone=(rnd()-.5)*(pale?9:ebony?10:stained?6:mahogany?8:13),warm=5*(rnd()-.5),
        strength=(.8+.35*rnd())*(pale?.71:ebony?.91:1),
        ripple=.3+rnd(),burl=rnd()>.80, bx=rnd()-.5,by=rnd()-.5,
        rgb=data[w][kind];
  return function(x,y,light,out,i){
    let u=x*ca+y*sa,v=y*ca-x*sa;
    let s=u+a,t=v+b;
    const cloud=noise(2.2*s,2*t), broad=noise(.94*s,4.1*t),
        curl=noise(3*s,6*t),fine=noise(8*s,13*t);
    let z=v+.052*cloud+.021*broad+.009*curl+.0032*fine+.0014*noise(18*s,30*t)+.00065*noise(46*s,60*t);
    if(burl)z+=.072*exp(-((u-bx)**2*22+(v-by)**2*64));
    const p=z-centre;
    let ring=(straight?z+bow*u*u*.39:sqrt(p*p*bow+.035)+u*tilt)+.017*noise(1.3*s,5*z+b);
    ring=ring*growth+b;
    ring+=.37*noise(ring*.56,a)+.09*noise(ring*1.46,b)+.027*noise(s*6,ring*3)+.012*noise(s*23,ring*6);
    const d=ring-floor(ring), annual=(d-.5)*7-13*exp(-((d-.86)**2)*87)-5*exp(-((d-.93)**2)*920)+6*exp(-((d-.105)**2)*38);
    const f=z+b;
    const strip=noise(s*.9,f*14)*10+noise(s*2.4,f*39)*7+noise(s*3.5,f*92)*5+noise(s*7,f*178)*4;
    const fibres=noise(s*13,f*253)*6+noise(s*26,f*341)*4+noise(s*60,t*226)*3;
    const figure=annual*(.77+.58*noise(s*1.3,ring*2)+.23*noise(s*6,f*42))+noise(ring*1.3,a)*6;
    const pore=max(0,(noise(s*19,f*176)-.47)*2.1)*(pale?12:ebony?24:34)*(.77-.35*cos(d*tau));
    const ray=max(0,noise(s*79+.6*curl,t*24)-.56)*max(0,1+noise(s*8,t*12))*(pale?14:9);
    const sheen=light+ripple*(noise(5*s,t*1.7)*2.4+curl*2.1)+ray+2.7*(rnd()+rnd()-1);
    const grade=strength*(strip+fibres+figure*(straight?1.18:1.63)+cloud*7+broad*7-pore);
    // Interlocked mahogany grain catches the light in alternating ribbons.
    // Let amber fibres show through the stain while the open pores stay burgundy.
    if(mahogany){
      const ribbon=sin(tau*(3.9*z+.22*broad+.1*cloud)+a)*(straight?7:3);
      const value=grade+ribbon+2*noise(s*.7,f*80);
      const amber=warm+3*broad+.21*value;
      out[i]=byte(rgb[0]+1.20*value+sheen+tone+amber);
      out[i+1]=byte(rgb[1]+.99*value+sheen+tone);
      out[i+2]=byte(rgb[2]+.87*value+sheen+tone-amber);
      return;
    }
    // The stain pools in the pores. Warm maple shows through the raised figure.
    if(stained){
      const wash=grade*.39+4*broad+warm;
      out[i]=byte(rgb[0]+grade+sheen+tone+wash);
      out[i+1]=byte(rgb[1]+grade+sheen+tone);
      out[i+2]=byte(rgb[2]+grade+sheen+tone-wash*.55);
      return;
    }
    out[i]=byte(rgb[0]+grade*(pale?.78:1.16)+sheen+tone+warm);
    out[i+1]=byte(rgb[1]+grade+sheen+tone);
    out[i+2]=byte(rgb[2]+grade*(pale?1.1:.82)+sheen+tone-warm);
  }
}
const raster=(img,size,channels)=>sharp(img,{raw:{width:size,height:size,channels}});
const glint=(x,y)=>exp(-((x-.29+.39*y)**2*7.3+(y-.08)**2*1.65));
async function board(w,dir){
  const pixels=Buffer.alloc(N*N*3);
  for(let row=0;row<8;row++)for(let file=0;file<8;file++){
    let dark=(row+file)%2;
    seed=(w+1)*2527919+(row*8+file)*97493;
    let surface=cut(w,dark);
    for(let j=0;j<sq;j++)for(let k=0;k<sq;k++){
      let x=file*sq+k,y=row*sq+j,i=(y*N+x)*3;
      let l=(dark?(w>=2?7:11):8)*glint(x/N,y/N)-4*y/N-1.6*x/N;
      surface((k+.5)/sq-.5,(j+.5)/sq-.5,l,pixels,i);
      // Flush hairline of stained pearwood, an adjacent thread of reflected light.
      let edge=min(k,j,255-k,255-j);
      const bevel=edge===1?(k===1||j===1?10:-6):0;
      if(edge<2) for(let h=0;h<3;h++) pixels[i+h]=byte(edge===0?mix(pixels[i+h],[44,23,12][h],dark?.44:.7):pixels[i+h]+bevel);
    }
  }
  await raster(pixels,N,3).png({compressionLevel:9}).toFile(dir+'/board.png');
  if(w===3){
    const encode={quality:85,effort:5,smartSubsample:true};
    await raster(pixels,N,3).resize(1024).webp(encode).toFile(dir+'/board-1024.webp');
    await raster(pixels,N,3).extract({left:0,top:0,width:1024,height:1024})
      .resize(128).webp(encode).toFile(dir+'/thumb.webp');
  }
  for(let quality=90;quality>=60;quality-=2){
    const web=await raster(pixels,N,3).webp({quality,effort:5,smartSubsample:true}).toBuffer();
    if(web.length<398000){writeFileSync(dir+'/board.webp',web); console.log(dir,quality,web.length);break}
  }
}
const gold=[[103,54,17],[177,116,45],[223,173,78],[255,231,157],[255,253,215]];
function brass(h){
  const p=sat(h)*3.999,i=floor(p);
  return gold[i].map((v,c)=>byte(mix(v,gold[i+1][c],p-i)))
}
async function frame(w,dir){
  let rails=Buffer.alloc(F*F*4);
  seed=(w+1)*773723;
  const cuts=[0,1,2,3].map(()=>cut(w,2));
  for(let y=0;y<F;y++)for(let x=0;x<F;x++){
    const rx=min(x,F-1-x),ry=min(y,F-1-y),t=min(rx,ry);
    if(t>=B)continue;
    const side=rx<ry?(x===rx?3:1):(y===ry?0:2),u=(side%2?y:x);
    const i=(y*F+x)*4;
    const shine=glint(x/F,y/F),top=side===0||side===3;
    const r=rx===ry?-23:abs(rx-ry)===1?8:0;
    const edge=t<12?[-37,-18,10,38,48,31,11,6,2,-10,-17,-6][t]:0;
    const inner=t>84?[5,12,15,5,-5,-10,-20,-24,-35,-38,-42][t-85]:0;
    cuts[side](u/340,t/235,shine*16+r+edge*(top?1:-.47)+inner*(top?1:-.32)+(top?1:-6),rails,i);
    rails[i+3]=255;
    if(t>=78&&t<=84 ||t===14||t===15){
      const s=(x+.68*y)/F;
      let h=.53+.17*sin(16*s+1.5)+.12*cos(s*35)+.12*shine+.03*(rnd()-.5);
      h+=t===14?-.16:t===15?.01:[-.62,.31,.18,.08,0,-.12,-.49][t-78];
      rails.set(brass(h),i);
    }
    const dx=rx-47.5,dy=ry-47.5,m=abs(dx)+abs(dy);
    if(m<=26){
      const value=m>23?.02:m>20?.87:m>17?.38:m>14?.16:.65+(-dx-dy)*.016-(dx>0?.21:0)+(dy<0?.1:-.12);
      rails.set(brass(value),i);
    }
  }
  await raster(rails,F,4).webp({quality:87,effort:5,smartSubsample:true}).toFile(dir+'/frame.webp')
  if(w===3){
    // Restore the hard alpha cut after filtering the rail grain at half size.
    const half=F/2,small=await raster(rails,F,4).resize(half).raw().toBuffer();
    for(let y=0;y<half;y++)for(let x=0;x<half;x++)
      small[4*(y*half+x)+3]=min(x,y,half-1-x,half-1-y)<B/2?255:0;
    await raster(small,half,4).webp({quality:85,effort:5,smartSubsample:true}).toFile(dir+'/frame-1120.webp');
  }
}
for(let w=0;w<data.length;w++){
  const dir='W'+(w+1);
  if(process.argv[2] && process.argv[2]!==dir)continue;
  await frame(w,dir);
  await board(w,dir);
}
