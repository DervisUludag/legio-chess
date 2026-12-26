// C1 — GRID NORTH: the war room / tactical map
import {board,START,pc,G1,G2,pts,line,page} from './lib.mjs';
const FONTS='family=Big+Shoulders+Display:wght@600;800;900&family=IBM+Plex+Mono:wght@400;500;600';
const CSS=`
:root{--bg:#090E11;--panel:#0E161A;--line:#22333B;--ink:#DDE9E5;--dim:#6C8389;--blu:#5AD8CA;--red:#FF5630;--l:#93AAA9;--d:#4A636C}
body{background:var(--bg);color:var(--ink);font-family:"IBM Plex Mono",monospace;font-size:10px;letter-spacing:.06em;text-transform:uppercase;
 background-image:linear-gradient(#131f25 1px,transparent 1px),linear-gradient(90deg,#131f25 1px,transparent 1px);background-size:26px 26px;background-position:-1px 8px}
.D{font-family:"Big Shoulders Display",sans-serif;letter-spacing:.01em;line-height:.84}
.strip{position:absolute;top:0;left:0;right:0;height:34px;padding:0 16px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line);background:var(--bg);color:var(--dim)}
.strip b{color:var(--ink);font-weight:600}.strip .live{color:var(--blu)}.strip .live:before{content:"";display:inline-block;width:6px;height:6px;background:var(--blu);margin-right:6px}
.tabs{position:absolute;left:0;right:0;bottom:0;height:60px;display:grid;grid-template-columns:repeat(4,1fr);border-top:1px solid var(--line);background:var(--bg)}
.tabs a{display:flex;flex-direction:column;justify-content:center;padding-left:14px;border-right:1px solid var(--line);color:var(--dim);font-weight:500;font-size:11px;gap:4px}
.tabs a small{font-size:9px;opacity:.7}.tabs a.on{color:var(--bg);background:var(--red)}.tabs a.on small{opacity:.8}
.blu{color:var(--blu)}.red{color:var(--red)}.dim{color:var(--dim)}
.pw{color:#F6FBF9;text-shadow:0 1px 0 #0b1316,0 -1px 0 #0b1316,1px 0 0 #0b1316,-1px 0 0 #0b1316,0 2px 3px rgba(0,0,0,.5)}
.pb{color:#0A1114;text-shadow:0 1px 0 rgba(221,233,229,.55),0 -1px 0 rgba(221,233,229,.35),1px 0 0 rgba(221,233,229,.35),-1px 0 0 rgba(221,233,229,.35)}
.sq.l{background:var(--l)}.sq.d{background:var(--d)}
.map{position:relative}.map .bd{width:100%;height:100%;outline:1px solid var(--ink)}
.map .bd:after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(rgba(9,14,17,.28) 1px,transparent 1px),linear-gradient(90deg,rgba(9,14,17,.28) 1px,transparent 1px);background-size:12.5% 12.5%}
.cnr{position:absolute;width:12px;height:12px;border:2px solid var(--red)}
.cnr.a{left:-5px;top:-5px;border-right:0;border-bottom:0}.cnr.b{right:-5px;top:-5px;border-left:0;border-bottom:0}.cnr.c{left:-5px;bottom:-5px;border-right:0;border-top:0}.cnr.e{right:-5px;bottom:-5px;border-left:0;border-top:0}
.btn{display:flex;align-items:center;justify-content:space-between;height:48px;padding:0 16px;background:var(--red);color:#0B0705;font-family:"Big Shoulders Display";font-weight:900;font-size:24px;letter-spacing:.03em}
.btn.o{background:transparent;color:var(--ink);border:1px solid var(--ink)}
.btn i{font-style:normal;font-family:"IBM Plex Mono";font-size:11px;font-weight:600}
`;
const strip=(l,r)=>`<div class="strip"><span><b>Chess Legion</b> // ${l}</span><span class="live">${r}</span></div>`;
const tabs=on=>`<nav class="tabs">${[['01','Battle'],['02','Play'],['03','Learn'],['04','Share']].map(([n,t])=>`<a class="${t===on?'on':''}"><small>${n}</small>${t}</a>`).join('')}</nav>`;
const corners='<b class="cnr a"></b><b class="cnr b"></b><b class="cnr c"></b><b class="cnr e"></b>';

const home=page('Chess Legion — Ops Room',FONTS,CSS+`
.ttl{position:absolute;left:16px;top:52px;font-weight:900;font-size:104px}
.ttl span{display:block}.ttl .o{color:transparent;-webkit-text-stroke:1.5px var(--ink)}
.side{position:absolute;right:16px;top:60px;text-align:right;line-height:1.9;color:var(--dim)}
.op{position:absolute;left:16px;right:16px;top:246px;height:258px;border:1px solid var(--line);background:var(--panel)}
.op .hd{height:26px;display:flex;justify-content:space-between;align-items:center;padding:0 10px;border-bottom:1px solid var(--line);color:var(--dim)}
.op .map{position:absolute;left:14px;top:40px;width:132px;height:132px;font-size:14px}
.op .tx{position:absolute;left:164px;top:38px;right:10px}
.op h2{font-weight:800;font-size:38px;margin:0 0 12px}
.op .row{display:flex;justify-content:space-between;border-top:1px solid var(--line);padding:5px 0;font-weight:500}
.op .btn{position:absolute;left:-1px;right:-1px;bottom:-1px}
.cmd{position:absolute;left:16px;right:16px;top:522px}
.cmd .r{display:grid;grid-template-columns:34px 1fr auto;align-items:center;height:78px;border-top:1px solid var(--line)}
.cmd .r:last-child{border-bottom:1px solid var(--line)}
.cmd .n{color:var(--dim)}.cmd h3{font-weight:800;font-size:30px;margin-bottom:6px}
.cmd p{color:var(--dim);text-transform:none;letter-spacing:.01em;font-size:11px}
.cmd .go{font-size:16px;color:var(--ink)}
.lv{display:flex;gap:3px;margin-top:1px}.lv i{font-style:normal;width:17px;height:16px;display:flex;align-items:center;justify-content:center;border:1px solid var(--line);font-size:8px;letter-spacing:0;color:var(--dim)}
.lv i.f{background:var(--ink);color:var(--bg);border-color:var(--ink);font-weight:600}.lv i.c{background:var(--blu);border-color:var(--blu);color:var(--bg);font-weight:600}
`,`
${strip('Ops room','Engine ready')}
<h1 class="D ttl"><span>CHESS</span><span class="o">LEGION</span></h1>
<div class="side">Stockfish 17<br>Levels I–X<br><span class="blu">■</span> White&nbsp; <span class="red">■</span> Black</div>
<section class="op">
 <div class="hd"><span>Operation 007 · from the short</span><span class="red">Who wins?</span></div>
 <div class="map"><div class="bd">${board(START)}</div>${corners}</div>
 <div class="tx"><h2 class="D">QUEEN VS<br>THREE MINORS</h2>
  <div class="row"><span class="blu">White · Queen</span><b>30 pts</b></div>
  <div class="row"><span class="red">Black · Minors</span><b>30 pts</b></div></div>
 <a class="btn">RUN THE BATTLE<i>6 GAMES ▸</i></a>
</section>
<section class="cmd">
 <div class="r"><span class="n">01</span><div><h3 class="D">BATTLE</h3><p>Two unequal armies. The engine fights.</p></div><span class="go">→</span></div>
 <div class="r"><span class="n">02</span><div><h3 class="D">PLAY</h3><div class="lv">${['I','II','III','IV','V','VI','VII','VIII','IX','X'].map((x,i)=>`<i class="${i<4?'f':i===4?'c':''}">${x}</i>`).join('')}</div></div><span class="go">→</span></div>
 <div class="r"><span class="n">03</span><div><h3 class="D">LEARN</h3><p>12 briefings · castling to tactics</p></div><span class="go">→</span></div>
</section>
${tabs('')}`);

const unit=(k,cost,n,on)=>`<div class="u ${on?'on':''}"><span class="pc pw">${k}</span><b>${cost}</b><em>×${n}</em></div>`;
const army=page('Chess Legion — Order of Battle',FONTS,CSS+`
.hd1{position:absolute;left:16px;top:46px}.hd1 h1{font-weight:900;font-size:38px;margin-top:5px}
.bud{position:absolute;right:16px;top:46px;text-align:right;color:var(--dim);line-height:1.7}
.forces{position:absolute;left:16px;right:16px;top:106px;display:grid;grid-template-columns:1fr 1fr;border:1px solid var(--line);background:var(--panel)}
.f{padding:8px 10px 9px;border-top:3px solid var(--blu)}.f+.f{border-left:1px solid var(--line);border-top-color:var(--red)}
.f h2{font-weight:800;font-size:25px;margin:6px 0 5px}.f .pt{display:flex;justify-content:space-between;align-items:baseline;margin-top:5px}
.f .pt b{font-family:"Big Shoulders Display";font-size:25px;font-weight:900;letter-spacing:0;line-height:.9}
.f .bar{height:5px;margin-top:6px;background:repeating-linear-gradient(90deg,currentColor 0 9.2px,transparent 9.2px 10.9px)}
.gauge{position:absolute;left:16px;right:16px;top:236px;height:24px;display:flex;align-items:center;gap:10px}
.gauge .tr{flex:1;height:9px;position:relative;border-left:1px solid var(--dim);border-right:1px solid var(--dim);background:linear-gradient(var(--line),var(--line)) center/100% 1px no-repeat}
.gauge .tr:before{content:"";position:absolute;left:50%;top:-5px;width:1px;height:19px;background:var(--ink)}
.gauge .tr:after{content:"";position:absolute;left:calc(50% - 5px);top:0;width:11px;height:9px;background:var(--ink)}
.field{position:absolute;left:16px;top:270px;width:358px;height:354px}
.field .map{position:absolute;left:20px;top:0;width:338px;height:338px;font-size:35px}
.rk{position:absolute;left:0;top:0;width:14px;height:338px;display:grid;grid-template-rows:repeat(8,1fr);color:var(--dim)}
.rk i,.fl i{font-style:normal;display:flex;align-items:center;justify-content:center;position:relative}
.rk i:after{content:"";position:absolute;right:-6px;top:50%;width:4px;height:1px;background:var(--dim)}
.fl{position:absolute;left:20px;bottom:0;width:338px;height:12px;display:grid;grid-template-columns:repeat(8,1fr);color:var(--dim)}
.sq.hl:after{content:"";position:absolute;inset:0;border:2px solid var(--red);z-index:1}
.tray{position:absolute;left:16px;right:16px;top:634px}
.tray .t{display:flex;justify-content:space-between;margin-bottom:6px;color:var(--dim)}
.us{display:grid;grid-template-columns:repeat(5,1fr);gap:0;border:1px solid var(--line);background:var(--panel)}
.u{height:50px;position:relative;border-right:1px solid var(--line);display:flex;align-items:center;justify-content:center}
.u:last-child{border:0}.u .pc{font-size:32px;margin-top:6px}.u b{position:absolute;left:5px;top:4px;font-weight:500;color:var(--dim);font-size:9px}
.u em{position:absolute;right:5px;top:4px;font-style:normal;color:var(--blu);font-weight:600;font-size:9px}
.u.on{outline:2px solid var(--blu);outline-offset:-2px;background:#12242a}
.go{position:absolute;left:16px;right:16px;top:722px}
`,`
${strip('Order of battle','Balanced')}
<div class="hd1"><span class="dim">Operation 007 · Queen vs Three Minors</span><h1 class="D">ORDER OF BATTLE</h1></div>
<div class="bud">Budget<br><b style="color:var(--ink)">30 pts / side</b></div>
<section class="forces">
 <div class="f"><span class="blu">■ White · moves first</span><h2 class="D">THE QUEEN</h2><span class="dim">Q + 2R + N + 8P</span>
  <div class="pt"><b>30</b><span class="dim">of 30 pts</span></div><div class="bar blu"></div></div>
 <div class="f"><span class="red">■ Black</span><h2 class="D">THREE MINORS</h2><span class="dim">2R + 2B + 2N + 8P</span>
  <div class="pt"><b>30</b><span class="dim">of 30 pts</span></div><div class="bar red"></div></div>
</section>
<div class="gauge"><span class="blu">+0</span><div class="tr"></div><span class="red">+0</span><b>Even · ±0</b></div>
<section class="field">
 <div class="rk">${[8,7,6,5,4,3,2,1].map(n=>`<i>${n}</i>`).join('')}</div>
 <div class="map"><div class="bd">${board(START,{d1:'hl'})}</div>${corners}</div>
 <div class="fl">${'ABCDEFGH'.split('').map(n=>`<i>${n}</i>`).join('')}</div>
</section>
<section class="tray"><div class="t"><span><b class="blu">Editing · White</b> &nbsp;/&nbsp; Black</span><span>Tap a unit, tap a square</span></div>
 <div class="us">${unit('♛','9 pts',1,1)}${unit('♜','5 pts',2)}${unit('♝','3 pts',0)}${unit('♞','3 pts',1)}${unit('♟︎','1 pt',8)}</div></section>
<a class="btn go">RUN 6 ENGAGEMENTS<i>LEVEL X ▸</i></a>
${tabs('Battle')}`);

const W=318,H=132;const p1=pts(G1,W,H,5,32),p2=pts(G2,W*(47/64),H,5);
const result=page('Chess Legion — After-action report',FONTS,CSS+`
.hd1{position:absolute;left:16px;top:46px;right:16px;display:flex;justify-content:space-between;color:var(--dim)}
.win{position:absolute;left:16px;top:74px;font-weight:800;font-size:30px;color:var(--red)}
.score{position:absolute;left:12px;top:116px;font-weight:900;font-size:196px;letter-spacing:-.02em;line-height:.8}
.score i{font-style:normal;color:var(--dim);font-weight:600;margin:0 2px}
.meta{position:absolute;right:16px;top:122px;width:112px}
.meta div{border-top:1px solid var(--line);padding:7px 0 8px;color:var(--dim)}.meta b{display:block;font-family:"Big Shoulders Display";font-size:27px;font-weight:800;color:var(--ink);letter-spacing:.01em;line-height:1}
.verd{position:absolute;left:16px;right:16px;top:296px;font-weight:800;font-size:34px;border-top:3px solid var(--red);padding-top:10px}
.verd small{display:block;font-family:"IBM Plex Mono";font-size:10px;font-weight:500;letter-spacing:.06em;color:var(--dim);margin-top:9px;line-height:1.3}
.gr{position:absolute;left:16px;right:16px;top:384px;height:188px;border:1px solid var(--line);background:var(--panel)}
.gr .h{height:24px;display:flex;justify-content:space-between;align-items:center;padding:0 10px;border-bottom:1px solid var(--line);color:var(--dim)}
.gr svg{position:absolute;left:30px;top:36px;overflow:visible}
.gr .ax{position:absolute;left:8px;top:32px;height:140px;display:flex;flex-direction:column;justify-content:space-between;color:var(--dim);font-size:9px}
.log{position:absolute;left:16px;right:16px;top:584px}
.log div{display:grid;grid-template-columns:28px 44px 1fr auto;height:34px;align-items:center;border-bottom:1px solid var(--line)}
.log b{font-weight:600}
.acts{position:absolute;left:16px;right:16px;top:676px;display:grid;grid-template-columns:1.25fr 1fr;gap:8px}.acts .btn{padding:0 12px;font-size:22px}
`,`
${strip('After-action report','Complete')}
<div class="hd1"><span>Operation 007 · Queen vs Three Minors</span><span>2 games</span></div>
<div class="D win">THREE MINORS</div>
<div class="D score">1<i>–</i>0</div>
<div class="meta"><div><b>1 DRAW</b>of 2 games</div><div><b>30 : 30</b>points fielded</div><div><b>LEVEL X</b>both sides</div></div>
<h2 class="D verd">THE MINORS HOLD THE LINE.<small>Three Minors 1 – 0 · 1 draw</small></h2>
<section class="gr"><div class="h"><span>Engine evaluation</span><span><span class="dim">— G1</span> &nbsp;<span class="red">— G2</span></span></div>
 <div class="ax"><span class="blu">+5</span><span>0</span><span class="red">−5</span></div>
 <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  ${[0,1,2,3,4].map(i=>`<line x1="0" x2="${W}" y1="${i*H/4}" y2="${i*H/4}" stroke="#22333B" stroke-width="1" ${i===2?'':'stroke-dasharray="2 4"'}/>`).join('')}
  ${[16,32,48,64].map(m=>`<line x1="${m/64*W}" x2="${m/64*W}" y1="0" y2="${H}" stroke="#22333B" stroke-dasharray="2 4"/><text x="${m/64*W}" y="${H+13}" fill="#6C8389" font-size="9" font-family="IBM Plex Mono" text-anchor="middle">${m}</text>`).join('')}
  <line x1="0" x2="${W}" y1="${H/2}" y2="${H/2}" stroke="#6C8389"/>
  <path d="${line(p1)}" fill="none" stroke="#8FA6A6" stroke-width="1.5"/>
  <path d="${line(p2)}L${p2.at(-1)[0]} ${H/2}L0 ${H/2}Z" fill="rgba(255,86,48,.14)"/>
  <path d="${line(p2)}" fill="none" stroke="#FF5630" stroke-width="2.5" stroke-linejoin="round"/>
  <rect x="${p2.at(-1)[0]-4}" y="${H-4}" width="8" height="8" fill="#FF5630"/>
  <text x="${p2.at(-1)[0]+10}" y="${H-1}" fill="#FF5630" font-size="10" font-weight="600" font-family="IBM Plex Mono"># MATE 47</text>
  <text x="6" y="12" fill="#5AD8CA" font-size="9" font-family="IBM Plex Mono">QUEEN AHEAD</text>
 </svg></section>
<section class="log">
 <div><span class="dim">G1</span><b>½–½</b><span>Draw · repetition</span><span class="dim">64 moves</span></div>
 <div><span class="dim">G2</span><b class="red">0–1</b><span>Three Minors · checkmate</span><span class="dim">47 moves</span></div></section>
<div class="acts"><a class="btn">SHARE CARD<i>▸</i></a><a class="btn o">REMATCH<i>×6</i></a></div>
${tabs('Battle')}`);
export default {home,army,result};
