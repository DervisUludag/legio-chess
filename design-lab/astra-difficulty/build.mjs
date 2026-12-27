// Legio Chess • Opponent difficulty studies. Rebuild with node build.mjs.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import sharp from 'sharp'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read = file => readFileSync(file,'utf8')
const write = (file,data) => writeFileSync(file,data)
const themes = [...read('../../src/styles/theme.css').matchAll(/\[data-theme="(\w+)"\] \{([^}]+)\}/g)]
  .filter(m=>m[2].includes('--bg:')).map(([,name,css])=>({name,...Object.fromEntries(
    [...css.matchAll(/--([\w-]+): (#[\da-f]+);/gi)].map(m=>[m[1],m[2]]))}))
assert.equal(themes.length,9)
const steps = [...read('../../src/lib/bot.ts').matchAll(/name: "([^"]+)", hint: "([^"]+)"/g)].map(([,name,hint])=>({name,hint}))
const roman = 'I II III IV V VI VII VIII IX X'.split(' ')
for (const [,level,label] of read('../../src/lib/engine.ts').matchAll(/level: (\d+), label: "([^"]+)", skill:/g))
  steps.push({name:'Level '+roman[level-1],hint:label.toLowerCase()})
assert.equal(steps.length,14)
const widths = [112,108,54], titles = ['Strength bar','Standards','Legion dial']
const seq = (n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const two = n=>String(n).padStart(2,'0')
const rnd = v=> +v.toFixed(2)
const svg = (w,h,body,title,k=1)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w*k}" height="${h*k}" viewBox="0 0 ${w} ${h}" stroke-linejoin="round" stroke-linecap="round" role="img">
<title>${title}</title>
${body}
</svg>`
function paint(f,s,w=1,a=1){
  return `fill="${f||'none'}"${s?` stroke="${s}" stroke-width="${w}"`:''}${a!==1?` opacity="${a}"`:''}`
}
const path=(d,...args)=>`<path d="${d}" ${paint(...args)}/>`
const line=(d,s,w,a)=>path(d,null,s,w,a)
const box=(x,y,w,h,...args)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${paint(...args)}/>`
const dot=(x,y,r,...args)=>`<circle cx="${x}" cy="${y}" r="${r}" ${paint(...args)}/>`
const move=(x,y,body,k=1)=>`<g transform="translate(${x} ${y}) scale(${k})">${body}</g>`
const diamond=(x,y,r,...args)=>move(x,y,path(`M0 -${r} ${r} 0 0 ${r} -${r} 0Z`,...args))
const gradient=(id,colors,x=0,y=1)=>`<linearGradient id="${id}" x2="${x}" y2="${y}">`+
  colors.split(' ').map((s,i,ar)=>{let [color,stop]=s.split('@');return `<stop offset="${stop??rnd(i*100/(ar.length-1))}%" stop-color="#${color}"/>`}).join('')+'</linearGradient>'
const gold='url(#gilt)',rod='url(#rod)',cloth='url(#silk)',cream='#fff9cd',dark='#371805',rim='currentColor'
const gilding=gradient('gilt','ffed9d fffbd4@17 e7a848@38 ffe693@52 b6641a@76 f8cc70@95 fff0b5',.42,1)
const roller=gradient('rod','fff9d1 f8d276@31 8e440e@62 d89031@83 f9cd70')
const silk=gradient('silk','081936 204f85@16 0e2b4d@34 0a2246@55 1b4579@77 071936',1,0)
// Each cell has a separate crown and shaded return. The hollow segments keep the full scale visible.
const enamel = ['32d495','51d68b','81d571','add25a','dece4e','f3c03f','ffad35',
  'ff942f','ff7d31','ff6636','fa5039','f53f3f','ef3446','ea243e']
function bar(n){
  const shape='M2 10.5 93 5.5 92 1.5 110.5 14 92 26.5 93 22.5 2 17.5Z'
  const edge=x=>rnd(11.75-(x-2)*.055)
  let art=path(shape,'#180f11',rim,2.1)+line(shape,gold,1.25)
  for(let i=0;i<14;i++){
    const left=3.5+i*7, right=left+5.85
    const a=edge(left), b=edge(right)
    const top=i===13?'M94.5 7 94 4.6 108 14H94.5Z':`M${left} ${a} ${right} ${b}V14H${left}Z`
    const hue=i<n?'#'+enamel[n-1]:'#413a39'
    art+=path(top,hue)+move(0,28,path(top,hue)+path(top,'#260304',null,0,i < n ? .2 : .32),'1 -1')
    art+=path(top,'#fff7be',null,0,i < n ? .2 : .05)
    art+=line(i===13?'M95 6 106 13.5':`M${left} ${a} ${right} ${b}`,i<n?cream:'#ac9070',.58,.8)
  }
  const x=n===14?99:6.5+(n-1)*7
  art+=move(x,14,path('M-5 0 0 -7.6 5 0 0 7.6Z',gold,rim,1.2)+
    path('M-4.2 0 0 -6.4 4.2 0Z',cream)+path('M-3.1 0 0 -4.85 3.1 0 0 4.85Z','#'+enamel[n-1],rim,.8)+path('M-2.25 0 0 -3.6V0Z',cream,null,0,.8))
  return '<defs>'+gilding+'</defs>\n'+art
}
// Paired overlapping pinions fan out from a fixed standard. The last feather is always the longest.
function standard(n){
  let art=''
  const pinions=n-1
  for(const sign of [-1,1]){
    let wing=''
    for(let j=pinions-1;j>=0;j--){
      const x=8.2+j*3.12, y=rnd(12.1-j*.31-j*j*.036)
      wing+=move(rnd(x),y,
        path('M-2 1.6 Q3.6 2 7.5 -.8 7 6.2 .7 10.8L-2 10Z',gold,dark,.94)+
        path('M-1 2 Q3.2 2.1 6.9 .1L.1 6Z',cream)+
        path('M.6 9.6Q4.6 6.2 6.9 .2L.6 6.1Z','#bb6a1c')+
        line('M1 8.8 5.2 3.4','#ffe797',.68))
    }
    art+=move(0,0,wing,sign+' 1')
  }
  const w=n<3?6:8
  // Folded silk, gilt hem and fringe.
  const field=`M-${w} 8H${w}V22L0 26.7 -${w} 22Z`
  art+=path(field,cloth,rim,2)+line(field,gold,1.05)
  art+=line(`M-${w-1.6} 9V21L0 24.6 ${w-1.6} 21V9`,'#e7aa50',.55)
  art+=path('M-1.5 7V4L0 1 1.5 4V7Z',gold,dark,.8)
  art+=box(-w-2,6.5,w*2+4,2.6,rod,dark,.6)
  for (const sign of [-1,1]){
    art+=dot(sign*(w+2),7.8,1.52,gold,dark,.6)
    art+=line(`M${sign*(w-1.4)} 6.4v2.8`,cream,.95)
  }
  if(n>=2)art+=dot(0,14.3,3.55,gold,dark,.65)+dot(0,14.3,2.43,'#914519')+dot(0,14.3,1.85,gold)+dot(-.48,13.73,.76,cream)
  if(n>=3)art+=path('M-4.8 17.4 0 19.8 4.8 17.4V19.6L0 22 -4.8 19.6Z',gold,dark,.38)
  if(n>=4)art+=dot(-4.7,11.5,1.18,gold,dark,.35)+dot(4.7,11.5,1.18,gold,dark,.35)
  if(n>=5)art+=path('M-2.5 5.7 0 .7 2.5 5.7Z',gold,dark,.6)+diamond(0,4,1,'#8f1c2e')
  if(n===14){
    const bird='M0 7.6 -2.5 6.2Q-7 7 -10 4.1L-7.2 4.5Q-11 3.7 -13 1L-6 1.7 -1.5 3.4Q-1.8 .45 .9 .55L3.7 1.75 1.8 2.2 1.4 3.4 6 1.7 13 1Q11 3.7 7.2 4.5L10 4.1Q7 7 2.5 6.2Z'
    art+=path(bird,gold,dark,.82)+line('M-7 1.9 -2.8 4M7 1.9 2.8 4',cream,.77)+path('M-1.6 3 0 6.4 1.5 3Z',cream)
  }
  return '<defs>'+gilding+roller+silk+'</defs>\n'+move(54,0,art)
}
// Custom lining figures with flared terminals. No fonts are required by any step asset.
const digits=[
 'M4.5 0C-1.3 0 -1.3 12 4.5 12S10.3 0 4.5 0ZM4.5 1.25C7 1.25 7 10.75 4.5 10.75S2 1.25 4.5 1.25Z',
 'M1.1 2.4 4.8 .2H5.9V9.7Q5.9 11 8 11V12H.9V11Q3.2 11 3.2 9.7V2.9L1.1 3.5Z',
 'M.5 3.4Q1.1 0 4.6 0C8.9 0 10 4 6.4 6.7L2.9 9.6H6.5Q7.4 9.6 7.8 8.4H8.8L8.1 12H.3V10.5L4.3 6.4C7.7 2.6 3.7 -.5 1.5 3.8Z',
 'M.6 2.7Q1.3 0 4.7 0C9.1 0 9.6 4 6 5.5C10.9 6.4 9.2 12.2 4 12.2Q.4 12 .3 9.8Q1.2 8.1 2.6 9.7C4.9 13.8 8.9 5.9 3 6.3V5.1C7.9 4.3 4.6 -1.2 1.4 3.2Z',
 'M5.6 .2H7.5V7.6H9V9.1H7.5V10.3Q7.5 11 8.8 11V12H3.4V11Q5 11 5 10V9.1H0V7.6ZM5 3.2 1.8 7.6H5Z',
 'M1.5 .3H8L7.6 2.6H2.9L2.5 4.6C10.3 3.6 10.7 12 3.9 12.2Q.4 12 .3 10.1Q1.2 8.2 2.7 10C5.3 13.4 9.1 5.4 1 6.5Z',
 'M8 .1Q.3 0 .2 7C.1 14 9 13.8 8.9 8C8.8 4.6 5.3 3.3 2.9 5.4Q3.6 1.8 8 1.2ZM3 7C5 4.2 7.2 6.9 5.9 10C5 12.2 2.7 11 3 7Z',
 'M.8 .2H8.8V1.5Q5 7.9 4.9 12H2.1Q2.4 8 7 2.5H2.9Q1.7 2.5 1.4 4.2H.2Z',
 'M4.6 0C8.6 0 10 3.8 6.5 5.4C11.1 7.8 8.6 12.2 4.3 12.2C-.7 12.2 -1.2 7.7 2.4 6.2C-.6 4.3 .1 0 4.6 0ZM5.4 4.8C9.4 .4 2.3 .1 3 2.9Q3.3 3.8 5.4 4.8ZM3.5 6.9C-1 11.9 7.4 12.2 6.2 9Q6 8.2 3.5 6.9Z'
]

function dial(n){
  let art=path('M1.5 25.9A25.5 25.5 0 0 1 52.5 25.9Z','#081326',rim,1.65)
  art+=line('M1.5 25.9A25.5 25.5 0 0 1 52.5 25.9',gold,1.05)
  const at=(idx,r)=>{const a=idx*Math.PI/14;return rnd(27-Math.cos(a)*r)+' '+rnd(25.9-Math.sin(a)*r)}
  for(let i=0;i<14;i++){
    const a=i+.105,b=i+.895
    const segment=`M${at(a,17.1)}L${at(a,23.9)}A23.9 23.9 0 0 1 ${at(b,23.9)}L${at(b,17.1)}Z`
    art+=path(segment,i<n?'#ffd474':'#30445d')
    if(i<n)art+=path(`M${at(a,17.1)}L${at(a,23.9)} ${at(b,23.9)}Z`,cream)+
      line(`M${at(a,17.55)}L${at(b,17.55)}`,'#c38030',1.15)
  }
  art+=path('M11.5 25.8A15.5 15.5 0 0 1 42.5 25.8Z','#0e2b4d',gold,1)
  art+=path('M13 21.2A14.8 14.8 0 0 1 41 21.2Q27 15 13 21.2Z','#1c4876')
  const text=String(n)
  const scale=n < 10 ? .98 : .90
  for(const [i,d] of [...text].entries()){
    const glyph=`<path d="${digits[d==9?6:d]}" fill="#fff5cc" fill-rule="evenodd"/>`
    art+=move(27+9*scale*(i-text.length/2),18.5-6*scale,d==9?move(9,12,glyph,-1):glyph,scale)
  }
  art+=box(1,25.35,52,2.05,rod,dark,.68)
  return '<defs>'+gilding+roller+'</defs>\n'+art
}
// Prefix paint servers in every instance, including the copies in the sheets.
const prefix=(s,key)=>s.replace(/(id="|url\(#|href="#)([\w-]+)/g,'$1'+key+'-$2')
const designs=[bar,standard,dial].map((make,d)=>{
  mkdirSync('D'+(d+1),{recursive:true})
  return steps.map(({name},i)=>{
    const n=i+1, title=`${name} · Difficulty ${n} of 14`
    const body=prefix(make(n),'d'+(d+1)+'s'+two(n))
    const file=`D${d+1}/step-${two(n)}.svg`
    write(file,svg(widths[d],28,body,title)+'\n')
    return {file,body,title}
  })
})
let serial=0
const mark=(d,n,x,y,h=28)=>{
  const {body,title}=designs[d][n-1]
  return move(rnd(x-widths[d]*h/56),y-h/2,'<g color="#271307"><title>'+title+'</title>'+prefix(body,'m'+ ++serial)+'</g>',+(h/28).toFixed(5))
}
const png=async(file,w,h,body,k=2)=>sharp(Buffer.from(svg(w,h,body,file,k))).png().toFile(file)

// Screens and comparison board. Keep HTML and Cairo renders on the same vector source.
const serif='Georgia,serif',sans='Avenir Next,Arial,sans-serif'
const ivory='#fff2d5', brass='#edc782',muted='#cfbda6'
const txt=(x,y,s,size,color=ivory,weight=500,anchor='start',font=sans,space=0)=>
  `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" fill="${color}" font-weight="${weight}" text-anchor="${anchor}" letter-spacing="${space}">${s}</text>`
const head=(x,y,s,size,color=ivory,anchor='start',ls=0)=>txt(x,y,s,size,color,700,anchor,serif,ls)
const cap=(x,y,s,size=10,color=brass,anchor='start',ls=1.6)=>txt(x,y,s.toUpperCase(),size,color,700,anchor,sans,ls)
const angled=(x,y,w,h,r,f,s,sw)=>move(x,y,path(`M${r} 0H${w-r}L${w} ${r}V${h-r}L${w-r} ${h}H${r}L0 ${h-r}V${r}Z`,f,s,sw))
const glow='url(#thread)'
const trim=`<defs>${gilding}${roller}
${gradient('thread','6c401d d39847@14 fff2ad@27 a95e1e@48 f9d98a@76 785020',1,0)}
${gradient('lacquer','c03848 a41d34@27 8f112a@56 63091c@97 85112a')}
${gradient('blue','345a88 193d68@42 10325b@48 0d2544@54 0e2b4d')}
${gradient('red','b73a4a 9b1933@42 90112b@48 690b1e@54 860a21')}
${gradient('top','301318 1b0d0e@55 13090b')}
</defs>\n`
const inner=s=>s.slice(s.indexOf('>')+1,s.lastIndexOf('</svg>')).replace(/<title>[^<]*<\/title>/g,'')
const logo=inner(read('../../public/brand/scutum.svg'))
const crest=(x,y,h)=>move(x,y,move(-512,-512,prefix(logo,'shield'+ ++serial)),h/925)
const icon=(id,x,y,h,color)=>move(x-h/2,y-h/2,
  read('../astra-icons/svg/'+id+'.svg').replace(/<svg[^>]*>/,`<g fill="none" stroke="${color}" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round">`).replace('</svg>','</g>'),h/24)
const rule=(x,y,w,ink=brass,alpha=.4)=>box(x,y,w,.7,ink,null,0,alpha)
const fillButton=(x,y,w,h)=>angled(x,y,w,h,6,'#47091a',glow,1.1)+
  angled(x+2,y+2,w-4,h-4,4,'url(#lacquer)','#cf893c',.7)+
  line(`M${x+4} ${y+6}L${x+7} ${y+3}h${w-14}`,'#ffce9c',.65,.6)
function picker(d) {
  const center=d===2?316:310
  let art=trim+box(0,0,390,844,themes[0].bg)+box(0,0,390,56,'url(#top)')+
    crest(31,28,37)+head(56,34,'LEGIO CHESS',17,brass,'start',1.35)+icon('close',358,28,21,brass)+
    box(0,55,390,1,glow)+head(195,94,'Choose an opponent',24,ivory,'middle')+
    diamond(48,86,2.6,gold)+diamond(342,86,2.6,gold)+rule(16,86,26)+rule(348,86,26)
  function label(name,y){
    return cap(21,y,name,10.5,brass)+rule(106,y-4,center-(d===2?171:158),brass,.36)+diamond(109,y-3.7,2,brass)+cap(center,y,d===2?'Difficulty / 14':'Difficulty',9.5,brass,'middle',1.25)
  }
  art+=label('Beginners',124)+label('Stockfish',330)
  for(const [i,{name,hint}] of steps.entries()){
    const n=i+1, y=136+i*44+(i>3?30:0), on=n===9
    let row=on?fillButton(12,.5,366,43):box(13,0,364,44,'#1b0d0f')
    if(!on&&i!==0&&i!==4&&i!==9) row+=rule(24,0,342,brass,.21)
    row+=on?dot(30,22,8.3,gold,dark,.7)+icon('done',30,22,12,'#490713'):
      dot(30,22,6.8,'#13080b','#aa8150',1)
    row+=head(48,18,name,15.5,on?'#fff7d9':ivory)+txt(48,34,hint,11.5,on?'#ffe5ca':muted)
    row+=mark(d,n,center,22)
    art+=move(0,y,row)+'\n'
  }
  return art+fillButton(13,790,364,44)+head(184,818,'Play Level V',17,ivory,'middle')+
    line('M254 812h16m-6 -6 6 6 -6 6',ivory,1.65)
}
function board(t){
  // Position after 1. e4. The two-player layout stays at the app's full board width.
  const ranks=['RNBQKBNR','PPPPPPPP','','','    P','','PPPP PPP','RNBQKBNR']
  let out=box(0,0,366,366,gold)+box(1.5,1.5,363,363,'#3d1f15')
  for(let j=0;j<8;j++)for(let i=0;i<8;i++){
    const c=ranks[j][i]?.trim()
    const glyph=c?inner(read('../../public/pieces/vexilla/'+(j<2?'b':'w')+c+'.svg')):''
    const last=i===4&&(j===4||j===6)
    out+=move(3+i*45,3+j*45,box(0,0,45,45,last?t['board-selected']:t[(i+j)%2?'board-dark':'board-light'])+
      move(.5,.5,prefix(glyph,'piece'+ ++serial),.44))
  }
  return out
}
function plate(d){
  let art=trim
  for(const [idx,t] of themes.slice(0,2).entries()){
    const n=idx?4:9, {name,hint}=steps[n-1]
    const core=idx?'Centurio':'Stockfish',sub=idx?'beginner':'Level V'
    const ink=idx?'#173961':'#98c0f2'
    let panel=box(0,0,390,576,t.bg)+cap(16,26,'Next opponent',10.5,t['accent-text'])+
      cap(373,26,'Step '+n+' of 14',10.5,t['accent-text'],'end',1.15)+
      rule(16,36,358,t.muted,.48)+head(16,64,name,21,ink)+txt(16,84,hint,12,t['text-soft'])+
      mark(d,n,d===2?332:299,65,36)+rule(16,97,358,t.muted,.48)
    const edge='M0 0H366L352 19 366 38H0Z'
    const band=path(edge,rod)+path('M1.5 1.5H363L350 19 363 36.5H1.5Z','url(#blue)')+
      path('M11 11H21V27L16 23 11 27Z','#f0d27a')+head(29,24,core,15.1)+
      txt(idx?102:108,23,'· '+sub,11.5,ivory,600)+mark(d,n,idx?224:221,19,d===0?27:30)+
      box(284,10,59,18,'#244569','#fae7bf',.7)+cap(313.5,22.6,'To move',9,ivory,'middle',.55)
    panel+=move(12,110,band)+move(12,153,board(t))+
      move(12,524,path('M0 0H366L352 19 366 38H0Z',rod)+
        path('M1.5 1.5H363L350 19 363 36.5H1.5Z','url(#red)')+
        path('M11 11H21V27L16 23 11 27Z','#f0d27a')+head(29,24,'You',15.1)+txt(66,23,'· White',12,ivory,600))
    art+=move(0,idx*576,panel)
  }
  return art
}
function validate(body){
  const ids=Array.from(body.matchAll(/\bid="([^"]+)"/g),m=>m[1])
  const known=new Set(ids)
  assert.equal(known.size,ids.length,'reused paint server')
  for(const [,id] of body.matchAll(/url\(#([^)]+)\)/g))assert(known.has(id),id)
}
async function screen(file,title,body,h) {
  validate(body)
  write(file+'.html',`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · Legio Chess</title>
<style>body{margin:0;background:#0d090a}main{width:min(390px,100%);margin:auto}svg{display:block;width:100%;height:auto}</style></head>
<body><main>${svg(390,h,body,title)}</main></body></html>\n`)
  await png(file+'.png',390,h,body)
}
for(let d=0;d<3;d++){
  await screen('D'+(d+1)+'/picker',titles[d]+' · Choose an opponent',picker(d),844)
  await screen('D'+(d+1)+'/plate',titles[d]+' · Opponent plate',plate(d),1152)
}
function sheet(){
  const width=1200,height=928
  let art=trim+box(0,0,width,height,'#0e0a0a')+box(0,0,width,76,'url(#top)')+
    crest(49,38,49)+head(84,46,'Legio Chess',24,brass)+box(259,24,1,28,rod)+
    head(282,46,'Opponent difficulty',24)+cap(1168,42,'Level picker    /    14 steps    /    28 px',11,brass,'end',1.8)+
    box(0,75,width,1,glow)
  const descriptions=['The diamond marks the current step.','Each step adds a pair of feathers.','The dial shows the step out of 14.']
  for(const [d,name] of titles.entries()){
    const x=206+394*d
    art+=cap(x,104,'D'+(d+1),11,brass,'middle',2)+
      rule(x-52,100,29,brass,.5)+rule(x+21,100,29,brass,.5)+diamond(x-22,100,1.8,brass)+diamond(x+21,100,1.8,brass)+
      head(x,135,name,23,ivory,'middle')+mark(d,14,x,183,65)+
      txt(x,242,descriptions[d],13.5,muted,500,'middle')
    if(d!==2) art+=box(x+197,100,.65,139,'#765338')
  }
  for(const [idx,t] of themes.slice(0,2).entries()){
    const accent=idx?'#7a1524':brass, ruleInk=idx?'#76522c':'#c99956'
    const mid=[213,365,503]
    let table=angled(0,0,568,638,8,t.bg,'#a57539',.9)
    table+=head(18,29,idx?'Light':'Dark',18,accent)
    for(let d=0;d<3;d++){
      const x=mid[d]
      table+=cap(x,17,'D'+(d+1),9,accent,'middle',1.3)+head(x,34,titles[d],13.3,t.text,'middle')
    }
    for(const [j,name] of ['Beginners','Stockfish'].entries()){
      const y=j?218:46
      table+=box(.5,y,567,28,idx?'#d5bf99':'#32151a')+
        cap(18,y+18,name,10,accent,'start',1.5)+rule(115,y+14,431,ruleInk,.4)+diamond(547,y+14,2.4,ruleInk)
    }
    for(const [i,row] of steps.entries()){
      const y=74+i*36+(i>=4?28:0)
      if(i!==0&&i!==4)table+=rule(15,y,538,ruleInk,.24)
      table+=txt(19,y+22,two(i+1),11,t.muted,600)+head(46,y+23,row.name,14,t.text)
      table+=seq(3,d=>mark(d,i+1,mid[d],y+18))
    }
    art+=move(22+590*idx,267,table)
  }
  return art
}
const comparison=sheet()
validate(comparison)
await png('difficulty_sheet.png',1200,928,comparison)
function themeTest(){
  let art=trim+box(0,0,1104,1536,'#110d0d')+crest(35,32,40)+head(68,40,'Legio Chess',22,brass)+
    head(239,40,'Difficulty by theme',22)+cap(1085,36,'All 14 steps    /    24 px',11,brass,'end')
  for (const [i,t] of themes.entries()){
    const centers=[116,223,311]
    let panel=box(0,0,352,478,t.bg,t.muted,.55)+
      head(13,29,t.name[0].toUpperCase()+t.name.slice(1),15,t['accent-text'])+
      seq(3,d=>cap(centers[d],29,'D'+(d+1),11,t['accent-text'],'middle'))+
      rule(12,40,328,t.muted,.55)
    for(let n=1;n<=14;n++){
      panel+=txt(17,30.5*n+30,two(n),11,t.muted,600)+seq(3,d=>mark(d,n,centers[d],30.5*n+26,24))
    }
    art+=move(16+360*(i%3),66+486*Math.floor(i/3),panel)
  }
  return art
}
const testGrid=themeTest()
validate(testGrid)
await png('themes.png',1104,1536,testGrid,1)

// Inspect the exported assets independently of the mockups. Pixel differences catch
// identical states, while the contact sheet is for judging readability by eye.
let least=Infinity
const proofs=[]
for(const [d,items] of designs.entries()){
  const w=Math.round(widths[d]*24/28)
  for(const [i,{file,title}] of items.entries()){
    const source=read(file)
    validate(source)
    assert(source.includes('<title>'+title+'</title>'))
    const {data,info}=await sharp(Buffer.from(source),{density:72*24/28}).ensureAlpha().raw().toBuffer({resolveWithObject:true})
    assert.equal(info.height,24)
    assert.equal(info.width,w)
    assert.equal(info.channels,4)
    proofs.push({data,w,d,i})
  }
}
for(const t of themes){
  const bg=t.bg.slice(1).match(/../g).map(c=>parseInt(c,16))
  let previous
  for(const {data,w,i} of proofs){
    const values=Array.from({length:w*24},(_,j)=>{
      const a=data[4*j+3]/255
      return [.2126,.7152,.0722].reduce((Y,k,c)=>Y+k*(data[4*j+c]*a+bg[c]*(1-a)),0)
    })
    if(i) {
      const count=values.filter((v,k)=>Math.abs(v-previous[k])>=32).length
      assert(count>0,'Adjacent steps should differ in grayscale')
      least=Math.min(least,count)
    }
    previous=values
  }
}
console.log('Checked 42 steps × 9 themes at 24 px. Fewest pixels changed by 32+ grayscale levels between neighbours:',least)
for(const d of [1,2,3])for(const file of ['picker','plate']){
  const stem='D'+d+'/'+file
  const vector=read(stem+'.html').match(/<svg[\s\S]*<\/svg>/)[0]
  const expected=await sharp(Buffer.from(vector),{density:144}).removeAlpha().raw().toBuffer()
  const {data,info}=await sharp(stem+'.png').removeAlpha().raw().toBuffer({resolveWithObject:true})
  assert.equal(info.width,780)
  assert.equal(info.height,file==='picker'?1688:2304)
  assert(data.equals(expected),stem+' HTML artwork differs from PNG')
}
console.log('All six phone PNGs match their inline HTML artwork at 2×.')

// The 24 px grayscale proof uses the exported SVGs in their standalone form.
const layers=[{input:{create:{width:312,height:454,channels:3,background:themes[1].bg}},top:0,left:312}]
for(const {data,w,d,i} of proofs){
  const input=await sharp(data,{raw:{width:w,height:24,channels:4}}).png().toBuffer()
  for(let t=0;t<2;t++)layers.push({input,left:t*312+[9,121,248][d],top:7+i*32})
}
const proof=await sharp({create:{width:624,height:454,channels:3,background:themes[0].bg}}).composite(layers).png().toBuffer()
await sharp(proof).grayscale().toFile('grayscale.png')
