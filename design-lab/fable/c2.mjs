// C2 — AQUILA: legion standards, bronze and oxblood
import {board,START,G,G1,G2,pts,line,page} from './lib.mjs';
const FONTS='family=Cinzel:wght@500;700;900&family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500;1,600';
const NOISE=`url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' seed='4'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 .85  0 0 0 0 .7  0 0 0 .09 0'/></filter><rect width='220' height='220' filter='url(%23n)'/></svg>")`;
const BRZ='linear-gradient(135deg,#6E4B22 0%,#D8B172 22%,#8C6331 46%,#C99C5C 70%,#5F411D 100%)';
const CSS=`
:root{--bg:#110607;--ox:#6B1220;--ox2:#8F1C2E;--br:#B98B4F;--hi:#E6C387;--bone:#EBE0CA;--dim:#927D6A;--verd:#6FA896}
body{background:${NOISE},radial-gradient(120% 60% at 30% 0%,#3A0D14 0%,#1A090B 45%,#110607 100%);color:var(--bone);font-family:"Cormorant Garamond",serif;font-size:16px;font-weight:500}
.C{font-family:Cinzel,serif}.lab{font-family:Cinzel,serif;font-size:9.5px;letter-spacing:.24em;text-transform:uppercase;color:var(--br);font-weight:700}
.it{font-style:italic}.dim{color:var(--dim)}
.tabs{position:absolute;left:0;right:0;bottom:0;height:62px;display:grid;grid-template-columns:repeat(4,1fr);background:#0C0405;border-top:1px solid #3B2415}
.tabs:before{content:"";position:absolute;left:0;right:0;top:3px;height:1px;background:#3B2415}
.tabs a{font-family:Cinzel;font-size:11px;letter-spacing:.2em;text-transform:uppercase;font-weight:700;color:var(--dim);display:flex;align-items:center;justify-content:center;position:relative}
.tabs a.on{color:var(--hi)}.tabs a.on:before{content:"";position:absolute;top:-4px;left:50%;width:9px;height:9px;margin-left:-4.5px;background:var(--hi);transform:rotate(45deg)}
.pw{color:#FCF6E8;text-shadow:0 1px 0 #2a1208,0 -1px 0 #2a1208,1px 0 0 #2a1208,-1px 0 0 #2a1208,0 3px 3px rgba(20,5,5,.45)}
.pb{color:#170A0A;text-shadow:0 1px 0 rgba(235,224,202,.5),0 -1px 0 rgba(235,224,202,.3),1px 0 0 rgba(235,224,202,.3),-1px 0 0 rgba(235,224,202,.3)}
.sq.l{background:#E4D6BA}.sq.d{background:#7C1828}
.frame{position:relative;background:${BRZ};box-shadow:0 18px 40px rgba(0,0,0,.6),inset 0 0 0 1px #F1D49C,inset 0 0 0 2px #4A3014}
.frame .bd{position:absolute;box-shadow:0 0 0 1px #3A2410,inset 0 0 18px rgba(30,5,8,.5)}
.frame .bd:after{content:"";position:absolute;inset:0;background:${NOISE};mix-blend-mode:multiply;opacity:.8;pointer-events:none}
.frame .rk,.frame .fl{position:absolute;display:grid;font-family:Cinzel;font-weight:900;color:#3A2410;text-shadow:0 1px 0 rgba(255,230,180,.45)}
.frame i{font-style:normal;display:flex;align-items:center;justify-content:center}
.banner{position:absolute;clip-path:polygon(0 0,100% 0,100% 100%,50% calc(100% - 22px),0 100%);background:linear-gradient(90deg,rgba(0,0,0,.28),transparent 22%,rgba(255,255,255,.06) 50%,transparent 78%,rgba(0,0,0,.3)),linear-gradient(#8F1C2E,#5A0E1A)}
.banner:before{content:"";position:absolute;inset:5px 5px 0 5px;border:1px solid var(--br);border-bottom:0;opacity:.8}
.rod{position:absolute;height:6px;background:${BRZ};box-shadow:0 2px 4px rgba(0,0,0,.5)}
.shield{position:relative;width:54px;height:66px;flex:none;clip-path:path("M0 0H54V34C54 50 40 60 27 66C14 60 0 50 0 34Z");background:${BRZ}}
.shield b{position:absolute;inset:2.5px;clip-path:path("M0 0H49V32C49 46 36 56 24.5 61C13 56 0 46 0 32Z");display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:Cinzel;font-weight:900;font-size:22px;padding-bottom:8px}
.shield.w b{background:linear-gradient(#F0E6D1,#CDBD9C);color:#3A0D14}.shield.k b{background:linear-gradient(#35121A,#1A0709);color:var(--hi)}
.cta{display:flex;align-items:center;justify-content:center;gap:12px;height:50px;font-family:Cinzel;font-weight:900;font-size:15px;letter-spacing:.22em;text-transform:uppercase;color:#FCEFD6;background:linear-gradient(#93202F,#5E0F1B);box-shadow:inset 0 0 0 1px #C89C5D,inset 0 0 0 4px #5E0F1B,inset 0 0 0 5px rgba(200,156,93,.55),0 10px 24px rgba(0,0,0,.5)}
.cta.o{background:transparent;color:var(--hi);box-shadow:inset 0 0 0 1px var(--br)}
.rule{height:1px;background:linear-gradient(90deg,var(--br),transparent)}
`;
const tabs=on=>`<nav class="tabs">${['Battle','Play','Learn','Share'].map(t=>`<a class="${t===on?'on':''}">${t}</a>`).join('')}</nav>`;
const ROM=['I','II','III','IV','V','VI','VII','VIII','IX','X'];
const frame=(size,pad,fs,mark)=>`<div class="frame" style="width:${size}px;height:${size}px">
 <div class="bd" style="left:${pad}px;top:${pad}px;width:${size-2*pad}px;height:${size-2*pad}px;font-size:${fs}px">${board(START,mark)}</div>
 <div class="rk" style="left:0;top:${pad}px;width:${pad}px;height:${size-2*pad}px;grid-template-rows:repeat(8,1fr);font-size:${pad*.34}px">${ROM.slice(0,8).reverse().map(x=>`<i>${x}</i>`).join('')}</div>
 <div class="fl" style="left:${pad}px;bottom:0;height:${pad}px;width:${size-2*pad}px;grid-template-columns:repeat(8,1fr);font-size:${pad*.5}px">${'ABCDEFGH'.split('').map(x=>`<i>${x}</i>`).join('')}</div></div>`;

const home=page('Chess Legion',FONTS,CSS+`
.top{position:absolute;left:20px;top:22px}
.rod{left:262px;top:0;width:128px}.banner.b1{left:276px;top:4px;width:94px;height:226px;display:flex;flex-direction:column;align-items:center;padding-top:26px;color:var(--hi)}
.b1 .pc{font-size:50px;color:var(--hi);text-shadow:0 2px 0 rgba(0,0,0,.35)}.b1 .C{font-weight:900;font-size:22px;letter-spacing:.12em;margin-top:10px}.b1 .lab{font-size:7.5px;margin-top:8px;color:var(--hi);opacity:.85}
h1{position:absolute;left:20px;top:64px;font-family:Cinzel;font-weight:900;font-size:56px;line-height:.98;letter-spacing:.02em;color:var(--bone);text-shadow:0 2px 0 rgba(0,0,0,.5)}
h1 span{display:block;color:transparent;background:${BRZ};-webkit-background-clip:text;background-clip:text;text-shadow:none}
.tag{position:absolute;left:20px;top:188px;width:236px;font-size:20px;line-height:1.15;font-style:italic;color:#CDBFA8}
.plq{position:absolute;left:20px;right:20px;top:262px;height:228px;box-shadow:inset 0 0 0 1px var(--br),inset 0 0 0 5px #160809,inset 0 0 0 6px rgba(185,139,79,.45);background:linear-gradient(#1E0B0D,#150708);padding:20px 22px}
.plq .vs{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;margin-top:14px}
.plq h2{font-family:Cinzel;font-weight:700;font-size:23px;line-height:1.05;letter-spacing:.02em}
.plq .r{text-align:right}.plq .v{font-style:italic;font-size:22px;color:var(--br);padding:0 10px}
.plq .pt{font-family:Cinzel;font-size:11px;letter-spacing:.16em;color:var(--dim);margin-top:7px;font-weight:700}.plq .pt b{color:var(--hi);font-size:15px;font-weight:900}
.plq .cta{position:absolute;left:22px;right:22px;bottom:20px}
.plq .src{position:absolute;right:22px;top:20px}
.sec{position:absolute;left:20px;right:20px}
.sec h3{font-family:Cinzel;font-weight:700;font-size:20px;letter-spacing:.04em;display:flex;justify-content:space-between;align-items:baseline}
.sec h3 em{font-family:"Cormorant Garamond";font-size:16px;color:var(--dim);font-weight:500}
.stds{display:flex;justify-content:space-between;margin-top:12px}
.stds i{font-style:normal;width:29px;height:42px;clip-path:polygon(0 0,100% 0,100% 100%,50% 80%,0 100%);background:#2A1114;color:var(--dim);font-family:Cinzel;font-weight:700;font-size:10px;display:flex;justify-content:center;padding-top:9px}
.stds i.f{background:linear-gradient(#8F1C2E,#5A0E1A);color:#F3DDB4}.stds i.c{background:${BRZ};color:#2A1208;font-weight:900;height:50px}
`,`
<div class="lab top">Decide in 3 · Who wins?</div>
<div class="rod"></div><div class="banner b1"><span class="pc">${G.N}</span><span class="C">C·L</span><span class="lab">Est. MMXXVI</span></div>
<h1>Chess<span>Legion</span></h1>
<p class="tag">Raise two armies.<br>Let the engine pass judgment.</p>
<section class="plq"><span class="lab">The day's engagement</span><span class="lab src dim" style="color:var(--dim)">N° VII</span>
 <div class="vs"><div><h2>The<br>Queen</h2><div class="pt"><b>30</b> pts · White</div></div><span class="v">against</span><div class="r"><h2>Three<br>Minors</h2><div class="pt">Black · <b>30</b> pts</div></div></div>
 <a class="cta">To battle <span style="font-size:11px;opacity:.8">VI games</span></a>
</section>
<section class="sec" style="top:514px"><div class="rule" style="margin-bottom:14px"></div>
 <h3>Play <em>against Stockfish, ranks I–X</em></h3>
 <div class="stds">${ROM.map((x,i)=>`<i class="${i<4?'f':i===4?'c':''}">${x}</i>`).join('')}</div></section>
<section class="sec" style="top:668px"><div class="rule" style="margin-bottom:14px"></div>
 <h3>Learn <em>the drill · lesson IV of XII</em></h3>
 <p class="it dim" style="margin-top:4px;font-size:17px">Castling, notation, piece values, tactics.</p></section>
${tabs('')}`);

const tok=(g,rom,n,on)=>`<div class="tk ${on?'on':''}"><div class="shield w"><b><span class="pc" style="font-size:30px;color:#3A0D14">${g}</span></b></div><span class="C c">${rom}</span><span class="n">${n?'×'+n:'—'}</span></div>`;
const army=page('Chess Legion — Muster',FONTS,CSS+`
.hd{position:absolute;left:20px;right:20px;top:22px}.hd h1{font-family:Cinzel;font-weight:900;font-size:27px;letter-spacing:.03em;margin-top:8px}
.sides{position:absolute;left:20px;right:20px;top:88px;display:grid;grid-template-columns:1fr 44px 1fr;align-items:center}
.sd{display:flex;gap:8px;align-items:center}.sd.r{flex-direction:row-reverse;text-align:right}
.sd h2{font-family:Cinzel;font-weight:700;font-size:13.5px;line-height:1.1;margin:3px 0 2px}.sd p{font-size:13.5px;color:var(--dim);font-style:italic;line-height:1;white-space:nowrap}.sd h2{white-space:nowrap}
.sd .lab{font-size:8px}
.scale{position:relative;height:66px}.scale:before{content:"";position:absolute;left:4px;right:4px;top:22px;height:2px;background:var(--hi)}
.scale:after{content:"";position:absolute;left:50%;top:24px;margin-left:-8px;border:8px solid transparent;border-bottom:14px solid var(--br);border-top:0}
.scale i{position:absolute;top:17px;width:1px;height:12px;background:var(--hi)}.scale span{position:absolute;left:0;right:0;top:44px;text-align:center}
.bw{position:absolute;left:25px;top:170px}
.sq.hl{box-shadow:inset 0 0 0 2px var(--hi)}
.tray{position:absolute;left:20px;right:20px;top:528px}
.tray .t{display:flex;justify-content:space-between;align-items:baseline}
.tks{display:grid;grid-template-columns:repeat(5,1fr);margin-top:10px}
.tk{display:flex;flex-direction:column;align-items:center;gap:3px}.tk .c{font-size:11px;font-weight:700;color:var(--br);letter-spacing:.1em}
.tk .n{font-style:italic;font-size:15px;line-height:.9;color:var(--bone)}
.tk.on .shield{background:#F6DFAE;filter:drop-shadow(0 0 8px rgba(230,195,135,.7))}.tk:not(.on) .shield{opacity:.86}
.go{position:absolute;left:20px;right:20px;top:706px}
`,`
<div class="hd"><span class="lab">Queen against Three Minors</span><h1>Muster the Legions</h1></div>
<section class="sides">
 <div class="sd"><div class="shield w"><b>30</b></div><div><span class="lab">White</span><h2>The Queen</h2><p>Q · 2R · N · 8P</p></div></div>
 <div class="scale"><i style="left:4px"></i><i style="right:4px"></i><span class="lab" style="color:var(--verd)">Even</span></div>
 <div class="sd r"><div class="shield k"><b>30</b></div><div><span class="lab">Black</span><h2>Three Minors</h2><p>2R · 2B · 2N · 8P</p></div></div>
</section>
<div class="bw">${frame(340,19,35,{d1:'hl'})}</div>
<section class="tray"><div class="t"><span class="lab">The cohorts · White</span><span class="it dim" style="font-size:15px">30 of 30 points spent</span></div>
 <div class="tks">${tok(G.Q,'IX',1,1)}${tok(G.R,'V',2)}${tok(G.B,'III',0)}${tok(G.N,'III',1)}${tok(G.P,'I',8)}</div></section>
<a class="cta go">Sound the advance <span style="font-size:11px;opacity:.8">VI games</span></a>
${tabs('Battle')}`);

const W=310,H=96;const p1=pts(G1,W,H,5,32),p2=pts(G2,W*(47/64),H,5);
const result=page('Chess Legion — The Verdict',FONTS,CSS+`
.rod{left:0;top:0;width:390px}
.banner.win{left:20px;top:4px;width:82px;height:232px;display:flex;flex-direction:column;align-items:center;padding-top:22px;color:var(--hi)}
.banner.los{right:20px;top:4px;width:82px;height:140px;display:flex;flex-direction:column;align-items:center;padding-top:22px;background:linear-gradient(#2B1215,#1C0A0C);color:var(--dim)}
.banner.los:before{opacity:.3}
.banner .pc{font-size:30px;line-height:1.02;text-shadow:0 2px 0 rgba(0,0,0,.35)}.banner .lab{font-size:7.5px;color:inherit;margin-top:8px;text-align:center;line-height:1.5}
.banner .C.n{font-weight:900;font-size:34px;margin-top:6px}
.mid{position:absolute;left:102px;right:102px;top:30px;text-align:center}
.score{font-family:Cinzel;font-weight:900;font-size:76px;line-height:1;margin-top:20px;color:var(--bone);letter-spacing:-.02em;text-shadow:0 3px 0 rgba(0,0,0,.5)}
.score i{font-style:normal;color:var(--br);font-weight:500;font-size:50px;vertical-align:10px;margin:0 2px}
.mid p{font-style:italic;font-size:18px;color:#CDBFA8;margin-top:4px}
.verd{position:absolute;left:20px;right:20px;top:254px}
.verd h2{font-style:italic;font-weight:600;font-size:37px;line-height:.98;letter-spacing:-.01em}
.verd .lab{display:block;margin-top:12px}
.tab{position:absolute;left:20px;right:20px;top:378px;height:176px;box-shadow:inset 0 0 0 1px var(--br),inset 0 0 0 5px #160809,inset 0 0 0 6px rgba(185,139,79,.45);background:linear-gradient(#1E0B0D,#150708);padding:16px 20px}
.tab .t{display:flex;justify-content:space-between}.tab svg{position:absolute;left:20px;top:44px;overflow:visible}
.rows{position:absolute;left:20px;right:20px;top:566px}
.rows div{display:grid;grid-template-columns:30px 1fr auto;align-items:baseline;height:36px;border-bottom:1px solid #3B2415;padding-top:8px;font-size:17px}
.rows .C{font-weight:900;color:var(--br);font-size:12px}
.acts{position:absolute;left:20px;right:20px;top:672px;display:grid;grid-template-columns:1.2fr 1fr;gap:10px}.acts .cta{font-size:12px;letter-spacing:.18em}
`,`
<div class="rod"></div>
<div class="banner win"><span class="pc">${G.B}</span><span class="pc">${G.N}</span><span class="pc">${G.B}</span><span class="C n">1</span><span class="lab">Victor<br>Three<br>Minors</span></div>
<div class="banner los"><span class="pc">${G.Q}</span><span class="C n" style="font-size:26px">0</span><span class="lab">The Queen</span></div>
<div class="mid"><span class="lab">The verdict</span><div class="score">1<i>–</i>0</div><p>and one draw</p></div>
<div class="verd"><h2>The Three Minors<br>hold the field.</h2><span class="lab">Three Minors 1 – 0 · 1 draw · 30 pts a side</span></div>
<section class="tab"><div class="t"><span class="lab">Fortunes of the field</span><span class="it dim" style="font-size:14px;margin-top:-4px">engine evaluation</span></div>
 <svg width="${W}" height="${H+16}" viewBox="0 0 ${W} ${H+16}">
  <defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset=".5" stop-color="#8F1C2E" stop-opacity="0"/><stop offset="1" stop-color="#B0263A" stop-opacity=".75"/></linearGradient></defs>
  <line x1="0" x2="${W}" y1="${H/2}" y2="${H/2}" stroke="#5B4226"/>
  ${[16,32,48,64].map((m,i)=>`<line x1="${m/64*W}" x2="${m/64*W}" y1="${H/2-4}" y2="${H/2+4}" stroke="#B98B4F"/><text x="${m/64*W}" y="${H+15}" fill="#927D6A" font-size="9" font-weight="700" font-family="Cinzel" text-anchor="${i===3?'end':'middle'}">${['XVI','XXXII','',''][i]}</text>`).join('')}
  <path d="${line(p2)}L${p2.at(-1)[0]} ${H/2}L0 ${H/2}Z" fill="url(#g)"/>
  <path d="${line(p1)}" fill="none" stroke="#927D6A" stroke-width="1.2" stroke-dasharray="3 3"/>
  <path d="${line(p2)}" fill="none" stroke="#E6C387" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M${p2.at(-1)[0]} ${H-7}l6 7l-6 7l-6 -7Z" fill="#E6C387"/>
  <text x="${p2.at(-1)[0]+11}" y="${H+4}" fill="#E6C387" font-size="15" font-style="italic" font-family="Cormorant Garamond">mate, move 47</text>
  <text x="0" y="9" fill="#927D6A" font-size="9" font-weight="700" letter-spacing="1.5" font-family="Cinzel">QUEEN AHEAD</text>
  <text x="0" y="${H-18}" fill="#C0485A" font-size="9" font-weight="700" letter-spacing="1.5" font-family="Cinzel">MINORS AHEAD</text>
 </svg></section>
<section class="rows">
 <div><span class="C">I</span><span>Drawn by repetition</span><span class="it dim">64 moves</span></div>
 <div><span class="C">II</span><span>Three Minors, by checkmate</span><span class="it dim">47 moves</span></div></section>
<div class="acts"><a class="cta">Carve the card</a><a class="cta o">Fight again</a></div>
${tabs('Battle')}`);
export default {home,army,result};
