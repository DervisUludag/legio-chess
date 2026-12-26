// node design-lab/fable/pieces/build_pieces.mjs  (from the app repo root)
// Three original piece sets drawn from primitives on a 100×100 grid: P1 Legio Staunton, P2 Legion, P3 Statues.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {DARK_M4,LIGHT_M4,STEEL_M4} from '../c5.mjs';
const dir=path.dirname(fileURLToPath(import.meta.url));
const bar=(x1,x2,y1,y2)=>{const r=(y2-y1)/2;return `M${x1+r} ${y1}H${x2-r}A${r} ${r} 0 0 1 ${x2-r} ${y2}H${x1+r}A${r} ${r} 0 0 1 ${x1+r} ${y1}Z`;};
const BASE=[['p','M20 93V88Q20 84 25 84H75Q80 84 80 88V93Z'],['p','M26 84Q26 79 32 79H68Q74 79 74 84Z']];
const HEAVY=[['p','M13 97V92Q13 88 18 88H82Q87 88 87 92V97Z'],['p','M21 88Q21 82 28 82H72Q79 82 79 88Z']];
const leaf=(x,y,a)=>['e',x,y,4.6,2.1,a,'acc'];
const LAUREL=[leaf(37,49,-28),leaf(44,47.5,-14),leaf(56,47.5,14),leaf(63,49,28),leaf(40,44,-40),leaf(60,44,40)];
const KN='M30 80C30 66 40 58 44 50C40 52 34 56 28 54C24 53 20 50 20 46C20 42 24 38 28 34L36 22L38 11L45 20C59 20 72 34 72 56C72 66 70 74 70 80Z';
const KN_D=[['d',35.5,33,2.3],['d',23,46.5,1.2],['l','M21.5 50.5Q25 52.5 29 50.5',1.6],['l','M47 25C58 29 64 42 64 62',1.8]];
const P={
 P:[['p','M44 47C45 60 37 68 31 80H69C63 68 55 60 56 47Z'],['p',bar(35,65,43,51)],['c',50,29,13.5]],
 R:[['p','M37 42L34 80H66L63 42Z'],['p',bar(31,69,37,45)],['p','M28 14H38V21H45V14H55V21H62V14H72V33Q72 37 68 37H32Q28 37 28 33Z']],
 B:[['p','M43 52C44 63 37 70 31 80H69C63 70 56 63 57 52Z'],['p',bar(34,66,46,54)],['p','M50 13C63 25 66 37 59 47H41C34 37 37 25 50 13Z'],['l','M55 24L47 36',3],['c',50,10,4.6]],
 Q:[['p','M40 58C42 67 36 73 30 80H70C64 73 58 67 60 58Z'],['p',bar(32,68,52,60)],['p','M34 53L23 27L31 40L37 19L43.5 38L50 16L56.5 38L63 19L69 40L77 27L66 53Z'],
    ['c',23,25,3.7,'acc'],['c',37,17,3.7,'acc'],['c',50,13.5,3.7,'acc'],['c',63,17,3.7,'acc'],['c',77,25,3.7,'acc']],
 K:[['p','M39 58C41 67 36 73 30 80H70C64 73 59 67 61 58Z'],['p',bar(31,69,52,60)],['p','M33 53L28 34C28 26 42 25 50 31C58 25 72 26 72 34L67 53Z'],['p','M47 4H53V10H59V16H53V28H47V16H41V10H47Z','acc']],
 N:[['p',KN],...KN_D]};
// P2 "Legion": Roman touches on the same silhouettes
const P2={
 P:[['p','M44 47C45 60 37 68 31 80H69C63 68 55 60 56 47Z'],['p',bar(37,63,43,50)],['c',50,29,13.5],['p','M43 17Q50 8 57 17L57 21Q50 15 43 21Z'],['c',50,64,10.5],['c',50,64,3.2,'acc'],['l','M50 53.5V60.8M50 67.2V74.5M39.5 64H46.8M53.2 64H60.5',1.4]],
 R:[...P.R,['l','M44.5 80V69Q50 62 55.5 69V80',2],['l','M36 52H64M35.4 62H42M58 62H64.6M43 47V52M57 47V52M50 52V58',1.3],['l','M67 14V3',2.2],['p','M68.2 3.5L81 6.5L68.2 10.5Z','acc']],
 B:[P.B[0],P.B[1],P.B[2],P.B[3],['s','M50 15C49 6 60 3 63 9C65 14 59 17 56 13',3.4]],
 Q:[P.Q[0],P.Q[1],P.Q[2],['c',23,25,3,],['c',37,17,3],['c',50,13.5,3],['c',63,17,3],['c',77,25,3],...LAUREL],
 K:[P.K[0],P.K[1],P.K[2],P.K[3],...LAUREL],
 N:[['p',KN],['p','M43 18C62 12 80 32 77 60L70.5 60C72 40 60 25 45 24Z'],['l','M52 18.5L53 24.5M60 21L59.5 27.5M67 26.5L65 32.5M72.5 34.5L69.5 39M75.5 44L71.5 47M76.5 53L71.5 54',1.5],...KN_D.slice(0,3),['l','M33 41Q38 45 44 42',1.5]]};
const GOLD=[['#FFF6C9',0],['#F4D15E',.4],['#B8860F',1]];
const FIN={
 metal:{w:{stops:[['#9099A3',0],['#F3F5F7',.25],['#FFFFFF',.38],['#D3D9DF',.6],['#808B97',1]],dir:'0 0 1 0',out:'#1B1F25',sw:2.4,line:'#2A3038',hook:'#F3F5F7'},
        b:{stops:[['#140406',0],['#6E1A28',.25],['#9E3345',.36],['#3A0D14',.6],['#0E0203',1]],dir:'0 0 1 0',out:'#EADCC2',sw:1.8,line:'#EADCC2',hook:'#7A1F2E'}},
 statue:{w:{stops:[['#FFFFFF',0],['#D9DFE5',.3],['#8E99A5',.62],['#4F5861',1]],dir:'0 0 1 1',out:'#22272E',sw:2,line:'#22272E',hook:'#D9DFE5'},
         b:{stops:[['#F3DCA8',0],['#B98B4F',.28],['#6E4B22',.62],['#2E1E0F',1]],dir:'0 0 1 1',out:'#1A1006',sw:2,line:'#1A1006',hook:'#B98B4F'}}};
const SETS={P1:{name:'Legio Staunton',shapes:P,fin:'metal',base:BASE,goldOn:['K','Q']},
            P2:{name:'Legion',shapes:P2,fin:'metal',base:BASE,goldOn:['K','Q','R','P']},
            P3:{name:'Statues',shapes:P,fin:'statue',base:HEAVY,goldOn:[],statue:true}};
const n=v=>+(+v).toFixed(2);
function svg(setKey,color,k){const S=SETS[setKey],F=FIN[S.fin][color];const [x1,y1,x2,y2]=F.dir.split(' ');const gold=S.goldOn.includes(k);
  const grad=(id,st,d=[x1,y1,x2,y2])=>`<linearGradient id="${id}" x1="${d[0]}" y1="${d[1]}" x2="${d[2]}" y2="${d[3]}">${st.map(([c,o])=>`<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const body=`fill="url(#b)" stroke="${F.out}" stroke-width="${F.sw}" stroke-linejoin="round"`,acc=gold?`fill="url(#g)" stroke="#5A4206" stroke-width="1.3" stroke-linejoin="round"`:body;
  let o='';
  if(S.statue)o+=`<ellipse cx="50" cy="96.5" rx="40" ry="3" fill="#000" opacity=".3"/>`;
  for(const s of [...S.base,...S.shapes[k]]){const t=s[0];
    if(t==='p')o+=`<path d="${s[1]}" ${s[2]==='acc'?acc:body}/>`;
    else if(t==='c')o+=`<circle cx="${s[1]}" cy="${s[2]}" r="${s[3]}" ${s[4]==='acc'?acc:body}/>`;
    else if(t==='e')o+=`<ellipse cx="${s[1]}" cy="${s[2]}" rx="${s[3]}" ry="${s[4]}" transform="rotate(${s[5]} ${s[1]} ${s[2]})" ${acc}/>`;
    else if(t==='l')o+=`<path d="${s[1]}" fill="none" stroke="${F.line}" stroke-width="${s[2]}" stroke-linecap="round" stroke-linejoin="round"/>`;
    else if(t==='d')o+=`<circle cx="${s[1]}" cy="${s[2]}" r="${s[3]}" fill="${F.line}"/>`;
    else if(t==='s')o+=`<path d="${s[1]}" fill="none" stroke="${F.out}" stroke-width="${s[2]+F.sw*1.6}" stroke-linecap="round"/><path d="${s[1]}" fill="none" stroke="${F.hook}" stroke-width="${s[2]}" stroke-linecap="round"/>`;}
  if(S.statue){const hl={P:[45,24,5,7],R:[36,24,3,7],B:[46,26,3,8],Q:[43,44,3,5],K:[41,38,4,7],N:[52,36,4,10]}[k];
    o+=`<ellipse cx="${hl[0]}" cy="${hl[1]}" rx="${hl[2]}" ry="${hl[3]}" fill="#fff" opacity="${color==='w'?.55:.3}" transform="rotate(-20 ${hl[0]} ${hl[1]})"/><path d="M24 91H76" stroke="#fff" stroke-width="1.2" opacity="${color==='w'?.6:.35}" stroke-linecap="round"/>`;}
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>${grad('b',F.stops)}${gold?grad('g',GOLD,[0,0,0,1]):''}</defs><g transform="translate(50 0) scale(1.12 1) translate(-50 0)">${o}</g></svg>`;}
const sizes={};
for(const sk of Object.keys(SETS)){fs.mkdirSync(path.join(dir,sk),{recursive:true});sizes[sk]={};
  for(const c of 'wb')for(const k of 'KQRBNP'){const s=svg(sk,c,k);fs.writeFileSync(path.join(dir,sk,c+k+'.svg'),s);sizes[sk][c+k]=Buffer.byteLength(s);}}
fs.writeFileSync(path.join(dir,'sizes.json'),JSON.stringify(sizes,null,1));
// ---------- previews ----------
const TH={dark:DARK_M4,steel:STEEL_M4,light:LIGHT_M4};
const back='RNBQKBNR';const pos={};'abcdefgh'.split('').forEach((f,i)=>{pos[f+1]='w'+back[i];pos[f+2]='wP';pos[f+7]='bP';pos[f+8]='b'+back[i];});
const u=(sk,code)=>pathToFileURL(path.join(dir,sk,code+'.svg')).href;
const boardHtml=(sk)=>{let h='';for(let r=8;r>=1;r--)for(let c=0;c<8;c++){const sq='abcdefgh'[c]+r;h+=`<i class="${(c+r)%2?'d':'l'}">${pos[sq]?`<img src="${u(sk,pos[sq])}">`:''}</i>`;}return h;};
const css=T=>`*{box-sizing:border-box;margin:0;padding:0}body{width:608px;background:${T.metal.ground};font:600 14px Inter,-apple-system,Helvetica,sans-serif;color:${T.text};padding:16px}
.bw{position:relative;margin:0 auto;width:372px;height:374px;background:${T.metal.brushed},${T.metal.frame};box-shadow:inset 0 1px 0 rgba(255,255,255,.9),0 0 0 1px ${T.metal.rimLo},0 8px 22px rgba(0,0,0,.45);color:${T.frameFg}}
.bd{position:absolute;left:18px;top:2px;width:352px;height:352px;display:grid;grid-template-columns:repeat(8,44px);grid-template-rows:repeat(8,44px);box-shadow:0 0 0 1px ${T.gold.line},0 0 0 2px ${T.gold.lo}}
i{display:block;font-style:normal}i.l{background:${T.sqL}}i.d{background:${T.sqD}}i img{display:block;width:100%;height:100%}
.rk{position:absolute;left:1px;top:2px;width:17px;height:352px;display:grid;grid-template-rows:repeat(8,1fr)}.fi{position:absolute;left:18px;bottom:1px;width:352px;height:18px;display:grid;grid-template-columns:repeat(8,1fr)}
.rk b,.fi b{display:flex;align-items:center;justify-content:center;font-weight:700}
.z{display:grid;grid-template-columns:repeat(6,96px);margin-top:16px}.z+.z{margin-top:0}.z i{height:96px}`;
const preview=(sk,T)=>`<!doctype html><meta charset="utf-8"><style>${css(T)}</style><div class="bw"><div class="rk">${[8,7,6,5,4,3,2,1].map(x=>`<b>${x}</b>`).join('')}</div><div class="bd">${boardHtml(sk)}</div><div class="fi">${'abcdefgh'.split('').map(x=>`<b>${x}</b>`).join('')}</div></div>
<div class="z">${'KQRBNP'.split('').map((k,i)=>`<i class="${i%2?'l':'d'}"><img src="${u(sk,'w'+k)}"></i>`).join('')}</div><div class="z">${'KQRBNP'.split('').map((k,i)=>`<i class="${i%2?'d':'l'}"><img src="${u(sk,'b'+k)}"></i>`).join('')}</div>`;
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const ctx=await browser.newContext({viewport:{width:608,height:620},deviceScaleFactor:2});
const tmp=path.join(dir,'.tmp.html');
for(const sk of Object.keys(SETS))for(const [tk,T] of Object.entries(TH)){fs.writeFileSync(tmp,preview(sk,T));const pg=await ctx.newPage();await pg.goto(pathToFileURL(tmp).href);await pg.waitForTimeout(200);
  await pg.screenshot({path:path.join(dir,sk,`preview_${tk}.png`),fullPage:true});await pg.close();}
// ---------- comparison sheet + 40 px strip ----------
const strip=(sk,T)=>`<div class="st" style="background:${T.bg}">${['w','b'].map(c=>'KQRBNP'.split('').map((k,i)=>`<i style="background:${(i+(c==='b'?1:0))%2?T.sqD:T.sqL}"><img src="${u(sk,c+k)}"></i>`).join('')).join('')}</div>`;
const sheet=`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#111;color:#eee;font:600 15px/1.3 -apple-system,Helvetica,sans-serif;padding:28px;width:1936px}
h1{font-size:22px;margin:0 0 6px}h2{font-size:17px;margin:34px 0 12px}p{font-weight:400;color:#bbb;margin:0 0 18px}.g{display:grid;grid-template-columns:repeat(3,608px);gap:26px 28px}figure{margin:0}figcaption{padding:0 0 8px}
.g img{width:608px;display:block;outline:1px solid #333}.st{display:grid;grid-template-columns:repeat(12,40px);width:480px;padding:0}.st i{display:block;width:40px;height:40px}.st img{display:block;width:40px;height:40px}
.sg{display:grid;grid-template-columns:repeat(3,608px);gap:10px 28px}.sg div.c{display:flex;flex-direction:column;gap:8px}</style>
<h1>Legio Chess — piece set options</h1><p>P1 Legio Staunton · P2 Legion · P3 Statues. Board previews at 44 px squares with a 96 px zoom row; then every piece at 40 px.</p>
${Object.keys(TH).map(tk=>`<h2>${tk[0].toUpperCase()+tk.slice(1)} board</h2><div class="g">${Object.keys(SETS).map(sk=>`<figure><figcaption>${sk} · ${SETS[sk].name}</figcaption><img src="${pathToFileURL(path.join(dir,sk,`preview_${tk}.png`)).href}"></figure>`).join('')}</div>`).join('')}
<h2>40 px readability strip (true size; rows: Dark, Steel, Light squares)</h2><div class="sg">${Object.keys(SETS).map(sk=>`<div class="c"><span>${sk} · ${SETS[sk].name}</span>${Object.values(TH).map(T=>strip(sk,T)).join('')}</div>`).join('')}</div>`;
fs.writeFileSync(tmp,sheet);const pg=await ctx.newPage();await pg.setViewportSize({width:1992,height:900});await pg.goto(pathToFileURL(tmp).href);await pg.waitForTimeout(400);
await pg.screenshot({path:path.join(dir,'pieces_sheet.png'),fullPage:true});
// a separate 2x strip image for close inspection
await pg.evaluate(()=>{document.querySelectorAll('h1,p,h2:not(:last-of-type),.g').forEach(e=>e.remove());});await pg.setViewportSize({width:1992,height:120});await pg.screenshot({path:path.join(dir,'strip_40px.png'),fullPage:true});
fs.unlinkSync(tmp);await browser.close();console.log(JSON.stringify(Object.fromEntries(Object.entries(sizes).map(([k,v])=>[k,[Math.min(...Object.values(v)),Math.max(...Object.values(v))]]))));
