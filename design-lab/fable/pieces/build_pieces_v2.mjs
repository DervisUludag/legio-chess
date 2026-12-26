// node design-lab/fable/pieces/build_pieces_v2.mjs  (from the app repo root)
// v2: new knight, wine-black enamel, richer shading; king finial options K1–K5 in pieces/kings/.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {DARK_M4,LIGHT_M4,STEEL_M4} from '../c5.mjs';
const dir=path.dirname(fileURLToPath(import.meta.url));
const bar=(x1,x2,y1,y2)=>{const r=(y2-y1)/2;return `M${x1+r} ${y1}H${x2-r}A${r} ${r} 0 0 1 ${x2-r} ${y2}H${x1+r}A${r} ${r} 0 0 1 ${x1+r} ${y1}Z`;};
const col=(x1,x2,y1,y2)=>[['sh',bar(x1+2,x2-2,y1+3.2,y2+3.4)],['p',bar(x1,x2,y1,y2)]];
const BASE=[['p','M20 93V88Q20 84 25 84H75Q80 84 80 88V93Z'],['p','M26 84Q26 79 32 79H68Q74 79 74 84Z'],['gl','M25 87.6H75',1.3]];
const leaf=(x,y,a)=>['e',x,y,4.6,2.1,a,'acc'];
const LAUREL=[leaf(37,49,-28),leaf(44,47.5,-14),leaf(56,47.5,14),leaf(63,49,28),leaf(40,44,-40),leaf(60,44,40)];
const star=(cx,cy,R,r,n=8)=>'M'+Array.from({length:n*2},(_,i)=>{const a=Math.PI*i/n-Math.PI/2,q=i%2?r:R;return (cx+q*Math.cos(a)).toFixed(1)+' '+(cy+q*Math.sin(a)).toFixed(1);}).join('L')+'Z';
// knight v2: one flowing outline, a separate mane with locks
const HEAD='M29 80C30 68 38 60 43 51C39 54 33 58 27 57C23 56.5 19 54 18.5 50C18 46 20 43 23 40C27 35 30 30 33 25L35 11.5C38 15 41 19 42 23C55 22 70 34 72 54C73 64 71 73 71 80Z';
const MANE='M42 22.5C56 20 73.5 33 75 55L70 63C70.5 57 68 52.5 64 50.5C67 46.5 65 41 61 40C63 36 60 31 55.5 31C56.5 27 52 24.5 46.5 25.5Z';
const CREST='M41.5 21C60 13 81 32 78 60L71.5 61C73 41 61 26 44 26.5Z';
const KN_D=[['f','M32 33.2Q35 30.4 38.2 33Q35 34.8 32 33.2Z'],['d',21.5,47,1.15],['l','M19.6 51.6Q24 53.6 28.2 51',1.5],['l','M40.5 40Q44.5 46 42.5 52',1.2],['l','M36.6 16.5L38.4 22',1.2]];
const KBODY=[['p','M38 58C40 67 35 73 29 80H71C65 73 60 67 62 58Z'],...col(30,70,52,60)];
const KHEAD=['p','M33 53L28 34C28 26 42 25 50 31C58 25 72 26 72 34L67 53Z'];
const FINIAL={
 K1:[KHEAD,['p',bar(44,56,24.5,29.5)],['c',50,14.5,9,'acc'],['hl',47,11.5,2.4,3.4]],
 K2:[['p','M31 47C29 29 39 20 50 20C61 20 71 29 69 47Z'],['l','M50 21V44M41 23C37 30 36.5 38 37.5 44M59 23C63 30 63.5 38 62.5 44',1.5],['p',bar(30,70,43,52),'acc'],['p',bar(46.5,53.5,15,21)],['c',50,10.5,5.2,'acc']],
 K3:[KHEAD,...LAUREL,['p',bar(45,55,25,29.5)],['c',50,19,6,'acc'],['hl',48,17,1.6,2.4]],
 K4:[KHEAD,['p','M47.6 17H52.4V30H47.6Z','acc'],['p','M50 21C44 12.5 36 9 27.5 10C33 12 36.5 15.5 38.5 20C43 17.5 47.5 20 50 25.5C52.5 20 57 17.5 61.5 20C63.5 15.5 67 12 72.5 10C64 9 56 12.5 50 21Z','acc'],['c',50,9.5,3.6,'acc']],
 K5:[KHEAD,['p','M47.8 22H52.2V30H47.8Z','acc'],['p',star(50,14,11.5,4.8),'acc'],['c',50,14,2.3]],
 K3L:[KHEAD,leaf(34.5,41,-58),leaf(65.5,41,58),leaf(33,35.5,-72),leaf(67,35.5,72),...LAUREL,['p',bar(45,55,25,29.5)],['c',50,19,6,'acc'],['hl',48,17,1.6,2.4]],
 K4L:[KHEAD,...LAUREL,['p','M47.6 17H52.4V30H47.6Z','acc'],['p',bar(41,59,25.5,29.5),'acc'],['p','M50 21C44 12.5 36 9 27.5 10C33 12 36.5 15.5 38.5 20C43 17.5 47.5 20 50 25.5C52.5 20 57 17.5 61.5 20C63.5 15.5 67 12 72.5 10C64 9 56 12.5 50 21Z','acc'],['c',50,9.5,3.6,'acc']],
 K1L:[KHEAD,...LAUREL,['p',bar(44,56,24.5,29.5)],['c',50,14.5,9,'acc'],['hl',47,11.5,2.4,3.4]]};
const king=f=>[...KBODY,...FINIAL[f],['hl',39.5,39,2.6,5]];
const Q1=[['p','M40 58C42 67 36 73 30 80H70C64 73 58 67 60 58Z'],...col(32,68,52,60),['p','M34 53L23 27L31 40L37 19L43.5 38L50 16L56.5 38L63 19L69 40L77 27L66 53Z'],
    ['c',23,25,3.7,'acc'],['c',37,17,3.7,'acc'],['c',50,13.5,3.7,'acc'],['c',63,17,3.7,'acc'],['c',77,25,3.7,'acc'],['hl',41.5,45,2.2,4.5]];
const P1={
 P:[['p','M44 47C45 60 37 68 31 80H69C63 68 55 60 56 47Z'],...col(35,65,43,51),['c',50,29,13.5],['hl',45,24,3.6,5.6]],
 R:[['p','M37 42L34 80H66L63 42Z'],...col(31,69,37,45),['p','M28 14H38V21H45V14H55V21H62V14H72V33Q72 37 68 37H32Q28 37 28 33Z'],['hl',35.5,28,2,5],['gl','M41 50L39.5 74',1.6]],
 B:[['p','M43 52C44 63 37 70 31 80H69C63 70 56 63 57 52Z'],...col(34,66,46,54),['p','M50 13C63 25 66 37 59 47H41C34 37 37 25 50 13Z'],['l','M55 24L47 36',3],['c',50,10,4.6],['hl',44.5,31,2.6,6.5]],
 Q:Q1,K:king('K1'),
 N:[['p',HEAD],['p',MANE],...KN_D]};
const P2={
 P:[P1.P[0],['sh',bar(39,61,46.2,53.4)],['p',bar(37,63,43,50)],['c',50,29,13.5],['hl',45,24,3.6,5.6],['p','M43 17Q50 8 57 17L57 21Q50 15 43 21Z'],['c',50,64,10.5],['c',50,64,3.2,'acc'],['l','M50 53.5V60.8M50 67.2V74.5M39.5 64H46.8M53.2 64H60.5',1.4]],
 R:[...P1.R.slice(0,5),['l','M44.5 80V69Q50 62 55.5 69V80',2],['l','M36 52H64M35.4 62H42M58 62H64.6M43 47V52M57 47V52M50 52V58',1.3],['l','M67 14V3',2.2],['p','M68.2 3.5L81 6.5L68.2 10.5Z','acc']],
 B:[...P1.B.slice(0,5),['hl',44.5,31,2.6,6.5],['s','M50 15C49 6 60 3 63 9C65 14 59 17 56 13',3.4]],
 Q:[...Q1.slice(0,4),['c',23,25,3],['c',37,17,3],['c',50,13.5,3],['c',63,17,3],['c',77,25,3],...LAUREL],
 K:king('K1L'),
 N:[['p',HEAD],['p',CREST],['l','M50 20L51.5 26M58.5 22L58.5 28.5M66 27.5L64.5 33.5M72 35L69 40M75.5 44.5L71.5 47.5M77 54L72 55',1.5],...KN_D,['l','M31 41.5Q37 45.5 43.5 42.5',1.5]]};
const GOLD=[['#FFF6C9',0],['#F4D15E',.4],['#C8981C',.6],['#E9C24A',.8],['#9A7410',1]];
const FIN={w:{stops:[['#8A939E',0],['#F3F5F7',.24],['#FFFFFF',.36],['#D3D9DF',.58],['#76818D',1]],out:'#1B1F25',sw:2.4,line:'#2A3038',hook:'#F3F5F7',hl:.7,gl:['#FFFFFF',.8],sh:.22},
           b:{stops:[['#070102',0],['#3E0C16',.22],['#7A2333',.33],['#240509',.56],['#040000',1]],out:'#EADCC2',sw:1.8,line:'#EADCC2',hook:'#5A1622',hl:.32,gl:['#EADCC2',.4],sh:.5}};
function svg(shapes,color,sy=1,gold=true){const F=FIN[color];
  const grad=(id,st,d)=>`<linearGradient id="${id}" x1="${d[0]}" y1="${d[1]}" x2="${d[2]}" y2="${d[3]}">${st.map(([c,o])=>`<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const body=`fill="url(#b)" stroke="${F.out}" stroke-width="${F.sw}" stroke-linejoin="round"`,acc=gold?`fill="url(#g)" stroke="#5A4206" stroke-width="1.3" stroke-linejoin="round"`:body;
  let o='',used=false;
  for(const s of [...BASE,...shapes]){const t=s[0];
    if(t==='p'){o+=`<path d="${s[1]}" ${s[2]==='acc'?(used=true,acc):body}/>`;}
    else if(t==='c'){o+=`<circle cx="${s[1]}" cy="${s[2]}" r="${s[3]}" ${s[4]==='acc'?(used=true,acc):body}/>`;}
    else if(t==='e'){used=true;o+=`<ellipse cx="${s[1]}" cy="${s[2]}" rx="${s[3]}" ry="${s[4]}" transform="rotate(${s[5]} ${s[1]} ${s[2]})" ${acc}/>`;}
    else if(t==='l')o+=`<path d="${s[1]}" fill="none" stroke="${F.line}" stroke-width="${s[2]}" stroke-linecap="round" stroke-linejoin="round"/>`;
    else if(t==='la')o+=`<path d="${s[1]}" fill="none" stroke="#5A4206" stroke-width="${s[2]}" stroke-linecap="round"/>`;
    else if(t==='lo')o+=`<path d="${s[1]}" fill="none" stroke="${F.line}" stroke-width="${s[2]}" opacity="${s[3]}" stroke-linecap="round"/>`;
    else if(t==='f')o+=`<path d="${s[1]}" fill="${F.line}"/>`;
    else if(t==='d')o+=`<circle cx="${s[1]}" cy="${s[2]}" r="${s[3]}" fill="${F.line}"/>`;
    else if(t==='sh')o+=`<path d="${s[1]}" fill="#000" opacity="${F.sh}"/>`;
    else if(t==='hl')o+=`<ellipse cx="${s[1]}" cy="${s[2]}" rx="${s[3]}" ry="${s[4]}" fill="#fff" opacity="${F.hl}" transform="rotate(-18 ${s[1]} ${s[2]})"/>`;
    else if(t==='gl')o+=`<path d="${s[1]}" fill="none" stroke="${F.gl[0]}" stroke-width="${s[2]}" opacity="${F.gl[1]}" stroke-linecap="round"/>`;
    else if(t==='s')o+=`<path d="${s[1]}" fill="none" stroke="${F.out}" stroke-width="${s[2]+F.sw*1.6}" stroke-linecap="round"/><path d="${s[1]}" fill="none" stroke="${F.hook}" stroke-width="${s[2]}" stroke-linecap="round"/>`;}
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>${grad('b',F.stops,[0,0,1,0])}${used&&gold?grad('g',GOLD,[0,0,0,1]):''}</defs><g transform="translate(50 93) scale(1.12 ${sy}) translate(-50 -93)">${o}</g></svg>`;}
const QS=.92; // the queen is 8 % shorter than the king so the king reads as the tallest piece
const sizes={};const w=(rel,s)=>{const f=path.join(dir,rel);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,s);sizes[rel]=Buffer.byteLength(s);};
for(const [sk,S] of [['P1_v2',P1],['P2_v2',P2]])for(const c of 'wb')for(const k of 'KQRBNP')w(`${sk}/${c}${k}.svg`,svg(S[k],c,k==='Q'?QS:1));
const KOPT=[['K1','Orb','P1'],['K2','Grand crown','P1'],['K3','Laurel + gold button','P1'],['K4','Eagle standard','P1'],['K5','Rosette','P1'],['K3L','K3 in P2 style','P2'],['K4L','K4 in P2 style','P2']];
const kfile=(k,c)=>`kings/${k.replace('L','_P2')}_${c}.svg`;
for(const [k] of KOPT)for(const c of 'wb')w(kfile(k,c),svg(king(k),c));
for(const c of 'wb'){w(`kings/Q_${c}.svg`,svg(P1.Q,c,QS));w(`kings/Q_P2_${c}.svg`,svg(P2.Q,c,QS));}
fs.writeFileSync(path.join(dir,'sizes_v2.json'),JSON.stringify(sizes,null,1));
// ---------- P2_final: Derviş's pick — K3 (laurel + gold button) in Legion style with a bigger orb; small-size polish ----------
const BAND_K=[['p',bar(30.5,69.5,44.5,51),'acc'],['la','M36.5 45.4L39.5 50.2M42.5 45.4L45.5 50.2M57.5 45.4L54.5 50.2M63.5 45.4L60.5 50.2',.9]];
const BAND_Q=[['p',bar(32.5,67.5,46,52),'acc'],['la','M38.5 46.8L41.2 51.2M44 46.8L46.7 51.2M56 46.8L53.3 51.2M61.5 46.8L58.8 51.2',.9]];
const PF={
 P:[P1.P[0],['sh',bar(39,61,46.2,53.4)],['p',bar(37,63,43,50)],['c',50,29,13.5],['hl',45,24,3.6,5.6],['p','M43 17Q50 8 57 17L57 21Q50 15 43 21Z'],['c',50,64.5,11.8],['lo','M42.3 64.5a7.7 7.7 0 1 0 15.4 0a7.7 7.7 0 1 0 -15.4 0',1.1,.7],['c',50,64.5,3.7,'acc']],
 R:[...P1.R.slice(0,5),['l','M44.5 80V69Q50 62 55.5 69V80',1.8],['lo','M36.2 53H63.8M35.3 65H43M57 65H64.7',1,.5],['l','M67 14V3',2.2],['p','M68.2 3.5L81 6.5L68.2 10.5Z','acc']],
 B:P2.B,
 Q:[...Q1.slice(0,4),['c',23,25,3],['c',37,17,3],['c',50,13.5,3],['c',63,17,3],['c',77,25,3],...BAND_Q],
 K:[...KBODY,KHEAD,...BAND_K,['p',bar(44,56,24.5,29.5)],['c',50,16.2,9.6,'acc'],['hl',46.8,13,2.6,3.7],['hl',39.5,38,2.6,4.6]],
 N:[['p',HEAD],['p',CREST],['lo','M50 20L51.5 26M58.5 22L58.5 28.5M66 27.5L64.5 33.5M72 35L69 40M75.5 44.5L71.5 47.5M77 54L72 55',1.3,.8],...KN_D,['l','M31 41.5Q37 45.5 43.5 42.5',1.5]]};
for(const c of 'wb')for(const k of 'KQRBNP')w(`P2_final/${c}${k}.svg`,svg(PF[k],c,k==='Q'?QS:1));
fs.writeFileSync(path.join(dir,'sizes_v2.json'),JSON.stringify(sizes,null,1));
// ---------- P2_final2: exactly "K3 in P2 style" from the kings sheet (separate laurel leaves), knob 1.6x; rest = P2 v2 ----------
const PF2={...P2,K:[...KBODY,KHEAD,leaf(34.5,41,-58),leaf(65.5,41,58),leaf(33,35.5,-72),leaf(67,35.5,72),...LAUREL,['p',bar(44,56,24.5,29.5)],['c',50,16.2,9.6,'acc'],['hl',46.8,13,2.6,3.7],['hl',39.5,39,2.6,5]]};
for(const c of 'wb')for(const k of 'KQRBNP')w(`P2_final2/${c}${k}.svg`,svg(PF2[k],c,k==='Q'?QS:1));
fs.writeFileSync(path.join(dir,'sizes_v2.json'),JSON.stringify(sizes,null,1));
// ---------- sheets ----------
const TH={Dark:DARK_M4,Steel:STEEL_M4,Light:LIGHT_M4};const u=rel=>pathToFileURL(path.join(dir,rel)).href;
const back='RNBQKBNR';const pos={};'abcdefgh'.split('').forEach((f,i)=>{pos[f+1]='w'+back[i];pos[f+2]='wP';pos[f+7]='bP';pos[f+8]='b'+back[i];});
const boardHtml=sk=>{let h='';for(let r=8;r>=1;r--)for(let c=0;c<8;c++){const sq='abcdefgh'[c]+r;h+=`<i class="${(c+r)%2?'d':'l'}">${pos[sq]?`<img src="${u(`${sk}/${pos[sq]}.svg`)}">`:''}</i>`;}return h;};
const pcss=T=>`*{box-sizing:border-box;margin:0;padding:0}body{width:608px;background:${T.metal.ground};font:600 14px Inter,-apple-system,Helvetica,sans-serif;color:${T.text};padding:16px}
.bw{position:relative;margin:0 auto;width:372px;height:374px;background:${T.metal.brushed},${T.metal.frame};box-shadow:inset 0 1px 0 rgba(255,255,255,.9),0 0 0 1px ${T.metal.rimLo},0 8px 22px rgba(0,0,0,.45);color:${T.frameFg}}
.bd{position:absolute;left:18px;top:2px;width:352px;height:352px;display:grid;grid-template-columns:repeat(8,44px);grid-template-rows:repeat(8,44px);box-shadow:0 0 0 1px ${T.gold.line},0 0 0 2px ${T.gold.lo}}
i{display:block;font-style:normal}i.l{background:${T.sqL}}i.d{background:${T.sqD}}i img{display:block;width:100%;height:100%}
.rk{position:absolute;left:1px;top:2px;width:17px;height:352px;display:grid;grid-template-rows:repeat(8,1fr)}.fi{position:absolute;left:18px;bottom:1px;width:352px;height:18px;display:grid;grid-template-columns:repeat(8,1fr)}
.rk b,.fi b{display:flex;align-items:center;justify-content:center;font-weight:700}.z{display:grid;grid-template-columns:repeat(6,96px);margin-top:16px}.z+.z{margin-top:0}.z i{height:96px}`;
const preview=(sk,T)=>`<!doctype html><meta charset="utf-8"><style>${pcss(T)}</style><div class="bw"><div class="rk">${[8,7,6,5,4,3,2,1].map(x=>`<b>${x}</b>`).join('')}</div><div class="bd">${boardHtml(sk)}</div><div class="fi">${'abcdefgh'.split('').map(x=>`<b>${x}</b>`).join('')}</div></div>
<div class="z">${'KQRBNP'.split('').map((k,i)=>`<i class="${i%2?'l':'d'}"><img src="${u(`${sk}/w${k}.svg`)}"></i>`).join('')}</div><div class="z">${'KQRBNP'.split('').map((k,i)=>`<i class="${i%2?'d':'l'}"><img src="${u(`${sk}/b${k}.svg`)}"></i>`).join('')}</div>`;
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const ctx=await browser.newContext({viewport:{width:608,height:620},deviceScaleFactor:2});const tmp=path.join(dir,'.tmp2.html');
const shot=async(html,file,wd)=>{fs.writeFileSync(tmp,html);const pg=await ctx.newPage();await pg.setViewportSize({width:wd,height:120});await pg.goto(pathToFileURL(tmp).href);await pg.waitForTimeout(300);await pg.screenshot({path:path.join(dir,file),fullPage:true});await pg.close();};
for(const sk of ['P1_v2','P2_v2'])for(const [tk,T] of Object.entries(TH))await shot(preview(sk,T),`${sk}/preview_${tk.toLowerCase()}.png`,608);
const head=`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#111;color:#eee;font:600 15px/1.3 -apple-system,Helvetica,sans-serif;padding:28px}h1{font-size:22px;margin:0 0 6px}h2{font-size:17px;margin:30px 0 10px}p{font-weight:400;color:#bbb;margin:0 0 14px}
.g{display:grid;gap:22px 28px}figure{margin:0}figcaption{padding:0 0 8px}.g img{width:608px;display:block;outline:1px solid #333}
.row{display:flex}.row i{display:block}.row img{display:block;width:100%;height:100%}.cap{display:flex;font-size:13px;font-weight:500;color:#ccc;margin:6px 0 2px}.cap span{text-align:center}.pair{margin-right:10px}</style>`;
const strip40=(seq,T)=>`<div style="display:inline-block;background:${T.bg};margin:0 18px 8px 0">${['w','b'].map(c=>`<div class="row">${seq(c).map((f,i)=>`<i style="width:40px;height:40px;background:${(i+(c==='b'?1:0))%2?T.sqD:T.sqL}"><img src="${u(f)}"></i>`).join('')}</div>`).join('')}</div>`;
// pieces v2 sheet
const allSeq=sk=>c=>'KQRBNP'.split('').map(k=>`${sk}/${c}${k}.svg`);
await shot(head+`<body style="width:1244px"><h1>Legio Chess — pieces v2: new knight, wine-black enamel, richer shading (king = K1 Orb for now)</h1><p>P1 Legio Staunton and P2 Legion on the Metal v4 boards, 44 px squares, with a 96 px zoom row. 40 px strip at the bottom.</p>
<div class="g" style="grid-template-columns:repeat(2,608px)">${Object.keys(TH).map(tk=>['P1_v2','P2_v2'].map(sk=>`<figure><figcaption>${sk.replace('_v2',' v2')} · ${tk}</figcaption><img src="${u(`${sk}/preview_${tk.toLowerCase()}.png`)}"></figure>`).join('')).join('')}</div>
<h2>40 px strip (true size) — Dark, Steel, Light squares</h2>${['P1_v2','P2_v2'].map(sk=>`<div><div class="cap">${sk.replace('_v2',' v2')}</div>${Object.values(TH).map(T=>strip40(allSeq(sk),T)).join('')}</div>`).join('')}</body>`,'pieces_v2_sheet.png',1300);
// kings sheet
const qf=(s,c)=>s==='P2'?`kings/Q_P2_${c}.svg`:`kings/Q_${c}.svg`;
const zoom=T=>['w','b'].map(c=>`<div class="row">${KOPT.map(([k,,s],j)=>`<div class="pair row"><i style="width:96px;height:96px;background:${c==='w'?T.sqD:T.sqL}"><img src="${u(kfile(k,c))}"></i><i style="width:96px;height:96px;background:${c==='w'?T.sqL:T.sqD}"><img src="${u(qf(s,c))}"></i></div>`).join('')}</div>`).join('');
const kseq=c=>KOPT.flatMap(([k,,s])=>[kfile(k,c),qf(s,c)]);
await shot(head+`<body style="width:1420px"><h1>Legio Chess — king finial options (queen beside each for comparison)</h1><p>K1–K5 in P1 style, then K3 and K4 in P2 style. Each pair is king + queen. 96 px zoom on each board, then the same pairs at 40 px.</p>
<div class="cap">${KOPT.map(([k,n])=>`<span style="width:202px">${k.replace('L',' · P2')} · ${n}</span>`).join('')}</div>
${Object.entries(TH).map(([tk,T])=>`<h2>${tk} board · 96 px</h2><div style="display:inline-block;background:${T.bg};padding:0">${zoom(T)}</div>`).join('')}
<h2>40 px strip (true size): K1 Q · K2 Q · K3 Q · K4 Q · K5 Q · K3-P2 Q · K4-P2 Q — Dark, Steel, Light squares</h2>${Object.values(TH).map(T=>strip40(kseq,T)).join('')}</body>`,'kings_sheet.png',1476);
await shot(head+`<body style="width:1900px;padding:16px">${Object.values(TH).map(T=>strip40(kseq,T)).join('')}</body>`,'kings/strip_40px.png',1932);
// final sheet
for(const [tk,T] of Object.entries(TH))await shot(preview('P2_final',T),`P2_final/preview_${tk.toLowerCase()}.png`,608);
await shot(head+`<body style="width:1880px"><h1>Legio Chess — final piece set: P2 Legion with the K3 king (laurel band + larger gold orb)</h1><p>Start position on the Metal v4 boards at 44 px squares, a 96 px zoom row, then every piece at 40 px (king beside queen).</p>
<div class="g" style="grid-template-columns:repeat(3,608px)">${['Dark','Light','Steel'].map(tk=>`<figure><figcaption>${tk}</figcaption><img src="${u(`P2_final/preview_${tk.toLowerCase()}.png`)}"></figure>`).join('')}</div>
<h2>40 px strip (true size): K Q R B N P — Dark, Light, Steel squares</h2>${['Dark','Light','Steel'].map(tk=>strip40(allSeq('P2_final'),TH[tk])).join('')}</body>`,'final_sheet.png',1936);
await shot(head+`<body style="width:900px;padding:16px">${['Dark','Light','Steel'].map(tk=>strip40(allSeq('P2_final'),TH[tk])).join('')}</body>`,'P2_final/strip_40px.png',932);
for(const [tk,T] of Object.entries(TH))await shot(preview('P2_final2',T),`P2_final2/preview_${tk.toLowerCase()}.png`,608);
await shot(head+`<body style="width:1880px"><h1>Legio Chess — final piece set v2: P2 Legion with the "K3 in P2 style" king (laurel leaves, gold orb 1.6×)</h1><p>Start position on the Metal v4 boards at 44 px squares, a 96 px zoom row, then every piece at 40 px (king beside queen).</p>
<div class="g" style="grid-template-columns:repeat(3,608px)">${['Dark','Light','Steel'].map(tk=>`<figure><figcaption>${tk}</figcaption><img src="${u(`P2_final2/preview_${tk.toLowerCase()}.png`)}"></figure>`).join('')}</div>
<h2>40 px strip (true size): K Q R B N P — Dark, Light, Steel squares</h2>${['Dark','Light','Steel'].map(tk=>strip40(allSeq('P2_final2'),TH[tk])).join('')}</body>`,'final2_sheet.png',1936);
await shot(head+`<body style="width:900px;padding:16px">${['Dark','Light','Steel'].map(tk=>strip40(allSeq('P2_final2'),TH[tk])).join('')}</body>`,'P2_final2/strip_40px.png',932);
fs.unlinkSync(tmp);await browser.close();console.log('done',Object.keys(sizes).length,'svgs');
