/** Scutum • vector masters and raster exports. Run with node build.mjs. */
import { writeFileSync as save, readFileSync as read } from 'node:fs'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))

const ink = '#8F1C2E', gold = '#D9B45A', wine = '#480918', pearl = '#FFF4BF'
const color = f => f.startsWith('#') || f === 'none' ? f : 'url(#'+f+')'
const group = (s,t='',a='') => '<g'+(t?' transform="'+t+'"':'')+(a?' '+a:'')+'>\n'+s+'</g>\n'
const at = (x,y,k=1) => 'translate('+x+' '+y+') scale('+k+')'
const shape = (d,f,a='') => '<path fill="'+color(f)+'" d="'+d+'"'+(a?' '+a:'')+'/>\n'
const stroke = (f,w) => 'stroke="'+color(f)+'" stroke-width="'+w+'" stroke-linejoin="round"'
const line = (d,f,w,o=1) => shape(d,'none',stroke(f,w)+' opacity="'+o+'"')
const dot = (x,y,r,f,a='') => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color(f)+'" '+a+'/>\n'
const box = (x,y,w,h,f,rx=0) => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+color(f)+'"/>\n'
const diamond = (x,y,w,h=w) => 'M'+x+' '+(y-h)+'l'+w+' '+h+' -'+w+' '+h+' -'+w+' -'+h+'Z'
const even = 'fill-rule="evenodd"'
const svg = (w,h,body,title,defs='') => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
<title>Legio Chess — Scutum · ${title}</title>
${defs?'<defs>\n'+defs+'</defs>\n':''}${body}</svg>\n`
const raster = (s,w,k=3) => sharp(Buffer.from(s),{density:72*k}).resize(w).png({compressionLevel:9}).toBuffer()

// Nested bows use the same centre axis. The shoulder fillets turn into vertical sides.
function bow(t=0) {
 const x=140+t, y=62+t, a=134+.64*t, b=696-.36*t, end=956-t
 return `M512 ${y} Q${284+.46*t} ${y} ${x+8} ${a-4} Q${x} ${a} ${x} ${a+9} V${b} C${x} ${823-.72*t} ${297+.6*t} ${end-53} 512 ${end} C${727-.6*t} ${end-53} ${1024-x} ${823-.72*t} ${1024-x} ${b} V${a+9} Q${1024-x} ${a} ${1016-x} ${a-4} Q${740-.46*t} ${y} 512 ${y}Z`
}
const studs = [[512,89],[512,928],...[[167,171],[167,432],[167,696],[285,110.5],[304,854]].flatMap(([x,y])=>[[x,y],[1024-x,y]])]
const jewel = diamond(512,836,34,28)

// The profile, crest channel and intaglio cuts are shared by the three finishes.
const outline = `M308 690
 C326 609 457 564 463 477
 C436 483 405 506 366 536
 C353 566 333 577 310 567
 L271 549 Q261 544 258 535
 Q302 520 320 491 Q286 511 251 515
 L241 482 Q236 465 250 447
 L348 319 Q355 275 403 246
 Q386 208 395 168 Q443 183 465 228
 C637 205 753 342 753 534
 C753 594 738 647 750 690`.replace(/\s+/g,' ')
const profile = outline+'Z'
const channelEdges = ' C723 473 614 285 476 243 C611 321 693 498 615 690Z'
const channel = 'M659 690'+channelEdges
const contour = outline+' H659'+channelEdges
const plumes = [
 'M548 247 Q617 260 667 320 Q601 268 548 247Z',
 'M628 316 Q705 353 732 440 Q685 368 628 316Z',
 'M678 410 Q737 460 740 553 Q718 474 678 410Z',
 'M695 523 Q731 570 734 664 Q714 598 695 523Z'
]
const ear = 'M414 247 Q402 220 406 191 Q431 209 441 236Z'
const eye = 'M354 368 Q373 320 438 326 Q402 374 354 368Z'
const nose = 'M264 491 Q253 453 295 447 Q294 479 264 491Z'
const jaw = 'M334 519 C393 433 499 448 506 362 C531 466 396 453 334 519Z'
const throat = 'M340 672 C410 587 542 552 550 394 C597 563 422 599 340 672Z'
const cuts = [ear,eye,nose,jaw,throat,...plumes]
const foot = 'M314 717 H724 L746 739 V762 H292 V739Z'
const flatKnight = f => shape(contour+cuts.join(''),f,even)+shape(foot,f)
const flatMark = (f=gold,mono=false) => {
 const holes=studs.map(([x,y])=>`M${x-12} ${y}a12 12 0 1 0 24 0a12 12 0 1 0 -24 0Z`).join('')
 return (mono?'':shape(bow(1),ink))+shape(bow()+bow(54)+holes,f,even)+flatKnight(f)+shape(jewel,f)
}
const tileFlat = svg(1024,1024,box(0,0,1024,1024,wine)+flatMark(),'flat app icon')

// The metal is lit from above left. Paint all relief edges with the light on
// that side, reversing the order for the inner lip and the carved lines.
const stops = s => s.split(' ').map(v=>{
 const [p,c,a]=v.split(':')
 return '<stop offset="'+p+'%" stop-color="#'+c+'"'+(a?' stop-opacity="'+a+'"':'')+'/>'
}).join('')
const grad = (id,x,y,X,Y,s) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x}" y1="${y}" x2="${X}" y2="${Y}">${stops(s)}</linearGradient>\n`
const radial = (id,x,y,r,s) => `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${r}">${stops(s)}</radialGradient>\n`
const blur = (id,r) => `<filter id="${id}" x="-30%" y="-40%" width="160%" height="200%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${r}"/></filter>\n`
const shadow = (d,id,dx,dy,o) => group(shape(d,'#230308'),at(dx,dy),`opacity="${o}" filter="url(#${id})"`)
const defs =
 blur('cast',16)+blur('contact',7)+blur('soft',2.2)+
 radial('ground',339,154,906,'0:ae2738 38:8f1c2e 73:5a0b1d 100:330713')+
 grad('enamel',180,400,839,400,'0:490818 12:7f1125 34:af2536 54:96182b 83:730d21 100:430614')+
 grad('bowl',512,106,512,924,'0:27020a:0.7 15:fa7759:0.075 47:7e1420:0 100:310210:0.65')+
 grad('edge',186,103,857,906,'0:fffcd5 15:ffec9b 31:d59940 46:fff1aa 62:bb7627 80:823e0f 96:fac965 100:d48e2e')+
 grad('rim',106,475,921,584,'0:80440f 8:dca647 20:ffea95 29:f3c968 46:a75f18 59:cf8f31 76:fff1a2 89:d39839 100:884410')+
 grad('turn',135,78,826,920,'0:743509 24:ae631c 40:773409 56:edb452 68:fff3a3 88:a26019 100:f3bf61')+
 grad('side',120,505,887,505,'0:542005 24:be7423 43:6f310c 63:4e1a05 85:ac5c14 100:541907')+
 radial('boss',-4,-6,21,'0:fffde0 18:fff5b0 46:f0be57 75:af6018 93:71300a 100:a65711')+
 grad('bossLip',0,-15,0,15,'0:884513 48:c38b2d 89:ffe08b 100:fff8c9')+
 radial('head',375,283,440,'0:fff2af 20:ffde83 52:dfa947 76:b86c1d 88:8c440f 100:e6a744')+
 grad('bevel',320,222,606,702,'0:fffedb 20:ffe994 33:a25515 43:ffd36d 54:ffed99 68:ad641e 87:9d4c0e 100:ffd572')+
 grad('mane',474,235,755,688,'0:fff2ac 19:ecb75a 37:c27d24 57:ffdc7a 80:d09230 100:a65c18')+
 grad('channel',493,252,670,691,'0:813405 43:703009 69:8a400a 100:54200b')+
 grad('groove',374,344,540,627,'0:a75d17 34:8a420e 73:71300c 100:b46a17')+
 grad('chest',410,483,643,653,'0:9e4f13 23:d08628 46:ffdc77 55:ffec99 73:e5ac44 100:a55813')+
 grad('throat',413,504,479,577,'0:ffdb70 32:a5540d 66:b76517 100:edb648')+
 radial('cheek',460,355,132,'0:ffe79a 50:ffc859 89:c47a22 100:aa5813')+
 grad('noseBridge',278,397,346,462,'0:fff6ba 18:ffdc76 60:f3bc52 100:b8691a')+
 grad('jaw',402,437,444,501,'0:954911 47:dd9e3a 76:ffce64 100:ab5c15')+
 grad('muzzle',257,465,338,555,'0:fff1a1 34:e8ad45 83:c1741e 100:864009')+
 grad('base',0,684,0,764,'0:fff7bf 10:e6a646 21:8c3e0a 32:542006 38:c88128 42:fff9b5 55:ffd373 68:d79334 71:fff4a6 77:e5ac49 95:af611c 100:69300c')+
 grad('reflection',290,690,752,690,'0:773206:0.62 19:fff4b9:0.44 52:ae611a:0.28 77:ffef99:0.38 100:6e3007:0.63')+
 '<clipPath id="field">'+shape(bow(54),'#000')+'</clipPath>\n'+
 '<clipPath id="horse">'+shape(profile,'#000')+'</clipPath>\n'
function shield(){
 const head = dot(1.5,3,16,'#4c1704','filter="url(#soft)" opacity=".76"')+
 dot(0,0,16,'bossLip')+dot(0,0,13.6,'#5d2006')+dot(0,0,12,'boss')
 return shadow(bow(),'cast',5,19,.67)+group(shape(bow(),'side',stroke('#3b0d07',3)),at(0,9))+
 shape(bow(),'edge',stroke('edge',2))+shape(bow(8),'rim',stroke('#9a5618',2))+
 shape(bow(46),'turn',stroke('edge',2.5))+shape(bow(54),'enamel')+
 shape(bow(54),'bowl')+group(line(bow(54),'#20000c',28,.57),'','clip-path="url(#field)" filter="url(#contact)"')+
 line(bow(54),'#4f180b',3.2)+line(bow(72),'rim',2.5,.8)+
 studs.map(([x,y])=>group(head,at(x,y))).join('')+
 shadow(jewel,'soft',1,5,.8)+shape(jewel,'rim',stroke('#4a1808',3))+
 shape('M478 836L512 808V836Z',pearl)+shape('M546 836L512 864V836Z','#aa5a14')+
 shape('M478 836L512 864V836Z','#efbb52')+line(jewel,'edge',1.6)
}
const carve = (d,f,lift=4) => group(shape(d,'#ffed9b'),at(0,lift),'opacity=".84"')+shape(d,f)
function relief(){
 const face =
 shape('M308 690 C326 609 457 564 463 477 Q502 465 516 438 C493 550 403 568 308 690Z','throat')+
 shape('M340 672 C410 587 542 552 550 394 C617 463 614 578 549 690 H318Z','chest')+
 shape('M457 690 C563 591 605 522 550 394 C629 483 629 603 525 690Z','chest')+
 shape('M469 690 C554 615 589 544 579 478 Q611 574 489 690Z','#fff0a4','opacity=".63"')+
 carve(throat,'groove',5)+
 shape('M476 243 C611 321 693 498 615 690 H756 V192 H422Z','mane')+
 shape('M465 228 C637 205 753 342 753 534 C731 341 611 226 465 228Z','edge')+
 shape('M476 243 C635 300 737 483 667 690 H659 C723 473 614 285 476 243Z','edge')+
 shape(channel,'channel')+
 line('M476 243 C611 321 693 498 615 690','edge',4)+
 plumes.map(d=>carve(d,'groove',5)).join('')+
 shape('M395 168 Q443 183 465 228 Q442 224 403 246Z','edge')+
 carve(ear,'channel',3)+
 shape('M397 179 Q436 204 448 236 Q443 205 397 179Z','#fff8ca')+
 shape('M244 454 L348 319 Q355 275 403 246 Q456 208 517 285 Q437 240 370 325 L310 438Z','noseBridge')+
 shape('M354 322 Q391 274 465 302 Q399 298 354 322Z','channel')+
 shape('M321 455 Q423 319 478 332 C535 344 504 415 448 439 L334 519Z','cheek')+
 shape('M327 445 Q468 268 501 358 Q461 307 327 445Z','#ffed9a')+
 shape('M334 519 C393 433 499 448 506 362 C553 449 469 476 463 477 C436 483 405 506 366 536 Q335 602 314 565Z','jaw')+
 carve(jaw,'groove',5)+
 shape('M235 469 Q265 421 318 433 Q352 399 382 394 C310 454 369 512 313 574 L243 537Z','muzzle')+
 shape('M249 450 Q276 418 317 433 Q270 427 242 479Z','#fff1a8')+
 shape('M314 565 C356 512 289 465 382 394 C318 467 378 517 314 565Z','groove')+
 carve(nose,'#491604',4)+carve(eye,'#421204',5)+dot(385,344,5,'#fff6bb')+
 line('M258 535 Q302 520 320 491','edge',4)
 return shadow(profile,'cast',7,18,.68)+shadow(profile,'contact',4,10,.76)+
 group(shape(profile,'side',stroke('side',9)),at(1,8))+
 shape(profile,'head',stroke('bevel',10))+
 group(face,'','clip-path="url(#horse)"')+
 line(profile,'bevel',4)+
 line('M251 515 L241 482 Q236 465 250 447 L348 319 Q355 275 403 246 Q386 208 395 168',pearl,4)+
 line('M308 690 C326 609 457 564 463 477','edge',5)+
 shadow(foot,'contact',3,10,.85)+
 box(301,685,455,24,'#6a2b0a',8)+box(301,684,455,22,'base',8)+box(301,684,455,22,'reflection',8)+
 box(305,684,446,4,'edge',2)+
 group(shape(foot,'side',stroke('#541e07',4)),at(1,5))+shape(foot,'base',stroke('edge',3))+shape(foot,'reflection')+
 line('M292 739L314 717H724L746 739','edge',3)+line('M292 739H746','edge',3)
}
const embossed = shield()+relief()
const tile3D = svg(1024,1024,box(0,0,1024,1024,'ground')+embossed,'gold relief app icon',defs)
// Custom inscription. All contours are drawn at cap height 200.
const caps=[
[0,'M1 0H100V6Q70 8 70 27V174Q70 186 88 186H109Q155 186 171 141H178L163 200H1V194Q26 192 26 174V26Q26 8 1 6Z'],
[204,'M0 0H164L168 48H161Q151 14 119 14H69V90H104Q127 90 130 64H136V131H130Q127 104 104 104H69V174Q69 186 87 186H118Q158 186 172 148H179L167 200H0V194Q25 192 25 174V26Q25 8 0 6Z'],
[414,'M201 63H194Q175 10 119 10C75 10 53 50 53 98C53 153 81 190 123 190Q147 190 159 178V134Q159 115 130 113V107H226V113Q202 115 202 134V183Q164 204 116 204C48 204 4 164 4 102C4 43 49 -4 118 -4Q156 -4 183 7L194 -3H199Z'],
[667,'M0 0H95V6Q69 8 69 26V174Q69 192 95 194V200H0V194Q26 192 26 174V26Q26 8 0 6Z'],
[795,'M115 -4C185 -4 228 38 228 98C228 160 180 204 115 204C46 204 2 163 2 102C2 40 51 -4 115 -4ZM111 10C69 10 51 50 51 95C51 147 74 190 120 190C160 190 179 151 179 105C179 55 156 10 111 10Z']]
const small=[
 [0,'M58 10L50 19C35 5 12 16 12 34C12 54 35 64 51 48L59 56C37 80 0 66 0 34C0 4 35 -12 58 10Z'],
 [110,'M0 1H12V28H44V1H56V67H44V39H12V67H0Z'],
 [223,'M0 1H48V12H12V28H44V39H12V56H49V67H0Z'],
 [320,'M51 9L44 18C34 10 15 7 15 18C15 31 52 23 52 48C52 70 22 76 0 58L7 49C19 59 39 61 39 50C39 36 2 44 2 19C2 0 30 -8 51 9Z']]
small.push([421,small[3][1]])

// Keep the C1 inscription as local outlines. The counters stay transparent.
function lockup(stacked,light){
 const lettering = grad('inscription',0,0,6,200,light?
  '0:c59639 42:a36b19 82:835013 100:ae7724':
  '0:fff2b9 35:f0cf78 72:d9b45a 91:c48b33 100:e9bb5d')
 const sub = light ? ink : '#F8E4B4'
 const word = caps.map(([x,d])=>group(shape(d,'inscription',even),at(x,0))).join('')+
 group(small.map(([x,d])=>group(shape(d,sub),at(x,0))).join(''),at(275,266))+
 shape('M0 300L186 297V303Z M1023 300L837 297V303Z'+diamond(211,300,11)+diamond(812,300,11),light?'#ac7520':gold)
 const [w,h,crest,letters] = stacked ? [1152,1280,at(145.92,2,.84),at(64,885)] : [1600,480,at(0,0,.46875),at(517,73)]
 return svg(w,h,group(embossed,crest)+group(word,letters),
  (stacked?'stacked':'horizontal')+' signature on '+(light?'light':'dark'),defs+lettering)
}
for (const light of [false,true]) for (const stacked of [false,true]){
 const name='lockup_'+(stacked?'stacked':'horizontal')+(light?'_on_light':'')
 const source=lockup(stacked,light)
 save(name+'.svg',source)
 save(name+'.png',await raster(source,stacked?1152:1600,2))
}
for(const [name,f] of [['mark_mono',ink],['mark_mono_white','#FFFFFF']])
 save(name+'.svg',svg(1024,1024,flatMark(f,true),'single ink • '+f))

// Optical sizes. At 16 px the outside rim is one pixel wide, and the
// pedestal is placed on an integer row with a visible gap above it.
function faviconSource(kind,size){
 const metal = kind==='3d', micro=size===16
 const field = metal?'enamel':ink, background=metal?'ground':wine
 const blade=metal?'head':gold, rim=metal?'rim':gold, incision=metal?'#4f1908':ink
 if (micro) {
  const rim16='M512 64 Q760 64 896 128 V686 Q896 858 512 960 Q128 858 128 686 V128 Q264 64 512 64Z'
  const face16='M512 128 Q714 128 832 174 V680 Q832 815 512 892 Q192 815 192 680 V174 Q310 128 512 128Z'
  const horse16='M310 643 Q330 596 403 529 Q459 482 463 403 L325 528 L247 509 L234 442 L350 300 Q363 267 390 242 L380 163 Q427 164 477 212 C697 196 789 363 762 643 H695 Q717 374 511 252 Q640 399 590 643Z'
  const eye16='M372 381 Q378 296 468 314 Q448 387 372 381Z'
  const plinth='M316 704 H708 L744 768 H280Z'
  return svg(1024,1024,box(0,0,1024,1024,background)+shape(rim16,rim)+shape(face16,field)+
   shape(horse16,metal?'edge':gold)+shape(eye16,incision)+shape(plinth,metal?'rim':gold),'16 px',metal?defs:'')
 }
 const eyeSmall='M349 371 Q371 310 444 324 Q408 379 349 371Z'
 if(metal) return svg(1024,1024,box(0,0,1024,1024,background)+embossed+
  shape(eyeSmall,'#380b08')+shape(channel,'#641e06')+shape(throat,'#79330c')+
  line('M313 711H741','#420608',size===32?21:15),'small relief',defs)
 const details = size===32?[eyeSmall,ear,nose,throat]:[eyeSmall,ear,nose,jaw,throat,...plumes]
 return svg(1024,1024,box(0,0,1024,1024,background)+shape(bow(),gold)+shape(bow(54),ink)+
  studs.map(([x,y])=>dot(x,y,14,ink)).join('')+shape(contour+details.join(''),gold,even)+
  shape(foot,gold)+shape(jewel,gold),'small flat')
}
for(const [kind,source] of [['flat',tileFlat],['3d',tile3D]]) {
 const name='icon_'+kind
 save(name+'.svg',source)
 const full=await sharp(await raster(source,1024,3)).removeAlpha().png({compressionLevel:9}).toBuffer()
 save(name+'_1024.png',full)
 for(const size of [512,192,180,48,32,16]){
  const src=size<=48?Buffer.from(faviconSource(kind,size)):full
  let frame=sharp(src).resize(size)
  if(size<=48)frame=frame.sharpen({sigma:.55,m1:.55,m2:1.25})
  const png=await frame.removeAlpha().png({compressionLevel:9}).toBuffer()
  save(name+'_'+size+'.png',png)
 }
}

// Windows icon directory with 32-bit uncompressed DIBs and blank AND masks.
async function ico(kind){
 const dir=Buffer.alloc(6+3*16)
 dir.writeUInt16LE(1,2)
 dir.writeUInt16LE(3,4)
 let offset=dir.length
 const payload=[]
 for(const n of [16,32,48]){
  const pixels=await sharp('icon_'+kind+'_'+n+'.png').flip().ensureAlpha().raw().toBuffer()
  for(let i=0;i<pixels.length;i+=4){
   const r=pixels[i]
   pixels[i]=pixels[i+2]
   pixels[i+2]=r
  }
  const dib=Buffer.alloc(40)
  dib.writeUInt32LE(40,0)
  dib.writeUInt32LE(n,4)
  dib.writeUInt32LE(n*2,8)
  dib.writeUInt16LE(1,12)
  dib.writeUInt16LE(32,14)
  dib.writeUInt32LE(pixels.length,20)
  const frame=Buffer.concat([dib,pixels,Buffer.alloc(Math.ceil(n/32)*4*n)])
  const j=6+payload.length*16
  dir[j]=dir[j+1]=n
  dir.writeUInt16LE(1,j+4)
  dir.writeUInt16LE(32,j+6)
  dir.writeUInt32LE(frame.length,j+8)
  dir.writeUInt32LE(offset,j+12)
  payload.push(frame)
  offset+=frame.length
 }
 return Buffer.concat([dir,...payload])
}
for(const kind of ['flat','3d']){
 const buf=await ico(kind)
 save('favicon_'+kind+'.ico',buf)
 if(kind==='3d')save('favicon.ico',buf)
 // Explicit platform filenames for handoff.
 for(const [label,size] of [['apple-touch-icon',180],['pwa-192',192],['pwa-512',512]])
  save(label+'_'+kind+'.png',read('icon_'+kind+'_'+size+'.png'))
}

// Text is used only for the presentation board, never the artwork.
const label=(x,y,t,n,c,spacing=0,f='Helvetica',weight=400,anchor='start') =>
 `<text x="${x}" y="${y}" font-family="${f}" font-size="${n}" fill="${c}" letter-spacing="${spacing}" font-weight="${weight}" text-anchor="${anchor}">${t}</text>\n`
async function sheet(){
 const w=2320,h=2776, dark='#170E13',warm='#F6EEDF',faint='#C6AEA1',rule='#5a3937'
 let s=box(0,0,w,h,dark)+box(0,2220,w,556,warm)
 const layers=[]
 const add=async(fn,x,y,width,radius=0)=>{
  let a=sharp(fn).resize(width)
  if(radius)a=a.composite([{input:Buffer.from(svg(width,width,box(0,0,width,width,'#fff',radius),'mask')),blend:'dest-in'}])
  layers.push({left:x,top:y,input:await a.png().toBuffer()})
 }
 s+=label(96,133,'Scutum',90,warm,-1.7,'Georgia')+shape(diamond(468,104,9),gold)+
 label(505,113,'LEGIO CHESS',25,gold,6,'Helvetica',600)+
 label(809,113,'C1',25,faint,3)+line('M96 184H2224',rule,2)
 for(const [i,[c,name]] of [[ink,'#8F1C2E'],[gold,'#D9B45A'],[pearl,'#FFF4BF']].entries()){
  const x=1540+i*254
  s+=dot(x,104,22,c)+label(x+40,113,name,25,warm,1.7)
 }
 for(const [i,kind] of ['flat','3d'].entries()){
  const x=96+i*1104
  s+=label(x,265,i?'Gold relief':'Flat',48,warm,0,'Georgia')+label(x+1024,262,i?'3D   /   1024 PX':'1024 PX',23,gold,3,'Helvetica',500,'end')
  await add('icon_'+kind+'_1024.png',x,310,1024,218)
  for(const [size,dx,tx] of [[180,10,226],[48,493,577],[16,849,901]]){
   await add('icon_'+kind+'_'+size+'.png',x+dx,1484-size/2,size,size===180?38:0)
   s+=label(x+tx,1493,size+' px',28,faint,.5)
  }
  for(const dx of [398,755])s+=line('M'+(x+dx)+' 1445v78',rule,2)
 }
 s+=line('M96 1638H2224',rule,2)
 for(const light of [false,true]){
  const top=light?2220:1664,suffix=light?'_on_light':'',tone=light?ink:gold
  for (const [x,t] of [[601,'HORIZONTAL'],[1538,'STACKED'],[2055,'ONE COLOUR']])
   s+=label(x,top+67,t,22,tone,4,'Helvetica',600,'middle')
  await add('lockup_horizontal'+suffix+'.png',96,top+155,1010)
  await add('lockup_stacked'+suffix+'.png',1349,top+96,378)
  await add('mark_mono'+(light?'':'_white')+'.svg',1911,top+162,288)
 }
 await sharp(Buffer.from(svg(w,h,s,'comparison'))).composite(layers).png({compressionLevel:9}).toFile('final_sheet.png')
}
await sheet()
