// C4 — COLOURS + LEGION: C3's point-stripe flags with Aquila's bronze, standards and a legion mark
import {board,START,G,G2,pts,line,page} from './lib.mjs';
const FONTS='family=Archivo:wdth,wght@62..125,100..900&family=Instrument+Serif:ital@0;1';
const U={Q:['#E8432E','#0B0E1A',9,'queen'],R:['#2C4BDB','#F1ECDF',5,'rook'],B:['#F3B62F','#0B0E1A',3,'bishop'],N:['#F1ECDF','#0B0E1A',3,'knight'],P:['#3B4152','#F1ECDF',1,'pawn']};
const QUEEN=[['Q',1],['R',2],['N',1],['P',8]],MINORS=[['R',2],['B',2],['N',2],['P',8]];
const BUDGET=30;
// flag scaled against the 30-pt budget; the hatched ground shows through as unspent space. Glyph only where the stripe is wide enough.
const flag=(comp,w,gs=18)=>`<div class="flag">${comp.map(([k,n])=>{const px=U[k][2]*n/BUDGET*w;return `<i style="width:${(U[k][2]*n/BUDGET*100).toFixed(3)}%;background:${U[k][0]};color:${U[k][1]}">${px>=gs+8?`<span class="pc" style="font-size:${gs}px">${G[k]}</span>`:`<span class="pc out" style="color:${U[k][0]}">${G[k]}</span>`}</i>`;}).join('')}</div>`;
const legend=comp=>`<ul class="lg">${comp.map(([k,n])=>`<li><s style="background:${U[k][0]}"></s>${n} ${U[k][3]}${n>1?'s':''} · ${U[k][2]*n} pts</li>`).join('')}</ul>`;
const ROM=['I','II','III','IV','V','VI','VII','VIII','IX','X'];
const MARK=(s=1)=>`<svg class="mark" width="${34*s}" height="${46*s}" viewBox="0 0 34 46" aria-label="Chess Legion"><g fill="none" stroke="#E6C387" stroke-width="2.4" stroke-linecap="square"><path d="M3 9L17 3L31 9"/><path d="M8 13L17 9L26 13"/></g><rect x="15.8" y="3" width="2.4" height="43" fill="#B98B4F"/><rect x="4" y="17" width="26" height="2.4" fill="#B98B4F"/><path d="M6 20h5.5v17l-5.5 -4Z" fill="#E8432E"/><path d="M11.5 20h5.5v21l-5.5 -4Z" fill="#2C4BDB"/><path d="M17 20h5.5v17l-5.5 4Z" fill="#F3B62F"/><path d="M22.5 20h5.5v13l-5.5 4Z" fill="#F1ECDF"/></svg>`;
const CSS=`
:root{--night:#0B0E1A;--ink:#0B0E1A;--iv:#F1ECDF;--verm:#E8432E;--cob:#2C4BDB;--saf:#F3B62F;--gr:#3B4152;--dim:#9AA1B8;--line:#262B3D;--br:#B98B4F;--hi:#E6C387;--pan:#12162A}
body{background:var(--night);color:var(--iv);font-family:Archivo,sans-serif;font-size:13px;font-weight:500}
.X{font-stretch:125%;font-weight:800}.N{font-stretch:62%;font-weight:900;text-transform:uppercase;line-height:.8}
.lab{font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;font-stretch:105%}
.S{font-family:"Instrument Serif",serif;font-style:italic;font-weight:400}.dim{color:var(--dim)}.hi{color:var(--hi)}
.hair{height:1px;background:linear-gradient(90deg,var(--br),rgba(185,139,79,.15))}
.flag{display:flex;width:100%;height:100%;background:repeating-linear-gradient(135deg,#3B4152 0 2px,transparent 2px 7px);box-shadow:inset 0 0 0 1px var(--gr)}
.flag i{font-style:normal;display:flex;align-items:flex-end;justify-content:center;padding-bottom:5px;min-width:0;position:relative}
.flag .pc.out{position:absolute;bottom:100%;left:50%;transform:translateX(-50%);font-size:15px;margin-bottom:2px}
.lg{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:3px 10px;font-size:12px;font-weight:600;line-height:15px}
.lg li{display:flex;align-items:center;gap:6px;white-space:nowrap}.lg s{width:10px;height:10px;flex:none;box-shadow:0 0 0 1px rgba(241,236,223,.35)}
.tabs{position:absolute;left:0;right:0;bottom:0;height:62px;display:grid;grid-template-columns:repeat(4,1fr);border-top:1px solid var(--br);background:var(--night)}
.tabs a{display:flex;align-items:center;justify-content:center;font-stretch:118%;font-weight:800;font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:var(--dim)}
.tabs a.on{background:var(--iv);color:var(--ink)}
.pw{color:#fff;text-shadow:0 1px 0 #0B0E1A,0 -1px 0 #0B0E1A,1px 0 0 #0B0E1A,-1px 0 0 #0B0E1A,1px 1px 0 #0B0E1A,-1px 1px 0 #0B0E1A}
.pb{color:#0B0E1A;text-shadow:0 1px 0 rgba(241,236,223,.8),0 -1px 0 rgba(241,236,223,.55),1px 0 0 rgba(241,236,223,.55),-1px 0 0 rgba(241,236,223,.55)}
.flag .pc,.ch .pc{text-shadow:none}.flag .pc:not(.out),.ch .pc{color:inherit}
.sq.l{background:#D8D2C2}.sq.d{background:#4C5FA3}
.cta{display:flex;align-items:center;justify-content:space-between;height:52px;padding:0 18px;background:var(--iv);color:var(--ink);font-stretch:125%;font-weight:900;font-size:17px;text-transform:uppercase;letter-spacing:-.01em}
.cta.o{background:transparent;color:var(--iv);box-shadow:inset 0 0 0 1.5px var(--br)}
.cta span{font-size:20px;font-weight:500}
.sub{margin-top:8px;font-size:13px;color:var(--dim);display:flex;justify-content:space-between}
.seg{display:grid;grid-template-columns:1fr 1fr;height:36px;box-shadow:inset 0 0 0 1px var(--br)}
.seg a{display:flex;align-items:center;justify-content:center;gap:7px;font-weight:700;font-size:13px;color:var(--dim)}
.seg a.on{background:var(--iv);color:var(--ink)}.seg a b{font-weight:800;font-stretch:112%}
`;
const tabs=on=>`<nav class="tabs">${['Home','Battle','Play','Learn'].map(t=>`<a class="${t===on?'on':''}">${t}</a>`).join('')}</nav>`;

const home=page('Chess Legion',FONTS,CSS+`
.top{position:absolute;left:16px;right:16px;top:16px;display:flex;justify-content:space-between;align-items:flex-start}
h1{position:absolute;left:62px;top:22px;font-size:47px;letter-spacing:-.005em;line-height:.86}
.tag{position:absolute;left:16px;right:16px;top:114px;font-size:23px;line-height:1.1;color:var(--iv)}
.h0{position:absolute;left:16px;right:16px;top:152px}
.ft{position:absolute;left:16px;right:16px;top:166px}
.ft .t{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:5px}.ft h2{font-size:20px;letter-spacing:-.02em;margin-bottom:6px}
.ft .ex{color:var(--dim);font-size:13px;margin-bottom:22px}
.duel{display:grid;grid-template-columns:1fr 1fr;gap:8px;position:relative}
.duel .fw{height:84px}.duel .vs{position:absolute;left:50%;top:24px;width:36px;height:36px;margin-left:-18px;border-radius:50%;background:var(--night);box-shadow:0 0 0 1px var(--br);display:flex;align-items:center;justify-content:center;font-size:19px;padding-bottom:3px;color:var(--hi)}
.duel p{margin-top:7px;display:flex;justify-content:space-between;font-weight:700;font-size:13px}.duel p b{font-weight:800}
.ft .cta{margin-top:14px}
.rw{position:absolute;left:16px;right:16px}
.rw .hd{display:flex;justify-content:space-between;align-items:baseline;padding-top:13px}
.rw h3{font-size:22px;letter-spacing:-.02em;text-transform:uppercase}.rw p{color:var(--dim);font-size:13px}
.stds{display:flex;justify-content:space-between;margin-top:9px;height:50px}
.stds i{font-style:normal;width:31px;height:42px;clip-path:polygon(0 0,100% 0,100% 100%,50% 80%,0 100%);background:#1C2133;color:#A6ADC2;font-weight:800;font-size:12px;font-stretch:80%;display:flex;justify-content:center;padding-top:9px}
.stds i.f{background:var(--br);color:var(--ink)}.stds i.c{background:var(--hi);color:var(--ink);height:50px;font-size:14px;padding-top:10px}
.less{display:flex;gap:3px;margin-top:10px}.less i{flex:1;height:8px;background:#1C2133}.less i.f{background:var(--br)}.less i.c{background:var(--iv)}
`,`
<div class="top">${MARK(1)}<span class="lab dim">Decide in 3</span></div>
<h1 class="N">Chess<br>Legion</h1>
<p class="tag S">Raise two armies. Let the engine judge.</p>
<div class="hair h0"></div>
<section class="ft"><div class="t"><span class="lab hi">Who wins? · N° 007</span><span class="lab dim">30 pts a side</span></div>
 <h2 class="X">Queen vs Three Minors</h2>
 <p class="ex">One queen against two bishops and a knight.</p>
 <div class="duel"><div><div class="fw">${flag(QUEEN,175)}</div><p><span>The Queen</span><b>30 pts</b></p></div>
  <div><div class="fw">${flag(MINORS,175)}</div><p><span>Three Minors</span><b>30 pts</b></p></div><span class="vs S">vs</span></div>
 <a class="cta">Build armies <span>→</span></a>
 <p class="sub"><span>Stockfish plays both sides</span><span>2 games</span></p></section>
<section class="rw" style="top:516px"><div class="hair"></div><div class="hd"><h3 class="X">Play</h3><p>vs Stockfish · level V of X</p></div>
 <div class="stds">${ROM.map((x,i)=>`<i class="${i<4?'f':i===4?'c':''}">${x}</i>`).join('')}</div></section>
<section class="rw" style="top:640px"><div class="hair"></div><div class="hd"><h3 class="X">Learn</h3><p>Castling to tactics · lesson 4 of 12</p></div>
 <div class="less">${Array.from({length:12},(_,i)=>`<i class="${i<3?'f':i===3?'c':''}"></i>`).join('')}</div>
 <p style="margin-top:8px">Next: piece values — why a queen is 9</p></section>
${tabs('Home')}`);

const chip=(k,n,on)=>`<div class="ch ${on?'on':''}" style="background:${U[k][0]};color:${U[k][1]}"><span class="pc">${G[k]}</span><b>${U[k][2]}</b><em>×${n}</em></div>`;
const fblock=(top,side,name,comp,on)=>`<div class="fl ${on?'on':''}" style="top:${top}px"><div class="t"><span><b>${side}</b> · ${name}</span><span><b>30 / 30 pts</b> · 0 unspent</span></div><div class="fw">${flag(comp,358)}</div>${legend(comp)}</div>`;
const army=page('Chess Legion — Raise your colours',FONTS,CSS+`
.hd{position:absolute;left:16px;right:16px;top:14px}.hd h1{font-size:22px;letter-spacing:-.03em;text-transform:uppercase;margin-top:5px;white-space:nowrap}
.seg{position:absolute;left:16px;right:16px;top:66px}
.fl{position:absolute;left:16px;right:16px}.fl .t{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:5px;font-size:13px;color:var(--dim)}
.fl .t b{font-weight:800;color:var(--iv)}.fl .fw{height:34px;margin-bottom:6px}
.fl.on .t span:first-child b{color:var(--hi)}
.rul{position:absolute;left:16px;right:16px;top:216px;height:22px;border-top:1px solid var(--br);background:repeating-linear-gradient(90deg,var(--br) 0 1px,transparent 1px 11.9px) 0 0/100% 5px no-repeat}
.rul span{position:absolute;top:7px;font-size:12px;font-weight:700;color:var(--hi);transform:translateX(-50%)}
.rul span:first-child{transform:none}
.rul em{position:absolute;left:50%;top:7px;transform:translateX(-50%);font-style:normal;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--saf);background:var(--night);padding:0 8px}
.bw{position:absolute;left:16px;top:346px;width:300px;height:300px;background:var(--pan);box-shadow:inset 0 0 0 1.5px var(--br);color:var(--hi)}
.bw .bd{position:absolute;left:22px;top:5px;width:273px;height:273px;font-size:30px}
.bw .rk{position:absolute;left:0;top:5px;width:22px;height:273px;display:grid;grid-template-rows:repeat(8,1fr)}
.bw .fi{position:absolute;left:22px;bottom:1px;width:273px;height:20px;display:grid;grid-template-columns:repeat(8,1fr)}
.bw i.c{font-style:normal;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;font-stretch:110%}
.sq.hl{background:#F6DE9C}
.sq.hl:after{content:"";position:absolute;inset:0;z-index:1;--c:#0B0E1A;background:
 linear-gradient(var(--c),var(--c)) 0 0/11px 3px,linear-gradient(var(--c),var(--c)) 0 0/3px 11px,
 linear-gradient(var(--c),var(--c)) 100% 0/11px 3px,linear-gradient(var(--c),var(--c)) 100% 0/3px 11px,
 linear-gradient(var(--c),var(--c)) 0 100%/11px 3px,linear-gradient(var(--c),var(--c)) 0 100%/3px 11px,
 linear-gradient(var(--c),var(--c)) 100% 100%/11px 3px,linear-gradient(var(--c),var(--c)) 100% 100%/3px 11px;background-repeat:no-repeat}
.chips{position:absolute;left:322px;top:346px;width:52px;height:300px;display:grid;grid-template-rows:repeat(5,1fr);gap:4px}
.ch{position:relative}.ch .pc{position:absolute;left:4px;bottom:4px;font-size:25px}.ch b{position:absolute;right:5px;top:3px;font-size:14px;font-weight:900;font-stretch:110%}
.ch em{position:absolute;right:4px;bottom:4px;font-style:normal;font-weight:800;font-size:12px}
.ch.on{box-shadow:0 0 0 2px var(--night),0 0 0 4px var(--hi)}
.go{position:absolute;left:16px;right:16px;top:660px}
`,`
<div class="hd"><span class="lab dim">Queen vs Three Minors</span><h1 class="X">Raise your colours</h1></div>
<div class="seg"><a class="on"><span class="pc">${G.K}</span><b>Editing White</b></a><a><span class="pc">${G.K}</span>Black</a></div>
${fblock(114,'White','The Queen',QUEEN,1)}
<div class="rul"><span style="left:0">0</span><span style="left:33.33%">10</span><span style="left:66.66%">20</span><span style="left:100%;transform:translateX(-100%)">30</span><em>= Level</em></div>
${fblock(246,'Black','Three Minors',MINORS)}
<div class="bw"><div class="rk">${[8,7,6,5,4,3,2,1].map(n=>`<i class="c">${n}</i>`).join('')}</div><div class="bd">${board(START,{d1:'hl'})}</div><div class="fi">${'abcdefgh'.split('').map(n=>`<i class="c">${n}</i>`).join('')}</div></div>
<div class="chips">${chip('Q',1,1)}${chip('R',2)}${chip('B',0)}${chip('N',1)}${chip('P',8)}</div>
<div class="go"><a class="cta">Run 2 games <span>→</span></a><p class="sub"><span>Stockfish plays both sides · level X</span><span>Queen on d1</span></p></div>
${tabs('Battle')}`);

const W=318,H=96,MOVES=47;const p2=pts(G2,W,H,5);const area=`${line(p2)}L${W} ${H/2}L0 ${H/2}Z`;
const result=page('Chess Legion — Result',FONTS,CSS+`
.hd{position:absolute;left:16px;right:16px;top:14px;display:flex;justify-content:space-between}
.who{position:absolute;left:16px;top:38px;font-size:20px;letter-spacing:-.02em;text-transform:uppercase;color:var(--hi)}
.pod{position:absolute;left:16px;right:16px;top:60px;height:232px;display:grid;grid-template-columns:172px 60px 1fr;gap:8px;align-items:end}
.col{display:flex;flex-direction:column}.col .n{font-size:150px;letter-spacing:-.03em;margin-bottom:8px;line-height:.74}
.col.l .n{color:transparent;-webkit-text-stroke:2px var(--dim);margin-bottom:24px}
.col .fw{height:84px}.col.l .fw{height:36px}.col p{margin-top:7px;font-weight:800;font-size:12px;font-stretch:108%;text-transform:uppercase;white-space:nowrap}
.col.d .fw{height:36px}.col.d p,.col.l p{color:var(--dim)}
.verd{position:absolute;left:16px;right:16px;top:300px}.verd h2{font-size:46px;line-height:.95;letter-spacing:-.01em}
.verd .lab{display:block;margin-top:7px;color:var(--saf)}
.gr{position:absolute;left:16px;right:16px;top:388px;height:246px}
.gr .t{display:flex;justify-content:space-between;align-items:baseline;padding:11px 0 9px}
.gr .seg a{font-size:12.5px}
.gr svg{position:absolute;left:36px;top:92px;overflow:visible}
.gr .ax{position:absolute;left:0;top:86px;height:108px;display:flex;flex-direction:column;justify-content:space-between;font-size:12px;font-weight:800}
.gr .cap{position:absolute;left:0;right:0;top:224px;display:flex;justify-content:space-between;font-size:13px;font-weight:600}
.acts{position:absolute;left:16px;right:16px;top:658px;display:grid;grid-template-columns:1.15fr 1fr;gap:8px}.acts .cta{font-size:15px;padding:0 14px}
.acts .sub{grid-column:1/3;margin-top:2px}
`,`
<div class="hd"><span class="lab dim">Queen vs Three Minors</span><span class="lab dim">2 games · level X</span></div>
<div class="who X">Three Minors win</div>
<section class="pod">
 <div class="col w"><span class="N n">1</span><div class="fw">${flag(MINORS,172)}</div><p>Three Minors</p></div>
 <div class="col d"><div class="fw flag"></div><p>1 draw</p></div>
 <div class="col l"><span class="N n">0</span><div class="fw">${flag(QUEEN,110,14)}</div><p>The Queen</p></div>
</section>
<div class="verd"><h2 class="S">The Minors hold.</h2><span class="lab">Three Minors 1 – 0 · 1 draw</span></div>
<section class="gr"><div class="hair"></div><div class="t"><span class="lab">Who was ahead</span><span class="dim" style="font-size:12px">engine evaluation</span></div>
 <div class="seg"><a>Game 1 · draw</a><a class="on"><b>Game 2 · Minors won</b></a></div>
 <div class="ax"><span style="color:#F0604C">+5</span><span class="dim">0</span><span style="color:var(--saf)">−5</span></div>
 <svg width="${W}" height="${H+22}" viewBox="0 0 ${W} ${H+22}">
  <defs><clipPath id="up"><rect width="${W}" height="${H/2}"/></clipPath><clipPath id="dn"><rect y="${H/2}" width="${W}" height="${H/2}"/></clipPath></defs>
  <path d="${area}" fill="#E8432E" clip-path="url(#up)"/><path d="${area}" fill="#F3B62F" clip-path="url(#dn)"/>
  <line x1="0" x2="${W}" y1="${H/2}" y2="${H/2}" stroke="#F1ECDF" stroke-width="1.5"/>
  ${Array.from({length:MOVES+1},(_,m)=>m%5===0?`<line x1="${(m/MOVES*W).toFixed(1)}" x2="${(m/MOVES*W).toFixed(1)}" y1="${H}" y2="${H+(m%10===0?7:4)}" stroke="#B98B4F" stroke-width="1"/>`:'').join('')}
  <line x1="0" x2="${W}" y1="${H}" y2="${H}" stroke="#B98B4F"/>
  ${[10,20,30,40].map(m=>`<text x="${(m/MOVES*W).toFixed(1)}" y="${H+20}" fill="#9AA1B8" font-size="12" font-weight="700" font-family="Archivo" text-anchor="middle">${m}</text>`).join('')}
  <text x="0" y="${H+20}" fill="#9AA1B8" font-size="12" font-weight="700" font-family="Archivo">move</text>
  <text x="${W}" y="${H+20}" fill="#F1ECDF" font-size="12" font-weight="800" font-family="Archivo" text-anchor="end">47 #</text>
  <text x="58" y="12" fill="#F0604C" font-size="12" font-weight="800" font-family="Archivo" letter-spacing=".6">QUEEN AHEAD</text>
  <text x="4" y="${H-6}" fill="#F3B62F" font-size="12" font-weight="800" font-family="Archivo" letter-spacing=".6">MINORS AHEAD</text>
 </svg>
 <div class="cap"><span>Black (Three Minors) won by checkmate</span><span class="dim">47 moves</span></div></section>
<div class="acts"><a class="cta">Share card <span>→</span></a><a class="cta o">Rematch</a><p class="sub"><span>Game 1: draw by repetition, 64 moves</span><span>2 games</span></p></div>
${tabs('Battle')}`);
export default {home,army,result};
