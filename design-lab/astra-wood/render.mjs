import {bar,glyph,palette,gradient} from '../astra-tabs/bar.mjs';
import sharp from 'sharp';
import {Chess} from 'chess.js';
import {fileURLToPath} from 'node:url';

process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const pub='../../public/';
const darkUI=palette('dark');
const isLegionUI=dir=>dir==='W4'||dir==='Dark';
const gridPath=dir=>dir==='W4'?'W4/board-1024.webp':dir+'/board.webp';
const cut=(x,y,w,h,d=6)=>`M${x+d},${y} h${w-2*d} l${d},${d} v${h-2*d} l-${d},${d} h-${w-2*d} l-${d},-${d} v-${h-2*d} Z`;
const shape=(p,c,s='none',w=1)=>`<path d="${p}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`;
const box=(x,y,w,h,f,s='none',b=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" stroke="${s}" stroke-width="${b}"/>`;
const dot=(x,y,r,f,s='none',b=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${b}"/>`;
const dia=(x,y,r,c='url(#gold)')=>shape(`M${x} ${y-r} l${r} ${r} -${r} ${r} -${r} -${r}Z`,c);
const cream='#fff1d9',gold='#f8d590',muted='#d4bea3',serif='Georgia',sans='Avenir Next,Arial,sans-serif';
const txt=(x,y,t,z,c=cream,w=600,f=sans,s=0,a='middle')=>`<text x="${x}" y="${y}" text-anchor="${a}" font-size="${z}" fill="${c}" font-weight="${w}" font-family="${f}" letter-spacing="${s}">${t}</text>`;
const grad=(id,list,dir='x2="0" y2="1"')=>`<linearGradient id="${id}" ${dir}>${list.split(' ').map((v,i,l)=>`<stop offset="${i/(l.length-1)}" stop-color="#${v}"/>`).join('')}</linearGradient>`;
const defs=(dir)=>{
const night=dir==='W2',green=dir==='W3',legion=isLegionUI(dir);
return `<defs>
${grad('gold','ffefad fff5c1 f0c677 ad631f e29e40 f9d882 bc8234')}
${grad('type','fff1bd fff7cc e6aa51 fff0ac c78937')}
${grad('wire','744720 e6b05a fff2a6 ca893d 8f531e ffc869 fff0a2 cc9139 815325','x2="1" y2=".1"')}
${grad('enamel','e45059 b31a35 911329 74091d 550717 790e20')}
${grad('blue','4672a7 204a7e 113463 0b2247 091d39 15375d')}
${legion?gradient('slab',darkUI['metal-plate']):grad('slab',green?'284a40 19352c 10251f 162f27':night?'313035 1c1b20 18171c 111116':'502f21 392117 301b13 22120e')}
${grad('top',legion?'2e0c12 120708':green?'1e3e35 091c16':night?'222126 0d0d12':'392218 1d100c')}
${legion?gradient('base',darkUI['metal-tabbar']):grad('base',green?'1b372f 06100d':night?'1d1d22 0a0a0d':'2e1c14 150c09')}
<radialGradient id="check" r="70.71%"><stop stop-color="#FF8972"/><stop offset=".63" stop-color="#D71D38"/><stop offset="1" stop-color="#AE0E27"/></radialGradient>
${legion?`${gradient('metalFrame',darkUI['metal-frame']).replace('x2="0"','x2="1"')}
<radialGradient id="bg" cx=".30" cy="0" r=".84" gradientTransform="scale(1 .4583)"><stop stop-color="#2E0C12"/><stop offset="1" stop-color="#120708"/></radialGradient>
<radialGradient id="bloom" cx=".5" cy=".46" r=".612" gradientTransform="translate(0 .46) scale(1 .4941) translate(0 -.46)"><stop stop-color="#40131B"/><stop offset="1" stop-color="#40131B" stop-opacity="0"/></radialGradient>`:`
<radialGradient id="bg" cx="34%" cy="25%" r="77%">
<stop stop-color="${green?'#20453a':night?'#29282c':'#462719'}"/><stop offset=".58" stop-color="${green?'#0f261f':night?'#111115':'#24140e'}"/><stop offset="1" stop-color="${green?'#071410':night?'#09090c':'#190f0b'}"/></radialGradient>`}
<linearGradient id="fade"><stop stop-color="#d9a454" stop-opacity="0"/><stop offset=".5" stop-color="#ffe5a4"/><stop offset="1" stop-color="#d9a454" stop-opacity="0"/></linearGradient>
<filter id="shadow" x="-60%" y="-60%" width="220%" height="220%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="1"/><feOffset dy="1"/><feComponentTransfer><feFuncA type="linear" slope=".4"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
</defs>`;}
const doc=(w,h,body,dir="W1",scale=2)=>Buffer.from(`<svg width="${w*scale}" height="${h*scale}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">${defs(dir)}${body}</svg>`);
const cache=new Map();
function img(buf,x,y,w,h=w,attr=''){
  return `<image x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" xlink:href="data:image/png;base64,${buf.toString('base64')}" ${attr}/>`
}
async function asset(path,x,y,w,h=w,outline=false,attr=''){
  const key=[path,w,h,outline].join('/'),size=Math.round(w*3);
  if(!cache.has(key)){
    let original=sharp(pub+path,{density:path.endsWith('svg')&&!path.includes('scutum')?360:72}).resize(size,Math.round(h*3),{fit:'fill'}).ensureAlpha();
    if(outline){
      const raw=await original.raw().toBuffer(),mask=Buffer.alloc(raw.length);
      for(let i=0;i<raw.length;i+=4){
        let a=0;
        for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++)a=Math.max(a,raw[i+3+4*(u+size*v)]||0);
        mask.set([255,244,213,a],i)
      }
      const cfg={raw:{width:size,height:size,channels:4}};
      original=sharp(mask,cfg).composite([{input:raw,...cfg}]);
    }
    cache.set(key,await original.png().toBuffer());
  }
  return img(cache.get(key),x,y,w,h,attr)
}
function piece(set,code,x,y,s,dark,dir){
  const outline=dark && (set==='vexilla'||(code[0]==='b'&&(set==='classic'||dir==='W4')));
  return asset('pieces/'+set+'/'+code+'.svg',x+.05*s,y+.05*s,s*.9,s*.9,outline,'filter="url(#shadow)"');
}
const mid=new Chess();
mid.loadPgn('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Na5 10. Bc2 c5 11. d4 Qc7 12. Nbd2 cxd4 13. cxd4 Nc6');
const selected='f3',targets=mid.moves({square:selected,verbose:true}).map(m=>m.to),last=mid.history({verbose:true}).at(-1);
function mark(type,d,s,dir){
 const ink='#062C43',ivory='#fff4cd',dotCol=d?ivory:ink,op=d?ink:ivory;
 switch(type){
 case 'last':return `<g opacity="${d?.62:.55}">${box(0,0,s,s,d?'#ffdd4f':'#ffb100')}</g>`+box(1,1,s-2,s-2,'none',d?'#fff3ac':'#713705',2);
 case 'selected':return `<g opacity=".84">${box(0,0,s,s,'#80ddf6')}</g>`;
 case 'corners':return [0,90,180,270].map(a=>`<path transform="rotate(${a} ${s/2} ${s/2})" d="M0 0h12v3H3v9H0Z" fill="${ink}"/>`).join('');
 case 'dot':return dot(s/2,s/2,.16*s+2,op)+dot(s/2,s/2,.16*s,dotCol);
 case 'capture':return dot(s/2,s/2,.48*s-1.5,'none',op,5)+dot(s/2,s/2,.48*s-1.5,'none',dotCol,3);
 case 'check':return box(0,0,s,s,'url(#check)')+box(1.5,1.5,s-3,s-3,'none',d?(['W3','W4'].includes(dir)?'#ffd1c5':'#ffc2b7'):'#87071b',3);
 default:return ''
 }
}
function engraved(x,y,t){
 return txt(x,y-.7,t,11,'#150800',700,serif)+txt(x,y+.6,t,11,'#110600',700,serif)+txt(x,y,t,11,'#ffe2a0',700,serif)
}
// Stretch the 48 px source rails independently of the corners, as in wood.css.
async function slicedFrame(){
 const parts=[],src=[0,48,1072,1120],dst=[0,32,720,752];
 for(let y=0;y<3;y++)for(let x=0;x<3;x++){
   if(x===1&&y===1)continue;
   const input=await sharp('W4/frame-1120.webp')
     .extract({left:src[x],top:src[y],width:src[x+1]-src[x],height:src[y+1]-src[y]})
     .resize(dst[x+1]-dst[x],dst[y+1]-dst[y],{fit:'fill'}).png().toBuffer();
   parts.push({input,left:dst[x],top:dst[y]});
 }
 return sharp({create:{width:752,height:752,channels:4,background:'#4D191D'}}).composite(parts).png().toBuffer();
}
async function board(dir,mode){
 const set=mode==='vexilla'||mode==='classic'?mode:'legion',game=mode==='midgame'?mid:new Chess();
 const flat=dir==='Dark',s=flat?44.5:43,left=flat?18:16,top=flat?2:16;
 let body='';
 if(flat){
   body+=box(0,0,376,376,'url(#metalFrame)',darkUI['gold-lo'])+box(17,1,358,358,darkUI['gold-line'],darkUI['gold-lo']);
 }else{
   if(!cache.has(dir)){
     const grid=await sharp(gridPath(dir)).resize(688).png().toBuffer();
     const frame=dir==='W4'?await slicedFrame():await sharp(dir+'/frame.webp').resize(752).png().toBuffer();
     cache.set(dir,img(frame,0,0,376)+img(grid,left,top,344));
   }
   body+=cache.get(dir);
 }
 for(let k=0;k<8;k++){
   const c=s*(k+.5),file='abcdefgh'[k];
   body+=flat?txt(9,top+c+5,8-k,14,darkUI['frame-fg'],700)+txt(left+c,372,file,14,darkUI['frame-fg'],700)
             :engraved(7.3,top+c+3.7,8-k)+engraved(left+c,372,file);
 }
 for(let row=0;row<8;row++)for(let col=0;col<8;col++){
   let dark=(row+col)%2,sq='abcdefgh'[col]+(8-row),p=game.get(sq);
   let sel=mode==='midgame'&&sq===selected;
   body+=`<g transform="translate(${left+s*col} ${top+s*row})">`;
   if(flat)body+=box(0,0,s,s,darkUI[dark?'board-dark':'board-light']);
   if(mode==='midgame'&&[last.from,last.to].includes(sq))body+=mark('last',dark,s);
   if(sel)body+=mark('selected',dark,s);
   if(mode!=='bare'&&p)body+=await piece(set,p.color+p.type.toUpperCase(),0,0,s,dark,dir);
   if(sel)body+=mark('corners',dark,s);
   if(mode==='midgame'&&targets.includes(sq))body+=mark(p?'capture':'dot',dark,s);
   body+='</g>';
 }
 return body
}
async function plate(y,red,set){
 let html=`<g transform="translate(0,${y})">`;
 html+=shape(cut(13,2,364,44,6),'#0007')+shape(cut(13,0,364,44,6),'url(#wire)')+shape(cut(14,1,362,42,5),red?'url(#enamel)':'url(#blue)')+shape(cut(16,3,358,38,4),'none','#ffe7b02d',.8);
 html+=shape('M20 1H67L61 39L44 47L26 39Z','#0d0708ab')+shape('M22 0H65V37L43.5 46L22 37Z','url(#gold)')+shape('M23.3 0H63.7V36L43.5 44L23.3 36Z',red?'#610d1b':'#0b1c3a')+box(21,0,45,3,'url(#gold)');
 html+=await asset('pieces/'+set+'/'+(red?'w':'b')+'K.svg',27,4,33,33,set!=='legion');
 html+=txt(77,28,red?'You':'Stockfish',18,'#fff3dc',700,serif,.1,'start');
 let sep=red?123:178;
 html+=dia(sep,23,2.3)+txt(sep+12,27,red?'White':'Level V',14,'#efe2d4',500,sans,0,'start');
 if(red)html+=shape(cut(267,10,97,24,3),'#47091999','#f2c97d',.8)+txt(316,26,'YOUR MOVE',10.5,'#fff0ba',700,sans,.8);
 else html+=await asset('difficulty/dial/step-09.svg',305,7,54,28);
 return html+'</g>'
}
function nav(){
 let h=box(0,768,390,76,'url(#base)')+box(195,768,97.5,76,'#d6a45212')+box(0,768,390,1,'url(#wire)')+box(196,767,96,3,'url(#fade)')+dia(244,768,3.5);
 const glyph=[
 'M0 9h23v2H0zM2 7V5L11.5 0 21 5v2ZM3 12h3v8H3zM10 12h3v8h-3zM17 12h3v8h-3zM1 21h21v2H1z',
 'M1 1l5 1 14 15-3 3L2 6ZM1 23l-1-2 6-6 2 2-5 6ZM21 1l-5 1-6 6 3 3 7-6ZM9 12l-3 3 2 2 3-3ZM2 14l8 8 1-2-8-8ZM21 14l-8 8-1-2 8-8ZM18 18l2-1 4 5-2 2Z',
 '',
 'M0 3Q6 2 11 6V23Q6 19 0 20ZM24 3Q18 2 13 6V23Q18 19 24 20Z'
 ];
 for(let j=0;j<4;j++){
   const x=48.75+97.5*j,c=j===2?gold:'#d9c5aa';
   h+=`<g transform="translate(${x-12},785)">`+shape(glyph[j],c)+'</g>'+txt(x,827,['Home','Battle','Play','Learn'][j],12.5,c,j===2?700:500);
 }
 return h
}
async function phone(dir,mode){
 const legion=isLegionUI(dir),gold=legion?darkUI['accent-text']:'#f8d590',cream=legion?darkUI.text:'#fff1d9';
 const green=dir==='W3',night=dir==='W2',live=mode==='midgame',pale=legion?darkUI.muted:green?'#b4ccbf':night?'#c6beb2':muted;
 let h=box(0,0,390,844,'url(#bg)')+(legion?box(0,0,390,844,'url(#bloom)'):'')+box(0,0,390,63,'url(#top)')+box(0,62,390,1,'url(#wire)');
 h+=(green||legion?glyph('menu',30,32,24,gold):shape('M19 25h22M19 32h22M19 39h16','none',gold,1.9))+await asset('brand/scutum.svg',85,11.5,35,40)+txt(128,39,'LEGIO CHESS',20,'url(#type)',700,serif,1,'start')+await asset('game/rank-5.webp',336,10,43);
 h+=box(15,88,104,.8,'url(#fade)')+box(271,88,104,.8,'url(#fade)')+dia(110,88.5,2.7)+dia(280,88.5,2.7)+txt(195,93,'LADDER MATCH',11.5,gold,700,sans,2.1);
 const set=['vexilla','classic'].includes(mode)?mode:'legion';
 h+=await plate(112,false,set);
 h+='<g filter="url(#soft)">'+box(8,174,374,376,'#000b')+'</g>';
 h+='<g transform="translate(7,169)">'+await board(dir,mode)+'</g>';
 h+=await plate(557,true,set);
 if(live){
   h+=txt(23,644,'11.',13,pale)+txt(66,644,'d4   Qc7',14)+txt(127,644,'12.',13,pale)+txt(185,644,'Nbd2   cxd4',14)+txt(253,644,'13.',13,pale)+txt(292,644,'cxd4',14)+shape(cut(320,624,50,27,3),'#e4b85723','#e4b85786',.8)+txt(345,643,'Nc6',14,gold,700)
 }else{
   h+=txt(195,645,'Starting position',16,pale,400,serif)+dia(116,640,2.5)+dia(274,640,2.5);
 }
 for(let i=0;i<3;i++){
   let x=15+i*123;
   h+=`<g opacity="${!live&&!i?.46:1}">`+shape(cut(x,674,114,52,5),'#0007')+shape(cut(x,671,114,52,5),'url(#wire)')+shape(cut(x+1,672,112,50,4),'url(#slab)')+shape(cut(x+3,674,108,46,3),'none','#ffe4aa25',.6)+await asset('icons/gold/'+['undo','hint','more'][i]+'.svg',x+23,685,24)+txt(x+73,702,['Undo','Hint','More'][i],14,cream,600)+'</g>';
 }
 if(green||legion)h+=box(0,768,390,76,'url(#base)')+img(await bar(legion?'dark':'greenwood',2),0,762,390,68);
 else h+=nav()+await asset('banners/mini-N.webp',228,781,32);
 const result=sharp(doc(390,844,h,dir)).png();
 if(dir==='Dark')return result.toBuffer();
 await result.toFile(dir+'/'+mode+'.png');
}
const variants=['W1','W2','W3','W4'];
if(!process.argv.includes('--sheets'))for(const dir of variants){
 if(process.argv[2] && process.argv[2]!==dir)continue;
 for(const mode of ['start','midgame','vexilla','classic'])await phone(dir,mode);
}

async function title(w,sub){
 return box(0,0,w,80,'url(#top)')+box(0,79,w,1,'url(#wire)')+
   await asset('brand/scutum.svg',w/2-123,12,47,54)+txt(w/2-64,47,'LEGIO CHESS',23,'url(#type)',700,serif,1,'start')+
   txt(31,45,sub,12,gold,700,sans,2,'start')+txt(w-31,45,'ASTRA   /   WOOD',12,gold,700,sans,2,'end');
}
const name=(i,x,y)=>txt(x,y,['Walnut &amp; Maple','Ebony &amp; Boxwood','Green-stained wood','Legion wood'][i],28,cream,700,serif);
const rule=(x,y,w,t)=>box(x-w/2,y,w*.28,.7,'url(#fade)')+box(x+w*.22,y,w*.28,.7,'url(#fade)')+txt(x,y+4,t,11,gold,700,sans,1.8);
async function backdrop(w,h,heading){
 return box(0,0,w,h,'url(#bg)')+box(576,0,576,h,'#0a0a0ebd')+box(1152,0,576,h,'#0c211b')+
   box(1728,0,576,h,'#210b10')+[576,1152,1728].map(x=>box(x-.5,79,1,h-79,'#97744075')).join('')+await title(w,heading);
}
async function sheet(){
 const w=576*variants.length,h=1312;
 let b=await backdrop(w,h,'TOURNAMENT BOARDS');
 for(const [i,dir] of variants.entries()){
   const x=i*576+30,c=x+258;
   b+=rule(c,110,222,dir)+name(i,c,152);
   // Resample the originals once for the enlarged comparison.
   const frame=await sharp(dir+'/frame.webp').resize(1032).png().toBuffer();
   const grid=await sharp(dir+'/board.webp').resize(944).png().toBuffer();
   b+=img(frame,x,176,516)+img(grid,x+22,198,472);
   for(let j=0;j<8;j++){
     let v=22+(j+.5)*59;
     b+=`<g transform="translate(${x},176) scale(1.37234)">`+engraved(7.3,v/1.37234+3.7,8-j)+engraved(v/1.37234,372,'abcdefgh'[j])+'</g>';
   }
   for(let j=0;j<2;j++){
     const xx=x+j*267;
     b+=rule(xx+124.5,726,249,j?'VEXILLA':'LEGION')+box(xx-1,748,251,541,'none','#856839',.75);
     const image=await sharp(dir+'/'+(j?'vexilla':'midgame')+'.png').resize(498,1078).png().toBuffer();
     b+=img(image,xx,749,249,539);
   }
 }
 await sharp(doc(w,h,b)).png().toFile('wood_sheet.png');
}
async function proof(){
 const w=576*variants.length,h=706;
 let b=await backdrop(w,h,'PIECES &amp; MOVE MARKERS');
 for(const [i,dir] of variants.entries()){
   const x=i*576+30,c=x+258;
   const start=b.length;
   b+=name(i,c,127);
   const grid=await sharp(gridPath(dir)).resize(688).png().toBuffer();
   for(let j=0;j<3;j++){
     let yy=176+j*123,set=['legion','vexilla','classic'][j];
     b+=rule(c,158+j*123,516,set.toUpperCase());
     for(let k=0;k<2;k++){
       let patch=await sharp(grid).extract({left:k*172,top:172*j,width:516,height:172}).png().toBuffer();
       b+=img(patch,x+258*k,yy,258,86)
     }
     for(let row=0;row<2;row++)for(let col=0;col<12;col++)b+=await piece(set,(col<6?'w':'b')+'KQRBNP'[col%6],x+43*col,yy+43*row,43,(row+col)%2,dir);
   }
   b+=rule(c,531,516,'MOVE MARKERS');
   for(let j=0;j<5;j++){
     const tx=x+j*107.5,ty=554,type=['last','selected','dot','capture','check'][j];
     let patch=await sharp(grid).extract({left:(j%4)*172,top:j<4?344:172,width:172,height:86}).png().toBuffer();
     b+=img(patch,tx,ty,86,43)+img(patch,tx,ty+43,86,43);
     for(let k=0;k<2;k++)for(let r=0;r<2;r++){
       let dark=k, code=['bN','wN',null,'bP','wK'][j];
       b+=`<g transform="translate(${tx+43*k} ${ty+43*r})">`;
       if(!r&&j!==3)b+=mark(type,dark,43,dir);
       if(code)b+=await piece('legion',code,0,0,43,dark,dir);
       if(j===1&&!r)b+=mark('corners',dark,43);
       if(j===3&&!r)b+=mark(type,dark,43,dir);
       b+='</g>';
     }
     b+=txt(tx+43,662,['Last move','Selected','Legal','Capture','Check'][j],13,cream,600);
   }
   if(dir==='W4')await legionProof(b.slice(start),x-30,grid);
 }
 b+=txt(w/2,692,'Upper row shows the active marker. Lower row shows the untreated square.',13,muted,500);
 await sharp(doc(w,h,b)).png().toFile('readability.png');
}
async function legionProof(column,offset,grid){
 const w=576,h=862;
 let b=box(0,0,w,h,'#210b10')+box(0,0,w,72,'url(#top)')+box(0,71,w,1,'url(#wire)')+
   txt(w/2,42,'W4   /   PIECES &amp; MOVE MARKERS',13,gold,700,sans,2)+
   `<g transform="translate(${-offset},-10)">${column}</g>`+
   txt(w/2,680,'Active markers above, untreated squares below.',13,muted,500)+
   rule(w/2,715,516,'DARK LEGION ON OXBLOOD');
 for(let i=0;i<6;i++){
   const patch=await sharp(grid).extract({left:86*(1+2*(i%4)),top:i<4?0:344,width:86,height:86}).png().toBuffer();
   for(let k=0;k<2;k++){
     const x=20+278*k+i*43;
     b+=img(patch,x,738,43)+await piece('legion','b'+'KQRBNP'[i],x,738,43,true,k?'W4':null);
   }
 }
 b+=txt(149,807,'Original SVG',14,cream)+txt(427,807,'With 0.7 px ivory edge',14,gold)+
   txt(w/2,838,'Same six squares at the 43 px Play size.',13,muted,500);
 await sharp(doc(w,h,b,'W4')).png().toFile('W4/readability.png');
}
async function comparison(){
 const w=852,h=950;
 let b=box(0,0,w,h,'#1c0b0e')+box(0,0,w,78,'url(#top)')+box(0,77,w,1,'url(#wire)');
 for(let j=0;j<2;j++){
   const x=24+j*414;
   b+=rule(x+195,21,324,j?'W4':'CURRENT')+
     txt(x+195,58,j?'Legion wood':'Dark',25,cream,700,serif)+box(x-1,90,392,846,'none','#977440');
 }
 // Composite at native 2×. The UI outside the frame is identical.
 await sharp(doc(w,h,b,'W4')).composite([
   {input:await phone('Dark','start'),left:48,top:182},
   {input:'W4/start.png',left:876,top:182}
 ]).png().toFile('W4/dark-vs-w4.png');
}
await sheet();
await proof();
await comparison();
