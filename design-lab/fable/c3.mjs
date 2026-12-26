// C3 — COLOURS: every army flies a flag made of its own units
import {board,START,G,G1,G2,pts,line,page} from './lib.mjs';
const FONTS='family=Archivo:wdth,wght@62..125,100..900&family=Instrument+Serif:ital@0;1';
const U={Q:['#E8432E','#0B0E1A',9],R:['#2C4BDB','#F1ECDF',5],B:['#F3B62F','#0B0E1A',3],N:['#F1ECDF','#0B0E1A',3],P:['#3B4152','#F1ECDF',1]};
const QUEEN=[['Q',1],['R',2],['N',1],['P',8]],MINORS=[['R',2],['B',2],['N',2],['P',8]];
const flag=(comp,lab=true)=>`<div class="flag">${comp.map(([k,n])=>`<i style="flex:${U[k][2]*n};background:${U[k][0]};color:${U[k][1]}">${lab?`<span class="pc">${G[k]}</span><b>${U[k][2]*n}</b>`:''}</i>`).join('')}</div>`;
const CSS=`
:root{--night:#0B0E1A;--ink:#0B0E1A;--iv:#F1ECDF;--verm:#E8432E;--cob:#2C4BDB;--saf:#F3B62F;--gr:#3B4152;--dim:#8189A3;--line:#262B3D}
body{background:var(--night);color:var(--iv);font-family:Archivo,sans-serif;font-size:12px;font-weight:500}
.X{font-stretch:125%;font-weight:800}.N{font-stretch:62%;font-weight:900;text-transform:uppercase;line-height:.8}
.lab{font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;font-stretch:110%}
.S{font-family:"Instrument Serif",serif;font-style:italic;font-weight:400}.dim{color:var(--dim)}
.flag{display:flex;width:100%;height:100%}.flag i{font-style:normal;position:relative;min-width:0}
.flag i .pc{position:absolute;left:0;right:0;text-align:center;bottom:5px;font-size:16px}.flag i b{position:absolute;left:0;right:0;text-align:center;top:6px;font-size:11px;font-weight:800;font-stretch:105%}
.tabs{position:absolute;left:0;right:0;bottom:0;height:62px;display:grid;grid-template-columns:repeat(4,1fr);border-top:2px solid var(--iv);background:var(--night)}
.tabs a{display:flex;align-items:center;justify-content:center;font-stretch:118%;font-weight:800;font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:var(--dim)}
.tabs a.on{background:var(--iv);color:var(--ink)}
.pw{color:#fff;text-shadow:0 1px 0 #0B0E1A,0 -1px 0 #0B0E1A,1px 0 0 #0B0E1A,-1px 0 0 #0B0E1A,1px 1px 0 #0B0E1A,-1px 1px 0 #0B0E1A}
.pb{color:#0B0E1A;text-shadow:0 1px 0 rgba(241,236,223,.75),0 -1px 0 rgba(241,236,223,.5),1px 0 0 rgba(241,236,223,.5),-1px 0 0 rgba(241,236,223,.5)}
.sq.l{background:#EDE7D8}.sq.d{background:#2C4BDB}
.cta{display:flex;align-items:center;justify-content:space-between;height:52px;padding:0 18px;background:var(--iv);color:var(--ink);font-stretch:125%;font-weight:900;font-size:17px;text-transform:uppercase;letter-spacing:-.01em}
.cta.o{background:transparent;color:var(--iv);box-shadow:inset 0 0 0 2px var(--iv)}
.cta span{font-size:20px;font-weight:500}
.hatch{background:repeating-linear-gradient(135deg,var(--gr) 0 2px,transparent 2px 7px)}
`;
const tabs=on=>`<nav class="tabs">${['Battle','Play','Learn','Share'].map(t=>`<a class="${t===on?'on':''}">${t}</a>`).join('')}</nav>`;

const home=page('Chess Legion',FONTS,CSS+`
.top{position:absolute;left:16px;right:16px;top:18px;display:flex;justify-content:space-between;align-items:center}
.mk{display:flex;gap:3px;height:16px}.mk i{width:7px;background:var(--verm)}.mk i+i{background:var(--cob)}.mk i+i+i{background:var(--saf)}.mk i+i+i+i{background:var(--iv)}
h1{position:absolute;left:13px;top:54px;font-size:137px;letter-spacing:-.015em}
h1 span{display:block}h1 span+span{font-size:118px;margin-top:8px;margin-left:1px}
.ft{position:absolute;left:16px;right:16px;top:284px}
.ft .t{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px}.ft h2{font-size:19px;letter-spacing:-.02em}
.duel{display:grid;grid-template-columns:1fr 1fr;gap:6px;position:relative}
.duel .fw{height:88px}.duel .vs{position:absolute;left:50%;top:26px;width:36px;height:36px;margin-left:-18px;border-radius:50%;background:var(--night);display:flex;align-items:center;justify-content:center;font-size:19px;padding-bottom:3px}
.duel p{margin-top:8px;display:flex;justify-content:space-between;font-weight:700;font-size:12px}.duel p b{font-weight:800}
.ft .cta{margin-top:16px}
.rows{position:absolute;left:16px;right:16px;top:540px}
.rw{display:grid;grid-template-columns:1fr auto;align-items:center;height:100px;border-top:2px solid var(--line)}
.rw h3{font-size:26px;letter-spacing:-.02em;text-transform:uppercase}.rw p{color:var(--dim);margin-top:5px;font-size:12.5px}
.chev{display:flex;gap:3px;align-items:flex-end}.chev i{width:13px;height:15px;clip-path:polygon(0 0,50% 42%,100% 0,100% 58%,50% 100%,0 58%);background:var(--line)}
.chev i.f{background:var(--saf)}
.less{display:flex;gap:3px}.less i{width:9px;height:26px;background:var(--line)}.less i.f{background:var(--cob)}.less i.c{background:var(--iv)}
`,`
<div class="top"><div class="mk"><i></i><i></i><i></i><i></i></div><span class="lab dim">Decide in 3 · Who wins?</span></div>
<h1 class="N"><span>Chess</span><span>Legion</span></h1>
<section class="ft"><div class="t"><h2 class="X">Queen vs Three Minors</h2><span class="lab dim">N° 007</span></div>
 <div class="duel"><div><div class="fw">${flag(QUEEN)}</div><p><span>The Queen</span><b>30 pts</b></p></div>
  <div><div class="fw">${flag(MINORS)}</div><p><span>Three Minors</span><b>30 pts</b></p></div><span class="vs S">vs</span></div>
 <a class="cta">Fight it out <span>→</span></a></section>
<section class="rows">
 <div class="rw"><div><h3 class="X">Play</h3><p>Stockfish · level V of I–X</p></div><div class="chev">${Array.from({length:10},(_,i)=>`<i class="${i<5?'f':''}"></i>`).join('')}</div></div>
 <div class="rw"><div><h3 class="X">Learn</h3><p>Castling to tactics · lesson 4 of 12</p></div><div class="less">${Array.from({length:12},(_,i)=>`<i class="${i<3?'f':i===3?'c':''}"></i>`).join('')}</div></div>
</section>
${tabs('')}`);

const chip=(k,n,on)=>`<div class="ch ${on?'on':''}" style="background:${U[k][0]};color:${U[k][1]}"><span class="pc">${G[k]}</span><b>${U[k][2]}</b><em>×${n}</em></div>`;
const army=page('Chess Legion — Raise your colours',FONTS,CSS+`
.hd{position:absolute;left:16px;right:16px;top:18px}.hd h1{font-size:23px;letter-spacing:-.03em;text-transform:uppercase;margin-top:8px;white-space:nowrap}
.fl{position:absolute;left:16px;right:16px}.fl .t{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px;font-weight:700;font-size:13px}
.fl .t b{font-weight:800;font-stretch:115%}.fl .fw{height:48px}
.eq{position:absolute;left:16px;right:16px;top:158px;height:22px;display:flex;align-items:center;gap:8px}
.eq:before,.eq:after{content:"";flex:1;height:2px;background:var(--line)}
.eq span{color:var(--saf)}
.bw{position:absolute;left:16px;top:262px;width:358px;height:348px;background:var(--iv);color:var(--ink)}
.bw .bd{position:absolute;left:22px;top:6px;width:330px;height:320px;font-size:35px}
.bw .rk{position:absolute;left:0;top:6px;width:22px;height:320px;display:grid;grid-template-rows:repeat(8,1fr)}
.bw .fi{position:absolute;left:22px;bottom:0;width:330px;height:22px;display:grid;grid-template-columns:repeat(8,1fr)}
.bw i.c{font-style:normal;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:10.5px;font-stretch:115%}
.sq.hl{box-shadow:inset 0 0 0 3px var(--saf)}
.chips{position:absolute;left:16px;right:16px;top:622px;display:grid;grid-template-columns:repeat(5,1fr);gap:4px}
.ch{height:58px;position:relative}.ch .pc{position:absolute;left:7px;bottom:5px;font-size:30px}.ch b{position:absolute;right:7px;top:5px;font-size:15px;font-weight:900;font-stretch:115%}
.ch em{position:absolute;right:7px;bottom:6px;font-style:normal;font-weight:700;font-size:11px;opacity:.85}
.ch.on{outline:2px solid var(--iv);outline-offset:2px}
.go{position:absolute;left:16px;right:16px;top:698px}
`,`
<div class="hd"><span class="lab dim">Queen vs Three Minors · 30 pts a side</span><h1 class="X">Raise your colours</h1></div>
<div class="fl" style="top:84px"><div class="t"><span>White · The Queen</span><b>30 / 30</b></div><div class="fw">${flag(QUEEN)}</div></div>
<div class="eq"><span class="lab">= Level · 30 : 30</span></div>
<div class="fl" style="top:184px"><div class="t"><span>Black · Three Minors</span><b>30 / 30</b></div><div class="fw">${flag(MINORS)}</div></div>
<div class="bw"><div class="rk">${[8,7,6,5,4,3,2,1].map(n=>`<i class="c">${n}</i>`).join('')}</div><div class="bd">${board(START,{d1:'hl'})}</div><div class="fi">${'abcdefgh'.split('').map(n=>`<i class="c">${n}</i>`).join('')}</div></div>
<div class="chips">${chip('Q',1,1)}${chip('R',2)}${chip('B',0)}${chip('N',1)}${chip('P',8)}</div>
<a class="cta go">Run 6 games <span>→</span></a>
${tabs('Battle')}`);

const W=326,H=104;const p1=pts(G1,W,H,5,32),p2=pts(G2,W*(47/64),H,5);const area=`${line(p2)}L${p2.at(-1)[0]} ${H/2}L0 ${H/2}Z`;
const result=page('Chess Legion — Result',FONTS,CSS+`
.hd{position:absolute;left:16px;right:16px;top:18px;display:flex;justify-content:space-between}
.pod{position:absolute;left:16px;right:16px;top:44px;height:262px;display:grid;grid-template-columns:172px 60px 1fr;gap:8px;align-items:end}
.col{display:flex;flex-direction:column}.col .n{font-size:176px;letter-spacing:-.03em;margin-bottom:8px;line-height:.74}
.col.l .n{color:transparent;-webkit-text-stroke:2px var(--dim)}
.col .fw{height:96px}.col.l .fw{height:34px;opacity:.4}.col p{margin-top:7px;font-weight:800;font-size:12px;font-stretch:112%;text-transform:uppercase;white-space:nowrap}
.col.d .fw{height:34px;box-shadow:inset 0 0 0 2px var(--gr)}.col.d p{color:var(--dim);font-size:10.5px}.col.l p{color:var(--dim)}
.verd{position:absolute;left:16px;right:16px;top:322px}.verd h2{font-size:52px;line-height:.95;letter-spacing:-.01em}
.verd .lab{display:block;margin-top:8px;color:var(--saf)}
.gr{position:absolute;left:16px;right:16px;top:418px;height:150px;border-top:2px solid var(--line)}
.gr .t{display:flex;justify-content:space-between;padding-top:9px}.gr svg{position:absolute;left:0;top:32px;overflow:visible}
.rows{position:absolute;left:16px;right:16px;top:582px}
.rows div{display:grid;grid-template-columns:44px 1fr auto;align-items:center;height:36px;border-top:2px solid var(--line);font-weight:600;font-size:13px}
.rows b{font-weight:900;font-stretch:115%}
.acts{position:absolute;left:16px;right:16px;top:672px;display:grid;grid-template-columns:1.2fr 1fr;gap:6px}.acts .cta{font-size:15px;padding:0 14px}
`,`
<div class="hd"><span class="lab dim">Queen vs Three Minors</span><span class="lab dim">2 games · level X</span></div>
<section class="pod">
 <div class="col w"><span class="N n">1</span><div class="fw">${flag(MINORS)}</div><p>Three Minors</p></div>
 <div class="col d"><div class="fw hatch"></div><p>1 draw</p></div>
 <div class="col l"><span class="N n">0</span><div class="fw">${flag(QUEEN,false)}</div><p>The Queen</p></div>
</section>
<div class="verd"><h2 class="S">The Minors hold.</h2><span class="lab">Three Minors 1 – 0 · 1 draw</span></div>
<section class="gr"><div class="t"><span class="lab">Who was ahead</span><span class="lab dim">engine eval · game 2</span></div>
 <svg width="${W}" height="${H+16}" viewBox="0 0 ${W} ${H+16}">
  <defs><clipPath id="up"><rect width="${W}" height="${H/2}"/></clipPath><clipPath id="dn"><rect y="${H/2}" width="${W}" height="${H/2}"/></clipPath></defs>
  <path d="${area}" fill="#E8432E" clip-path="url(#up)"/><path d="${area}" fill="#F3B62F" clip-path="url(#dn)"/>
  <line x1="0" x2="${W+32}" y1="${H/2}" y2="${H/2}" stroke="#F1ECDF" stroke-width="2"/>
  <path d="${line(p1)}" fill="none" stroke="#8189A3" stroke-width="1.5" stroke-dasharray="2 4"/>
  <text x="2" y="14" fill="#E8432E" font-size="10" font-weight="800" font-family="Archivo" letter-spacing="1">QUEEN</text>
  <text x="2" y="${H-4}" fill="#F3B62F" font-size="10" font-weight="800" font-family="Archivo" letter-spacing="1">MINORS</text>
  <rect x="${p2.at(-1)[0]}" y="${H/2}" width="2" height="${H/2}" fill="#F1ECDF"/>
  <text x="${p2.at(-1)[0]+10}" y="${H-4}" fill="#F1ECDF" font-size="11" font-weight="800" font-family="Archivo">MATE · MOVE 47</text>
  <text x="${W+32}" y="${H/2-7}" fill="#8189A3" font-size="10" font-weight="700" font-family="Archivo" text-anchor="end">game 1 · draw · move 64</text>
 </svg></section>
<section class="rows">
 <div><b>½–½</b><span>Game 1 · draw by repetition</span><span class="dim">64 moves</span></div>
 <div><b style="color:var(--saf)">0–1</b><span>Game 2 · Three Minors, checkmate</span><span class="dim">47 moves</span></div></section>
<div class="acts"><a class="cta">Share card <span>→</span></a><a class="cta o">Rematch</a></div>
${tabs('Battle')}`);
export default {home,army,result};
