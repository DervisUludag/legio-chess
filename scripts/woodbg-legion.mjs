// Wood background texture for Legion wood: Astra's generator (design-lab/astra-woodbg/grain.mjs, concept A),
// unchanged except for the recipe list. Local arithmetic only (seeded noise, growth rings), no photos or inputs.
//   node scripts/woodbg-legion.mjs [out.webp]   (BASE / TINT env: base sRGB and per-channel grain tint)
// Continuous veneer cuts, derived from the growth-ring model in ../astra-wood/wood.mjs.
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('../design-lab/astra-woodbg/',import.meta.url)));
const {floor,sin,cos,sqrt,exp,max,min,round,tanh}=Math;
let seed=0xa18a75;
const random=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
const field=Float32Array.from({length:1024*1024},()=>2*random()-1);
const mix=(a,b,t)=>a+t*(b-a);
function n(x,y){
  const a=floor(x),b=floor(y),l=a&1023,r=(a+1)&1023,t=(b&1023)<<10,d=((b+1)&1023)<<10;
  x-=a;y-=b;x*=x*(3-2*x);y*=y*(3-2*y);
  return mix(mix(field[t+l],field[t+r],x),mix(field[d+l],field[d+r],x),y);
}
const bell=x=>exp(-x*x);
function marks(width,height){
  const wear=new Float32Array(width*height);
  // Abraded finish. A cut has a dark floor and a broken lip catching light.
  for(let j=0;j<3800;j++){
    const x=random()*width,y=random()*height,angle=(random()-.5)*(j%3?1.1:5.7),
      length=3+random()**5*108,dx=cos(angle),dy=sin(angle),strength=6+random()*23;
    for(let i=0;i<length;i+=.5){
      const f=sin(Math.PI*i/length)*strength*(.22+random()*.78);
      const a=round(x+i*dx),b=round(y+i*dy+.35*sin(i*.16));
      if(a>0&&a<width&&b>0&&b<height-2){
        wear[b*width+a]-=f*.54;wear[(b+1)*width+a]+=f*.45;
      }
    }
  }
  return wear;
}
async function make(path,base,tint,id){
  const aged=id===1,rail=id===2,ebony=id===3;
  const W=rail?1800:1200,H=rail?540:1920;
  seed=957899+id*3841;
  const wear=aged?marks(W,H):null,raw=Buffer.alloc(W*H*3);
  const k=26+random()*440;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const X=x/W,Y=y/H,idx=y*W+x;
    const u=(aged||rail?x:y)/520, v=(aged||rail?y:x)/520, a=u+k,b=v+2*k;
    const broad=n(a*.8,b*1.8),haze=n(a*1.4,b*4.3);
    let f=v+(ebony?.55:1)*(.045*broad+.017*haze+.006*n(a*4,b*7)+.002*n(a*9,b*18)+.0007*n(a*21,b*48));
    f+=rail?.022*u:aged?-.045*u:.024*u;
    const knot=aged?exp(-(((X-.28)/.17)**2+((Y-.807)/.057)**2)):0;
    f+=knot*.088;
    // A changing depth of cut creates arches. Pores and fibres follow the cut.
    const centre=aged?2.36:rail?.84:1.24;
    const depth=ebony?.05:rail?.116:.16+.067*sin(u*1.78+.9);
    let ring=(ebony?f:sqrt((f-centre)**2+depth*depth)+u*(aged?.084:.063))*(rail?15:ebony?19:aged?12:10);
    ring+=.35*n(ring*.61,k)+.17*n(a*.68,ring*.3)+.06*n(a*3,ring*1.5)+.014*n(a*14,ring*6);
    const d=ring-floor(ring);
    const annual=3.8*bell((d-.14)*4)-8.5*bell((d-.79)*7.6)-3*bell((d-.88)*25)+3.2*n(ring*2,k);
    const t=f+k;
    const ribbon=6*n(a*.6,t*11)+4*n(a*1.4,t*28)+3.7*n(a*2.7,t*61)+3*n(a*6,t*135);
    const pores=max(0,n(a*23,t*261)-.4)*26*(1-.45*cos(d*6.28));
    const grain=ribbon+annual*(.77+.48*n(a,ring))+3.8*broad+3*haze+5*n(a*9,t*234)+3*n(a*21,t*349)-pores;
    const satin=rail?6*bell((X-.4)*4):aged?0:7*bell((X+.64*Y-.78)*4.2)+2*n(a*5,b*2);
    let distress=0;
    if(aged){
      const stain=n(a*2,b*3)*6+n(a*5,b*7)*4+n(a*12,b*14)*4+n(a*36,b*42)*3;
      const pits=max(0,n(a*175,b*218)-.45)*max(0,n(a*12,b*12)+.58)*44;
      const cup=Math.hypot((X-.84)*W,(Y-.805)*H)+1.8*n(a*24,b*24);
      distress=stain+max(-24,min(24,wear[idx]))-pits-11*knot-15*bell((cup-175)/4)*max(0,.4+n(a*5,b*6));
    }
    const figure=(rail?1.55:aged?.97:ebony?.62:.81)*grain+distress+(random()+random()-1)*(aged?8:3);
    const value=(rail?33:aged?25:ebony?11:16)*tanh(figure/(rail?33:aged?25:ebony?11:16));
    for(let c=0;c<3;c++)raw[3*idx+c]=round(base[c]+tint[c]*value+satin);
  }
  let low=40,high=100,web,quality;
  while(low<=high){
    const q=(low+high)>>1;
    const test=await sharp(raw,{raw:{width:W,height:H,channels:3}}).webp({quality:q,effort:5,smartSubsample:true}).toBuffer();
    if(test.length<=93500){web=test;quality=q;low=q+1}else high=q-1;
  }
  if(!web||web.length<50000) throw Error('Check texture size '+path+' '+web?.length);
  writeFileSync(path,web); console.log(path,W,H,quality,web.length);
}
// Legion wood (added for the app): the A treatment (polished dark panel) in oxblood mahogany, written to
// public/wood/legionwood/bg.webp. The other three woods use Astra's delivered A WebPs unchanged.
const out = process.argv[2] ?? "../../public/wood/legionwood/bg.webp";
const base = (process.env.BASE ?? "50,17,19").split(",").map(Number);
const tint = (process.env.TINT ?? "1.4,0.8,0.76").split(",").map(Number);
await make(out, base, tint, 5);
