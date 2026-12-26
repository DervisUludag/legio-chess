// node design-lab/fable/logos/build_logos.mjs  (from the app repo root) — five logo concepts for Legio Chess (own drawings)
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
const dir=path.dirname(fileURLToPath(import.meta.url));
// our knight head (same drawing as the piece set), bbox about x 18.5–73, y 11.5–80, centre (45.75,45.75)
const HEAD='M29 80C30 68 38 60 43 51C39 54 33 58 27 57C23 56.5 19 54 18.5 50C18 46 20 43 23 40C27 35 30 30 33 25L35 11.5C38 15 41 19 42 23C55 22 70 34 72 54C73 64 71 73 71 80Z';
const EYE='M32 33.2Q35 30.4 38.2 33Q35 34.8 32 33.2Z';
const knight=(cx,cy,s,role='gold',eye='dark')=>[['p',HEAD,role,`translate(${(cx-45.75*s).toFixed(2)} ${(cy-45.75*s).toFixed(2)}) scale(${s})`],['p',EYE,eye,`translate(${(cx-45.75*s).toFixed(2)} ${(cy-45.75*s).toFixed(2)}) scale(${s})`]];
const L=(x,y,h)=>{const w=.62*h,st=.27*h,ft=.22*h,se=.07*h;return `M${x-se} ${y}H${x+st+se}V${y+.08*h}H${x+st}V${y+h-ft}H${x+w-.11*h}V${y+h-ft-.13*h}H${x+w}V${y+h}H${x-se}V${y+h-.08*h}H${x}V${y+.08*h}H${x-se}Z`.replace(/(\d+\.\d{2})\d+/g,'$1');};
const arc=(cx,cy,r,a0,a1)=>{const p=a=>[(cx+r*Math.cos(a*Math.PI/180)).toFixed(2),(cy+r*Math.sin(a*Math.PI/180)).toFixed(2)];const [x0,y0]=p(a0),[x1,y1]=p(a1);return `M${x0} ${y0}A${r} ${r} 0 ${Math.abs(a1-a0)>180?1:0} 1 ${x1} ${y1}`;};
const wreath=(cx,cy,r)=>{const o=[];for(let a=118;a<=422;a+=16){const rad=a*Math.PI/180,x=cx+r*Math.cos(rad),y=cy+r*Math.sin(rad);const side=a<270?1:-1;o.push(['e',+x.toFixed(2),+y.toFixed(2),6.2,2.5,'gold',a+90+side*28]);o.push(['e',+(cx+(r-5.5)*Math.cos(rad+.09)).toFixed(2),+(cy+(r-5.5)*Math.sin(rad+.09)).toFixed(2),5,2.1,'gold',a+90-side*30]);}return o;};
const FEATHER='M0 0C-11 -6.5 -27 -8.5 -40 -4C-27 2.5 -11 4.5 0 0Z';
const wings=(x,y)=>{const o=[];[[-8,1.12],[7,1],[22,.84],[38,.64]].forEach(([a,k])=>{o.push(['p',FEATHER,'gold',`translate(${x} ${y}) rotate(${a}) scale(${k})`]);o.push(['p',FEATHER,'gold',`translate(${100-x} ${y}) scale(-1 1) rotate(${a}) scale(${k})`]);});return o;};
const beads=(cx,cy,r,n)=>Array.from({length:n},(_,i)=>['c',+(cx+r*Math.cos(i/n*2*Math.PI)).toFixed(2),+(cy+r*Math.sin(i/n*2*Math.PI)).toFixed(2),1.05,'goldlo']);
const C={
 L1:{name:'Banner',idea:'The current mark: oxblood swallow-tail banner with a gold rim, the knight and an L',
  marks:[['p','M22 10H78V15.5H22Z','gold'],['p','M29 14H71V88L50 75.5L29 88Z','gold'],['p','M32 17.5H68V82.6L50 71.9L32 82.6Z','dark'],...knight(50,36,.42),['p',L(42.5,52,17),'gold']]},
 L2:{name:'Laurel knight',idea:'The knight inside a gold laurel wreath, open at the top',
  marks:[...wreath(50,51,35),...knight(51,51,.6)]},
 L3:{name:'Shield L',idea:'A gold-rimmed shield with a large serif L',
  marks:[['p','M50 9C62 15 76 17 87 17V46C87 69 71 85 50 94C29 85 13 69 13 46V17C24 17 38 15 50 9Z','gold'],['p','M50 13.6C61.5 19 73.5 21 82.8 21.2V46C82.8 66.4 68.6 80.9 50 89.3C31.4 80.9 17.2 66.4 17.2 46V21.2C26.5 21 38.5 19 50 13.6Z','dark'],['p',L(36.5,28,42),'gold']]},
 L4:{name:'Aquila knight',idea:'The knight between two spread eagle wings',
  marks:[...wings(43,56),...knight(51,46,.56),['p','M33 67.5H69V72.5H33Z','gold']]},
 L5:{name:'LC coin',idea:'An LC monogram struck on a gold coin',
  marks:[['c',50,50,40,'gold'],['cs',50,50,34.2,'goldlo',1.1],...beads(50,50,37.1,44),['p',L(27.5,33,34),'ox'],['s',arc(64,50,13,48,312),'ox',8.4]]}};
const GOLDG='<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6C9"/><stop offset=".38" stop-color="#F4D15E"/><stop offset=".55" stop-color="#C8981C"/><stop offset=".75" stop-color="#E9C24A"/><stop offset="1" stop-color="#9A7410"/></linearGradient>';
const OXG='<linearGradient id="o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B02A40"/><stop offset=".5" stop-color="#8F1C2E"/><stop offset="1" stop-color="#5A0E1A"/></linearGradient>';
const col=(role,mono)=>mono?({gold:'#111',goldlo:'#fff',dark:'#fff',ox:'#fff'}[role]):({gold:'url(#g)',goldlo:'#7A5A08',dark:'#3E0A13',ox:'#6B1220'}[role]);
const draw=(marks,mono)=>marks.map(m=>{const t=m[0];
  if(t==='p')return `<path d="${m[1]}" fill="${col(m[2],mono)}"${m[3]?` transform="${m[3]}"`:''}/>`;
  if(t==='c')return `<circle cx="${m[1]}" cy="${m[2]}" r="${m[3]}" fill="${col(m[4],mono)}"/>`;
  if(t==='cs')return `<circle cx="${m[1]}" cy="${m[2]}" r="${m[3]}" fill="none" stroke="${col(m[4],mono)}" stroke-width="${m[5]}"/>`;
  if(t==='e')return `<ellipse cx="${m[1]}" cy="${m[2]}" rx="${m[3]}" ry="${m[4]}" fill="${col(m[5],mono)}" transform="rotate(${m[6]} ${m[1]} ${m[2]})"/>`;
  if(t==='s')return `<path d="${m[1]}" fill="none" stroke="${col(m[2],mono)}" stroke-width="${m[3]}"/>`;}).join('');
const icon=k=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>${GOLDG}${OXG}</defs><rect width="100" height="100" rx="22" fill="url(#o)"/><rect x="0" y="0" width="100" height="46" rx="22" fill="#fff" opacity=".07"/><rect x="3.2" y="3.2" width="93.6" height="93.6" rx="19" fill="none" stroke="url(#g)" stroke-width="1.3"/><g transform="translate(50 50) scale(.84) translate(-50 -50)">${draw(C[k].marks,false)}</g></svg>`;
const mark=(k,mono)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${mono?'':`<defs>${GOLDG}</defs>`}${draw(C[k].marks,mono)}</svg>`;
// lockup: mark + wordmark. Live text in Cinzel 900 (needs the font; outline it before production).
const lockup=(k,mono)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 430 120" font-family="Cinzel, 'Times New Roman', serif" font-weight="900">${mono?'':`<defs>${GOLDG}<linearGradient id="gt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6C9"/><stop offset=".4" stop-color="#F4D15E"/><stop offset=".55" stop-color="#C8981C"/><stop offset=".75" stop-color="#E9C24A"/><stop offset="1" stop-color="#B8860F"/></linearGradient></defs><rect width="430" height="120" fill="#120708"/>`}<g transform="translate(14 10)">${mono?'':(k==='L1'||k==='L3'||k==='L5'?'':'')}${draw(C[k].marks,mono)}</g><text x="128" y="62" font-size="46" letter-spacing="2" fill="${mono?'#111':'url(#gt)'}">LEGIO</text><text x="129" y="100" font-size="33" letter-spacing="9.5" fill="${mono?'#111':'#EBE0CA'}">CHESS</text></svg>`;
const sizes={};const w=(f,s)=>{fs.writeFileSync(path.join(dir,f),s);sizes[f]=Buffer.byteLength(s);};
for(const k of Object.keys(C)){w(`${k}_icon.svg`,icon(k));w(`${k}_mark.svg`,mark(k,false));w(`${k}_mark_mono.svg`,mark(k,true));w(`${k}_lockup.svg`,lockup(k,false));w(`${k}_lockup_mono.svg`,lockup(k,true));}
fs.writeFileSync(path.join(dir,'sizes.json'),JSON.stringify(sizes,null,1));
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const FONT='<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@900&display=swap" rel="stylesheet">';
const tmp=path.join(dir,'.tmp.html');
const png=async(svgFile,out,wd,ht,scale=1)=>{const ctx=await browser.newContext({viewport:{width:wd,height:ht},deviceScaleFactor:scale});const pg=await ctx.newPage();
  fs.writeFileSync(tmp,`<!doctype html><meta charset="utf-8">${FONT}<style>html,body{margin:0;background:transparent}svg{display:block;width:${wd}px;height:${ht}px}</style>${fs.readFileSync(path.join(dir,svgFile),'utf8')}`);
  await pg.goto(pathToFileURL(tmp).href,{waitUntil:'networkidle'});await pg.evaluate(()=>document.fonts.ready);await pg.waitForTimeout(150);await pg.screenshot({path:path.join(dir,out),omitBackground:true});await ctx.close();};
for(const k of Object.keys(C)){await png(`${k}_icon.svg`,`${k}_icon_1024.png`,1024,1024);await png(`${k}_icon.svg`,`${k}_icon_48.png`,48,48);await png(`${k}_mark_mono.svg`,`${k}_mark_mono_48.png`,48,48);
  await png(`${k}_lockup.svg`,`${k}_lockup.png`,430,120,2);await png(`${k}_lockup_mono.svg`,`${k}_lockup_mono.png`,430,120,2);}
const u=f=>pathToFileURL(path.join(dir,f)).href;
fs.writeFileSync(tmp,`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#111;color:#eee;font:600 15px/1.35 -apple-system,Helvetica,sans-serif;padding:28px;width:1790px}h1{font-size:22px;margin:0 0 6px}p{font-weight:400;color:#bbb;margin:0 0 20px}
.r{display:grid;grid-template-columns:200px 256px 70px 130px 70px 430px 430px;gap:22px;align-items:center;padding:18px 0;border-top:1px solid #2a2a2a}.r img{display:block}.w{background:#fff;padding:12px;display:inline-block}.h{color:#999;font-weight:500;font-size:13px;border:0;padding:0 0 8px}
small{display:block;font-weight:400;color:#aaa;margin-top:6px}</style><h1>Legio Chess — logo concepts</h1><p>Each: app icon (shown at 256 from the 1024 file, and at true 48 px), the mark in one colour (96 and 48 px), and the wordmark lockup in colour and one colour.</p>
<div class="r h"><span>Concept</span><span>App icon</span><span>48 px</span><span>One colour</span><span>48 px</span><span>Lockup</span><span>Lockup, one colour</span></div>
${Object.entries(C).map(([k,c])=>`<div class="r"><span>${k} · ${c.name}<small>${c.idea}</small></span><img src="${u(k+'_icon_1024.png')}" width="256" height="256"><img src="${u(k+'_icon_48.png')}" width="48" height="48"><span class="w"><img src="${u(k+'_mark_mono.svg')}" width="96" height="96"></span><span class="w" style="padding:6px"><img src="${u(k+'_mark_mono_48.png')}" width="48" height="48"></span><img src="${u(k+'_lockup.png')}" width="430" height="120"><span class="w" style="padding:0"><img src="${u(k+'_lockup_mono.png')}" width="430" height="120"></span></div>`).join('')}`);
const ctx=await browser.newContext({viewport:{width:1846,height:300},deviceScaleFactor:2});const pg=await ctx.newPage();await pg.goto(pathToFileURL(tmp).href);await pg.waitForTimeout(400);await pg.screenshot({path:path.join(dir,'..','logos_sheet.png'),fullPage:true});
fs.unlinkSync(tmp);await browser.close();console.log('done',JSON.stringify(Object.fromEntries(Object.keys(C).map(k=>[k,sizes[k+'_icon.svg']]))));
