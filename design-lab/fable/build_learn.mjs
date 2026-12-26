// node design-lab/fable/build_learn.mjs  (from the app repo root) — Learn list with richer lesson badges, Dark + Light (Metal v4)
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {DARK_M4,LIGHT_M4,GOLD} from './c5.mjs';
const dir=path.dirname(fileURLToPath(import.meta.url));const G_KN='♞';
const en=(a,b,c,d)=>`linear-gradient(180deg,${a} 0%,${b} 46%,${c} 50%,${d} 100%)`;
const LESSONS=[
 ['I','Castling','Tuck the king away in one move.','Bronze',en('#8A6231','#6E4B22','#4A3014','#5F411D'),'done','Done · 3 of 3 puzzles'],
 ['II','Notation','Read and write moves: e4, Nf3, O-O.','Oxblood',en('#B02A40','#8F1C2E','#6E1322','#7A1727'),'done','Done · 4 of 4 puzzles'],
 ['III','Piece values','Why a queen is worth 9 and a rook 5.','Steel',en('#6B7683','#56606B','#3E464F','#4C555F'),'done','Done · 3 of 3 puzzles'],
 ['IV','Forks','One piece attacks two at once.','Gold',en('#9A7410','#7A5A08','#553E04','#6A4E06'),'open','Continue · puzzle 2 of 4'],
 ['V','Pins and skewers','Freeze a piece in front of a bigger one.','Wine',en('#6A1B45','#4A0F2A','#33091C','#3E0C23'),'new','Start · 4 puzzles · 5 min'],
 ['VI','Mating nets','Three patterns that end the game.','Ink',en('#343C4C','#1F2430','#12151D','#191D27'),'new','Start · 5 puzzles · 6 min']];
const CHECK=`<svg viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="11" fill="url(#cg)" stroke="${GOLD.lo}" stroke-width="1"/><path d="M6.8 12.4l3.4 3.4 7-7.4" fill="none" stroke="#1A0A0B" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF9DC"/><stop offset=".5" stop-color="#EBC95A"/><stop offset="1" stop-color="#C99A1E"/></linearGradient></defs></svg>`;
const page=T=>{const M=T.metal;return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=390,initial-scale=1"><title>Legio Chess — Learn</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@700;900&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>*{box-sizing:border-box;margin:0;padding:0}html,body{width:390px;height:844px;overflow:hidden}
body{position:relative;background:${M.ground};color:${T.text};font:500 14px/18px Inter,sans-serif;-webkit-font-smoothing:antialiased}
.pc{font-family:"Apple Symbols","Arial Unicode MS",sans-serif;line-height:1}
.logo{position:absolute;right:20px;top:0;width:34px;height:58px;background:${GOLD.rod} top/100% 5px no-repeat,${GOLD.line};color:${GOLD.onBanner};clip-path:polygon(0 0,100% 0,100% 100%,50% calc(100% - 8px),0 100%);display:flex;flex-direction:column;align-items:center;padding-top:6px}
.logo:before{content:"";position:absolute;inset:5px 1.5px 2px 1.5px;clip-path:polygon(0 0,100% 0,100% 100%,50% calc(100% - 7.5px),0 100%);background:${T.logoBg}}
.logo>*{position:relative}.logo .pc{font-size:19px}.logo b{font:900 16px/18px Cinzel,serif}
h1{position:absolute;left:20px;top:20px;font:900 26px/28px Cinzel,serif;letter-spacing:.03em}
.sub{position:absolute;left:20px;top:54px;color:${T.dim}}.sub b{color:${T.accText};font-weight:700}
.bar{position:absolute;left:20px;right:20px;top:82px;display:flex;gap:3px}.bar i{flex:1;height:7px;background:${M.locked}}.bar i.f{background:${M.passed}}.bar i.c{background:${GOLD.fill}}
.list{position:absolute;left:20px;right:20px;top:100px}
.row{position:relative;height:110px;display:grid;grid-template-columns:76px 1fr 18px;align-items:center;column-gap:14px}
.row:before{content:"";position:absolute;left:0;right:0;top:0;height:2px;background:${M.hair};opacity:.85}
.bdg{position:relative;width:66px;height:88px;justify-self:start;background:${GOLD.rod} top/100% 6px no-repeat,${GOLD.line};clip-path:polygon(0 0,100% 0,100% 100%,50% calc(100% - 13px),0 100%);display:flex;justify-content:center;padding-top:25px;filter:none}
.bdg:after{content:"";position:absolute;inset:6px 2px 3px 2px;clip-path:polygon(0 0,100% 0,100% 100%,50% calc(100% - 12px),0 100%);background:${T.bg}}
.bdg:before{content:"";position:absolute;z-index:1;inset:6px 2px 3px 2px;clip-path:polygon(0 0,100% 0,100% 100%,50% calc(100% - 12px),0 100%);background:linear-gradient(105deg,rgba(255,255,255,0) 30%,rgba(255,255,255,.2) 44%,rgba(255,255,255,0) 58%),var(--en)}
.bdg span{position:relative;z-index:2;font:900 25px/26px Cinzel,serif;background:linear-gradient(180deg,#FFFBE6 0%,#F7DC7A 48%,#E0B93A 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
${T.name.includes('light')?'.bdg.new span{background:none;color:#1A0A0B}':''}
.bdg.new{background:${GOLD.line}}.bdg.new:after{inset:1.2px}.bdg.new:before{inset:1.2px;opacity:.42;background:var(--en)}
.bw{position:relative;width:66px}.seal{position:absolute;right:-8px;bottom:6px;z-index:3;display:block;filter:drop-shadow(0 1px 2px rgba(0,0,0,.45))}
.open .bw:after{content:"";position:absolute;left:8px;right:8px;bottom:-7px;height:4px;background:linear-gradient(90deg,${GOLD.line} 50%,${T.lockBg} 50%)}
h2{font:700 17px/20px Cinzel,serif;letter-spacing:.02em}.row p{color:${T.dim};margin:3px 0 5px}
.st{font-weight:600;color:${T.dim};display:flex;align-items:center;gap:6px}.done .st,.open .st{color:${T.accText}}
.st i{width:9px;height:9px;border-radius:50%;background:var(--dot);box-shadow:0 0 0 1px ${GOLD.line}}
.go{font-size:26px;color:${T.accText}}.new h2{color:${T.text}}
.cta{display:inline-flex;align-items:center;height:30px;padding:0 12px;margin-left:4px;font-weight:700;color:${M.enamelFg};border:1.5px solid transparent;background:${M.enamel} padding-box,${GOLD.rim} border-box}
.tabs{position:absolute;left:0;right:0;bottom:0;height:62px;display:grid;grid-template-columns:repeat(4,1fr);background:${M.tabBg}}
.tabs:after{content:"";position:absolute;left:0;right:0;top:0;height:4px;background:${M.brushed},${M.hair}}
.tabs a{display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative;color:${T.dim};font-weight:400}.tabs a b{font-weight:700;color:${T.text}}
.tabs a.on b{color:${T.accText}}.tabs a.on:before{content:"";position:absolute;top:-3px;left:50%;width:9px;height:9px;margin-left:-4.5px;background:${GOLD.fill};box-shadow:0 0 0 1px ${GOLD.lo};transform:rotate(45deg);z-index:1}
</style></head><body>
<div class="logo"><span class="pc">${G_KN}</span><b>L</b></div>
<h1>Learn</h1><p class="sub"><b>3 of 12 done</b> · lesson IV in progress</p>
<div class="bar">${Array.from({length:12},(_,i)=>`<i class="${i<3?'f':i===3?'c':''}"></i>`).join('')}</div>
<div class="list">${LESSONS.map(([n,t,d,acc,enamel,st,line])=>{const dot=enamel.match(/#[0-9A-F]{6}/gi)[1];return `<div class="row ${st}" style="--en:${enamel};--dot:${dot}"><div class="bw"><div class="bdg ${st==='new'?'new':''}"><span>${n}</span></div>${st==='done'?`<span class="seal">${CHECK}</span>`:''}</div>
 <div><h2>${t}</h2><p>${d}</p><div class="st"><i></i>${line}</div></div><span class="go">›</span></div>`;}).join('')}</div>
<nav class="tabs">${[['Home','Start'],['Battle','Watch'],['Play','Challenge'],['Learn','Lessons']].map(([a,b])=>`<a class="${a==='Learn'?'on':''}"><b>${a}</b>${b}</a>`).join('')}</nav></body></html>`;};
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});
for(const [k,T] of [['dark',DARK_M4],['light',LIGHT_M4]]){const hp=path.join(dir,'learn',k+'.html');fs.writeFileSync(hp,page(T));const pg=await ctx.newPage();await pg.goto(pathToFileURL(hp).href,{waitUntil:'networkidle'});await pg.evaluate(()=>document.fonts.ready);await pg.waitForTimeout(250);
  const rep=await pg.evaluate(()=>{const o=[];for(const e of document.querySelectorAll('body *')){const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!own||e.classList.contains('pc')||e.closest('svg'))continue;const r=e.getBoundingClientRect(),fs=parseFloat(getComputedStyle(e).fontSize);if(fs<14)o.push('small '+e.textContent.slice(0,16));if(r.right>390.5||(!e.closest('.tabs')&&r.bottom>782.5))o.push('over '+e.textContent.slice(0,16)+Math.round(r.bottom));}return o;});
  console.log(k,JSON.stringify(rep));await pg.screenshot({path:path.join(dir,'learn',k+'.png')});await pg.close();}
const sp=path.join(dir,'.sheetlearn.html');fs.writeFileSync(sp,`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#111;color:#eee;font:600 15px/1.3 -apple-system,Helvetica,sans-serif;padding:28px;width:826px}h1{font-size:22px;margin:0 0 6px}p{font-weight:400;color:#bbb;margin:0 0 18px}.g{display:grid;grid-template-columns:repeat(2,390px);gap:46px}figure{margin:0}figcaption{padding:0 0 10px}img{width:390px;height:844px;display:block;outline:1px solid #333}</style>
<h1>Legio Chess — Learn list with richer lesson badges</h1><p>Gold numerals on enamel banners, one accent per lesson (I bronze, II oxblood, III steel, IV gold, V wine, VI ink). States: done = filled + gold check, in progress = filled + progress line, not started = tinted outline.</p>
<div class="g">${['dark','light'].map(k=>`<figure><figcaption>${k[0].toUpperCase()+k.slice(1)}</figcaption><img src="${pathToFileURL(path.join(dir,'learn',k+'.png')).href}"></figure>`).join('')}</div>`);
const pg=await ctx.newPage();await pg.setViewportSize({width:882,height:300});await pg.goto(pathToFileURL(sp).href);await pg.waitForTimeout(300);await pg.screenshot({path:path.join(dir,'learn_badges_sheet.png'),fullPage:true});fs.unlinkSync(sp);await browser.close();console.log('done');
