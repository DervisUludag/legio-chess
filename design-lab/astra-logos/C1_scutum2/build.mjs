/** Legio Chess · Scutum II. All output paths are local to this directory. */
import { mkdirSync, readFileSync as read, writeFileSync as save } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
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
<title>Legio Chess — Scutum II · ${title}</title>
${defs?'<defs>\n'+defs+'</defs>\n':''}${body}</svg>\n`

// C1_final knight geometry and relief, kept at original coordinates.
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
const stops = s => s.split(' ').map(v=>{
 const [p,c,a]=v.split(':')
 return '<stop offset="'+p+'%" stop-color="#'+c+'"'+(a?' stop-opacity="'+a+'"':'')+'/>'
}).join('')
const grad = (id,x,y,X,Y,s) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x}" y1="${y}" x2="${X}" y2="${Y}">${stops(s)}</linearGradient>\n`
const radial = (id,x,y,r,s) => `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${r}">${stops(s)}</radialGradient>\n`
const blur = (id,r) => `<filter id="${id}" x="-30%" y="-40%" width="160%" height="200%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${r}"/></filter>\n`
const shadow = (d,id,dx,dy,o) => group(shape(d,'#230308'),at(dx,dy),`opacity="${o}" filter="url(#${id})"`)
const metals =
 blur('cast',16)+blur('contact',7)+blur('soft',2.2)+
 radial('ground',339,154,906,'0:ae2738 38:8f1c2e 73:5a0b1d 100:330713')+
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
 '<clipPath id="horse">'+shape(profile,'#000')+'</clipPath>\n'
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

// Long rails curve gently outwards. The two ends describe equal arcs.
// Interpolate corner positions separately to keep the rim nearly uniform.
function scutum(t=0){
 const x=152+t, a=166+t, b=209+.86*t, c=281+.66*t, y=42+t
 return `M512 ${y} C${391+.3*t} ${y} ${c} ${58+t} ${b} ${84+.8*t}
 Q${a} ${99+.75*t} ${a} ${144+.62*t}
 Q${x-14} 508 ${a} ${872-.62*t}
 Q${a} ${917-.75*t} ${b} ${932-.8*t}
 C${c} ${958-t} ${391+.3*t} ${1016-y} 512 ${1016-y}
 C${633-.3*t} ${1016-y} ${1024-c} ${958-t} ${1024-b} ${932-.8*t}
 Q${1024-a} ${917-.75*t} ${1024-a} ${872-.62*t}
 Q${1038-x} 508 ${1024-a} ${144+.62*t}
 Q${1024-a} ${99+.75*t} ${1024-b} ${84+.8*t}
 C${1024-c} ${58+t} ${633-.3*t} ${y} 512 ${y}Z`.replace(/\s+/g,' ')
}
const studs = [[512,66],[512,950],...[[195,127],[178,333],[178,683],[195,889]].flatMap(([x,y])=>[[x,y],[1024-x,y]])]
const arc = (x,y,r) => `M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`
const pair = art => art+group(art,'translate(1024 0) scale(-1 1)')
const defs = metals+
 grad('lacquer',198,0,826,0,'0:27020e 4:55091a 11:8f1c2e 19:bd303c 24:c93541 35:b42739 56:8f1c2e 79:720e22 91:520618 97:340313 100:24010c')+
 grad('wash',0,84,0,928,'0:36030c:0.65 12:ff8e68:0.08 38:8f1c2e:0 76:440317:0.23 100:270010:0.71')+
 grad('rail',152,0,872,0,'0:6e2e09 4:e7ac4a 7:ffdf7b 14:ae6018 25:f5c362 33:fff0a0 48:d99b3e 60:9d5415 74:e9b458 82:fff0a0 92:b87121 96:dd9e38 100:733307')+
 grad('wing',245,562,401,806,'0:fffbce 24:f4ca69 39:ffe599 66:d18b30 84:fdd879 100:985014')+
 grad('fold',263,599,398,775,'0:dc9f38 48:984709 77:c58426 100:944610')+
 grad('collar',-90,-81,90,100,'0:fff4b4 16:e9ae45 37:a2520d 50:f1b84c 63:fff1a1 80:c3791d 98:7a3309')+
 grad('recess',-60,-90,66,86,'0:391303 43:68300c 84:b86c19 100:fff4a0')+
 radial('dome',-32,-43,133,'0:fffbd4 9:fff4a9 29:ffdc70 48:ecae43 65:c87a21 79:8e3e0a 89:773006 97:d3862d 100:ffce66')+
 grad('glint',-29,-82,-29,-34,'0:fffbd1:0.93 62:fffbd1:0.22 100:fffbd1:0')+
 grad('inlay',0,-55,0,55,'0:350511 42:741224 82:8f1c2e 100:530a17')+
 '<clipPath id="field">'+shape(scutum(48),'#000')+'</clipPath>\n'

function rivet(x,y,k=1){
 return group(dot(1,3,16,'#4c1704','filter="url(#soft)" opacity=".76"')+
  dot(0,0,16,'bossLip')+dot(0,0,13.6,'#5d2006')+dot(0,0,12,'boss'),at(x,y,k))
}
function panel(metal,small){
 if(!metal) return box(0,0,1024,1024,wine)+shape(scutum(2),ink)+
  shape(scutum()+scutum(48)+(small?'':studs.map(([x,y])=>arc(x,y,11)).join('')),gold,even)
 return box(0,0,1024,1024,'ground')+shadow(scutum(),'cast',4,16,.76)+
  group(shape(scutum(),'side',stroke('#351006',3)),at(0,9))+
  shape(scutum(),'edge',stroke('edge',2))+shape(scutum(7),'rail',stroke('#985313',2))+
  shape(scutum(40),'turn',stroke('edge',2.5))+shape(scutum(48),'lacquer')+shape(scutum(48),'wash')+
  group(line(scutum(48),'#20000c',27,.7),'','clip-path="url(#field)" filter="url(#contact)"')+
  line(scutum(48),'#470e09',3)+
  (small?'':line(scutum(64),'rail',2.5,.86)+studs.map(([x,y])=>rivet(x,y,.87)).join(''))
}

const studies=[
 {id:'V1',name:'Subtle',k:.93,top:-21,cy:720,r:108},
 {id:'V2',name:'Wings',k:.86,top:-15,cy:699,r:104},
 {id:'V3',name:'L monogram',k:.9,top:-14,cy:724,r:137}
]
function knight({k,top},metal,small){
 const eye48='M344 374 Q366 304 451 321 Q408 382 344 374Z'
 const cuts48=[eye48,ear,nose,throat]
 const art=metal?relief()+(small?shape(eye48,'#370608')+shape(channel,'#641e06')+
   shape(throat,'#79330c')+line('M313 711H741','#440807',18):''):
   shape(contour+(small?cuts48:cuts).join(''),gold,even)+shape(foot,gold)
 return group(art,at(512-519*k,top,k))
}

// Each vane is split at its ridge. Negative spaces fan out from the hub.
const feathers=[
 ['M238 501 C255 643 340 693 455 708 L448 751 C290 704 229 624 238 501Z',
  'M238 501 C255 643 340 693 455 708 L451 729 C309 693 243 643 238 501Z'],
 ['M243 643 C290 716 386 747 458 772 L490 792 C354 781 258 723 243 643Z',
  'M243 643 C290 716 386 747 458 772 L471 782 C343 757 264 700 243 643Z'],
 ['M265 739 Q345 790 477 810 L489 858 Q303 833 265 739Z',
  'M265 739 Q345 790 477 810 L483 834 Q314 811 265 739Z']
]
const sparks=[
 ['M434 697 L317 746 L343 758 L245 827 L382 774 L354 760 L444 741Z',
  'M434 697 L317 746 L343 758 L245 827 L357 757 L338 747 L439 720Z']
]
const keys=[
 ['M411 688 L277 758 L317 765 L258 834 L371 767 L331 758 L433 724Z',
  'M411 688 L277 758 L317 765 L258 834 L344 765 L303 757 L431 696Z']
]
function ornaments(v,metal,small){
 const designs=[sparks,feathers,keys][studies.indexOf(v)]
 const rays=designs.map(([d,ridge])=>metal?
  shadow(d,'soft',1,6,.84)+shape(d,'fold',stroke('#651f07',4))+
  shape(ridge,'wing')+line(d,'edge',small?5:2.4):shape(d,gold)).join('')
 return pair(rays)
}

// The umbo occupies the centre of the chess piece's lower moulding.
// Work in a common local circle, radius 120, for all three sizes.
const initial='M-47 -56H15V-48Q-3 -47 -3 -35V30Q-3 42 8 42H18Q39 42 47 17H55L47 56H-47V48Q-32 47 -32 36V-36Q-32 -47 -47 -48Z'
const initial48='M-40 -57H-2V19H47V57H-40Z'
function hub({id,r,cy},metal,small){
 const monogram=id==='V3'
 const letter=small?initial48:initial
 const flange='M-119 -81L-84 -116H84L119 -81V81L84 116H-84L-119 81Z'
 const pins=[[-96,-80],[96,-80],[-96,80],[96,80]]
 const atHub=at(512,cy,r/120)
 let art=''
 if(!metal){
  art=dot(0,0,small?134:130,ink)+dot(0,0,120,gold)+dot(0,0,small?95:100,ink)+
   dot(0,0,small?72:84,gold)+(monogram?shape(letter,ink):'')
 }else{
  art=shadow(arc(0,0,120),'contact',3,11,.89)+dot(0,5,122,'side')+
   dot(0,0,121,'edge')+dot(0,0,115,'collar',stroke('#8f430e',2))+
   dot(0,0,101,'recess',stroke('#fff2a0',2))+
   dot(0,0,92,'#541e06')+dot(0,0,86,'dome',stroke('edge',3))+
   shape('M-77 -10 A78 78 0 0 1 52 -57 Q-36 -65 -77 -10Z','glint')
  if(!monogram && !small) art+=[-1,1].map(i=>[-1,1].map(j=>rivet(76.5*i,76.5*j,.4)).join('')).join('')
  if(monogram) art+=group(group(shape(letter,pearl),at(0,3))+
    shape(letter,'inlay',stroke('#6d2e07',2.5)),'scale(1.06)')
 }
 if(monogram && small){
  art=shape(flange,metal?'collar':gold,stroke(metal?'#4a1609':ink,9))+art
 }
 if(monogram && !small){
  const mount=metal?
   shadow(flange,'contact',2,9,.9)+group(shape(flange,'side'),at(0,6))+
   shape(flange,'edge',stroke('#481505',3))+group(shape(flange,'collar',stroke('#b46e1b',2)), 'scale(.95 .94)')+
   pins.map(([x,y])=>rivet(x,y,.75)).join(''):
   shape(flange,ink,stroke(ink,22))+shape(flange+pins.map(([x,y])=>arc(x,y,9)).join(''),gold,even)
  art=mount+group(art,'scale(.83)')
 }
 return group(art,atHub)
}
function icon(v,kind,small=false){
 const metal=kind==='3d'
 return svg(1024,1024,panel(metal,small)+ornaments(v,metal,small)+
  knight(v,metal,small)+hub(v,metal,small),v.id+' · '+v.name+' · '+(metal?'Gold relief':'Flat'),metal?defs:'')
  .replace(/\d+\.\d{7,}/g,n=>String(+Number(n).toFixed(6)))
}
async function render(source,size,k=1){
 return sharp(Buffer.from(source),{density:72*k}).resize(size).removeAlpha().png({compressionLevel:9}).toBuffer()
}
// Optical drawing on a 16-unit grid. Retain the ear, eye and crest channel.
function micro({id},kind){
 const metal=kind==='3d'
 const foil=metal?'tip16':gold
 const rim16='M2 1.46 Q8 .43 14 1.46 V14.53 Q8 15.56 2 14.53Z'
 const face16='M3 2.33 Q8 1.65 13 2.33 V13.66 Q8 14.34 3 13.66Z'
 const head16='M4.7 9.65 C5.1 8.45 7.1 7.95 7.2 6.14 L5 7.98 L3.79 7.62 L3.56 6.8 L5.31 4.62 Q5.4 4.21 6.05 3.69 L5.84 2.5 Q6.9 2.46 7.36 3.15 C10.62 2.88 12.4 5.36 12 9.65 H10.95 Q11.3 5.99 8.27 4 Q10.12 6.36 9.39 9.65Z'
 const eye16='M5.55 5.8Q5.62 4.53 7.25 4.69 Q6.99 5.88 5.55 5.8Z'
 const base16='M5 10.25 H11L11.5 11 H4.5Z'
 const trim16={
  V1:'M6.75 11.3L4.6 12.11L5.1 12.35L3.6 13.6L6.88 12.28Z',
  V2:'M6.9 11.8 Q4.55 11.04 3.32 8.5 Q3.5 12.31 6.95 13.3Z',
  V3:'M6 11.4L3.42 13.46L6 12.84Z'
 }
 const surround=metal?'#620b19':ink
 const art=shape(rim16,metal?'rim16':gold)+shape(face16,metal?'red16':ink)+
  shape(head16,metal?'head16':gold)+shape(eye16,metal?'#460e04':ink)+
  shape(base16,foil)+shape(trim16[id],foil)+group(shape(trim16[id],foil),'translate(16 0) scale(-1 1)')+
  (id==='V3'?box(5.5,8.8,5,5.1,surround,1)+box(6,9.58,4,4.3,metal?'coin16':gold,.98)+
    shape('M7 10.45H8V12H9.18V13H7Z',metal?'#470508':ink):
   dot(8,12,2.24,surround)+dot(8,12,1.65,metal?'coin16':gold))
 const shades=metal?radial('ground',339,154,906,'0:ae2738 38:8f1c2e 73:5a0b1d 100:330713')+
  radial('coin16',7.4,11.2,2.65,'0:fff9b2 55:efb04d 100:a8580b')+
  grad('rim16',2,0,14,0,'0:dc9941 23:fff3aa 54:e1a244 73:ffed94 100:cb872b')+
  grad('red16',3,0,13,0,'0:620b19 35:8f1c2e 100:4d0718')+
  radial('head16',6,4.5,7,'0:fff5b0 60:edb147 100:cf842a')+
  grad('tip16',4,9,10,14,'0:fac964 55:f8d47a 100:cf842a'):''
 return svg(1024,1024,box(0,0,1024,1024,metal?'ground':wine)+group(art,'scale(64)'),id+' · 16 px',shades)
}
for(const v of studies){
 mkdirSync(v.id,{recursive:true})
 for(const kind of ['3d','flat']){
  const file=v.id+'/icon_'+kind
  const source=icon(v,kind)
  save(file+'.svg',source)
  const full=await render(source,1024,3)
  save(file+'_1024.png',full)
  save(file+'_180.png',await sharp(full).resize(180).png().toBuffer())
  save(file+'_16.png',await sharp(Buffer.from(micro(v,kind))).resize(16).sharpen({sigma:.55,m1:.55,m2:1.3}).removeAlpha().png().toBuffer())
  save(file+'_48.png',await sharp(Buffer.from(icon(v,kind,true))).resize(48).sharpen({sigma:.55,m1:.5,m2:1.2}).removeAlpha().png().toBuffer())
 }
}

// Presentation sheet. Only the 1024 px previews have a corner mask.
// The two magnifications are exact nearest-neighbour enlargements of each PNG.
const columns=[{id:'../C1_final',name:'Original'},...studies]
const board='scutum2_sheet.png'
const W=4608, H=3460, margin=124, pitch=1112
const photo=(column,kind,n)=>column.id+'/icon_'+kind+'_'+n+'.png'
const label=(x,y,str,n,fill,ls=0,font='Helvetica',anchor='start',weight=400)=>
 `<text x="${x}" y="${y}" font-family="${font}" font-size="${n}" fill="${fill}" letter-spacing="${ls}" font-weight="${weight}" text-anchor="${anchor}">${str}</text>\n`
async function sheet(){
 const dark='#190e14', ivory='#FAF1DF', soft='#CEB8A9', rule='#664439'
 const layers=[]
 let s=box(0,0,W,H,dark)+box(0,1860,W,H-1860,ivory)
 s+=label(margin,160,'Scutum II',132,ivory,-3,'Georgia')+shape(diamond(803,122,16),gold)+
  label(862,142,'LEGIO CHESS',54,gold,13,'Helvetica','start',600)
 for(const [i,[c,name]] of [[ink,'Oxblood'],[gold,'Polished gold'],[pearl,'Highlight']].entries()){
  const x=3056+i*516
  s+=dot(x,128,38,c)+label(x+68,120,name,38,ivory)+label(x+68,169,c,30,soft,4)
 }
 s+=line('M124 239H4484',rule,3)
 for(const [j,kind] of ['3d','flat'].entries()){
  const y=j?2010:395,fg=j?wine:ivory,accent=j?ink:gold,muted=j?'#694B43':soft
  for(const [i,col] of columns.entries()){
   const x=margin+i*pitch, id=i?col.id:'C1_final'
   s+=label(x,y-56,id,39,accent,2,'Helvetica','start',600)+
    label(x+(i?111:216),y-54,col.name,59,fg,-.5,'Georgia')+
    label(x+1024,y-57,j?'FLAT   /   1024 PX':'GOLD RELIEF   /   1024 PX',28,muted,3,'Helvetica','end',500)
   const mask=Buffer.from(svg(1024,1024,box(0,0,1024,1024,'#fff',184),'preview mask'))
   layers.push({left:x,top:y,input:await sharp(photo(col,kind,1024)).composite([{input:mask,blend:'dest-in'}]).png().toBuffer()})
   const cy=y+1232
   s+=line('M'+(x+512)+' '+(cy-94)+'v188',j?'#CEB998':rule,2)
   for(const [k,n] of [48,16].entries()){
    const base=x+546*k,src=photo(col,kind,n)
    s+=label(base,cy-28,n+' px',52,fg,0,'Georgia')+
     label(base,cy+36,'1×',32,muted,1)+label(base+336,cy+152,(192/n)+'×',29,muted,2,'Helvetica','middle')
    layers.push({left:base+108-n/2,top:cy+25-n/2,input:read(src)})
    layers.push({left:base+240,top:cy-96,input:await sharp(src).resize(192,192,{kernel:'nearest'}).png().toBuffer()})
   }
  }
 }
 await sharp(Buffer.from(svg(W,H,s,'Comparison'))).composite(layers).removeAlpha().png({compressionLevel:9}).toFile(board)
}
await sheet()

// Verify the self-contained vector files, output sizes and native sheet samples.
for(const [i,col] of columns.entries()) for(const [j,kind] of ['3d','flat'].entries()){
 if(i){
  const art=read(col.id+'/icon_'+kind+'.svg','utf8')
  assert(!/<(?:image|text|script|foreignObject)|href=|undefined|NaN/.test(art))
  const ids=[...art.matchAll(/ id="([^"]+)"/g)].map(m=>m[1])
  assert.equal(ids.length,new Set(ids).size)
  for(const [,id] of art.matchAll(/url\(#([^)]+)\)/g)) assert(ids.includes(id),id)
  if(kind==='flat') assert(!/Gradient|filter|opacity/.test(art))
 }
 for(const n of [1024,180,48,16]){
  const png=sharp(photo(col,kind,n))
  const m=await png.metadata()
  assert(m.width===n && m.height===n && m.channels===3)
  if(n<=48){
   const left=margin+pitch*i+(n===16?546:0)+108-n/2,top=(j?2010:395)+1232+25-n/2
   const crop=await sharp(board).extract({left,top,width:n,height:n}).removeAlpha().raw().toBuffer()
   assert(crop.equals(await png.raw().toBuffer()))
  }
 }
}
console.log('Verified six SVG masters, 24 PNG exports and all 16 native small samples on the comparison sheet.')
