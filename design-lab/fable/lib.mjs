// Shared helpers for the three concepts (static mockup generator).
export const G = {K:'♚',Q:'♛',R:'♜',B:'♝',N:'♞',P:'♟︎'};
const files='abcdefgh';
export const START = (()=>{const p={a1:'wR',b1:'wN',d1:'wQ',e1:'wK',h1:'wR',a8:'bR',b8:'bN',c8:'bB',e8:'bK',f8:'bB',g8:'bN',h8:'bR'};
  for(const f of files){p[f+'2']='wP';p[f+'7']='bP';} return p;})();
export const pc=(code,cls='')=>`<span class="pc ${code[0]==='w'?'pw':'pb'} ${cls}">${G[code[1]]}</span>`;
export function board(pos,mark={}){let h='';
  for(let r=8;r>=1;r--)for(let c=0;c<8;c++){const sq=files[c]+r;const dark=(c+r)%2===1;
    h+=`<i class="sq ${dark?'d':'l'} ${mark[sq]||''}">${pos[sq]?pc(pos[sq]):''}</i>`;}
  return h;}
export const PCSS=`.pc{font-family:"Apple Symbols","Arial Unicode MS","Noto Sans Symbols 2","Segoe UI Symbol",sans-serif;line-height:1;font-style:normal;display:inline-block}
.bd{display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr)}
.sq{display:flex;align-items:center;justify-content:center;font-style:normal;position:relative}`;
// eval series (pawns, + = White/Queen ahead)
export const G1=[.3,.4,.2,.5,.6,.3,.1,-.2,-.4,-.1,.2,.5,.8,.6,.3,.4,.1,-.3,-.5,-.6,-.3,-.2,0,.2,.3,.1,0,-.1,.1,0,0,0,0];
export const G2=[.3,.5,.7,.9,1.2,1.1,.8,.9,.5,.2,-.2,-.1,-.6,-.9,-.8,-1.4,-1.9,-1.7,-2.4,-3.1,-3.0,-3.8,-4.6,-5.4,-6];
export function pts(d,w,h,range,xmax){const n=xmax||d.length-1;return d.map((v,i)=>{const y=h/2-Math.max(-range,Math.min(range,v))/range*(h/2);return [+(i/n*w).toFixed(1),+y.toFixed(1)];});}
export const line=p=>'M'+p.map(a=>a.join(' ')).join('L');
export const page=(title,fonts,css,body)=>`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=390,initial-scale=1"><title>${title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?${fonts}&display=swap" rel="stylesheet">
<style>*{box-sizing:border-box;margin:0;padding:0}html,body{width:390px;height:844px;overflow:hidden}body{position:relative;-webkit-font-smoothing:antialiased}
${PCSS}
${css}</style></head><body>${body}</body></html>`;
