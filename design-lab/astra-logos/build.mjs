import sharp from 'sharp'
import {writeFileSync as write,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const titles=['Scutum','Aquila','Laureate','Denarius','Vexillum']
const ink='#8F1C2E', dark='#390f0a',shine='#fff4bf', ochre='#94510f'
const fix=x=>+x.toFixed(3), fill=f=>f.startsWith('#')||f==='none'?f:'url(#'+f+')'
const g=(body,t='',a='')=>'<g'+(t?' transform="'+t+'"':'')+' '+a+'>\n'+body+'</g>\n'
const pos=(x,y,k=1,a=0)=>'translate('+x+' '+y+') rotate('+a+') scale('+k+')'
const p=(d,f,a='')=>'<path d="'+d+'" fill="'+fill(f)+'" '+a+'/>\n'
const attrs=(c,w,o=1)=>'stroke="'+fill(c)+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round" opacity="'+o+'"'
const line=(d,c,w=1,o=1)=>p(d,'none',attrs(c,w,o))
const alpha=o=>'opacity="'+o+'"'
const c=(x,y,r,f,a='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill(f)+'" '+a+'/>\n'
const ring=(r,f,w,o=1)=>c(512,512,r,'none',attrs(f,w,o))
const box=(x,y,w,h,r,f,a='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill(f)+'" '+a+'/>\n'
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const flip=s=>s+g(s,'translate(1024 0) scale(-1 1)')
const spin=(a,s)=>g(s,'rotate('+fix(a)+' 512 512)')
const diamond=(x,y,w,h=w)=>'M'+x+' '+(y-h)+'l'+w+' '+h+' -'+w+' '+h+' -'+w+' -'+h+'Z'
const clip=(id,d,body)=>'<clipPath id="'+id+'">'+p(d,'#000')+'</clipPath>\n'+g(body,'','clip-path="url(#'+id+')"')
const stops=s=>s.split(' ').map((v,i,t)=>{const [col,x]=v.split(':');return '<stop offset="'+(x??fix(100*i/(t.length-1)))+'%" stop-color="#'+col+'"/>'}).join('')
const grad=(id,s,x=0,y=0,a=0,b=100)=>'<linearGradient id="'+id+'" x1="'+x+'%" y1="'+y+'%" x2="'+a+'%" y2="'+b+'%">'+stops(s)+'</linearGradient>\n'
const rad=(id,s,x=50,y=50,r=50,fx=x,fy=y)=>'<radialGradient id="'+id+'" cx="'+x+'%" cy="'+y+'%" fx="'+fx+'%" fy="'+fy+'%" r="'+r+'%">'+stops(s)+'</radialGradient>\n'
const metal=grad('gold','8b4a12 f3c875:13 fff3b5:24 e9bb5d:41 d9b45a:52 b16e22:68 f3ca70:82 ffe59b:90 935019:100',12,0,80,100)+
grad('edge','fffacf ffdc80:17 a15a18:31 6d330d:39 e3a84b:51 fff6b8:65 c58a37:78 764011:91 ffdb75:100',20,0,75,100)+
grad('mirror','6a2c09 e3a948:12 fff3b2:22 c5892d:37 9e5513:46 edb857:62 fff6bb:78 b77720:92 6d3509:100',0,0,100,12)+
grad('cut','5e2209 a7631a:22 ffdb7f:44 fffac1:51 e0a345:62 82400f:76 d1953b:90 ffee9f:100',0,0,95,70)+
grad('rod','6f310d da9435:12 ffe896:21 fffacb:29 edbf63:42 ba7623:59 75320d:77 b66d19:90 ffdf82:100')+
grad('plane','fffad1 f3ce75:25 d9a345:50 b36d1d:70 f5ce70:100',0,10,95,80)+
grad('light','fffdd6 ffe282:38 c88933:67 fff2ac:100',0,0,85,100)+
grad('shade','c38731 733208:40 9c5411:63 d9983a:100',0,0,100,90)+
grad('recess','451809 a75e13:36 733407:65 42150a:100')+
rad('bead','fffddd fff09c:23 e7ab47:50 9c5512:80 5f2908:100',46,42,61,29,20)+
rad('red','b9343e 8F1C2E:38 691022:67 350610:100',45,40,65,32,15)+
rad('garnet','ab2434 811327:35 570c1c:73 2f0610:100',50,54,54,33,20)+
grad('wine','390611 7a1123:14 a52735:34 8f1c2e:50 691023:72 460819:90 25040a:100',0,0,100,0)+
grad('flag','570818 981829:11 bc3441:22 971829:34 600b1d:52 831022:66 a82937:79 6a0b1e:92 3a040f:100',0,0,100,6)+
grad('letter','fff1b4 f9d982:24 e1b153:54 d9b45a:68 b57929:88 e7bf69:100',0,0,4,100)
const defs=metal+
grad('crest','fffaba fbd680:17 d99f44:38 a45a18:53 e9af4a:71 fde091:87 b77123:100',0,0,90,60)+
rad('body','fffde0 ffdf8b:25 d9ab52:43 a9671e:74 f1c063:94 ffe296:100',44,38,67,27,20)+
grad('cheek','ffefa3 e5b757:42 bd7422:73 8c4511:100',0,0,100,72)+
grad('neck','7f3c0e d69534:26 ffdf83:46 fff1ab:53 e5af49:72 87440e:100',0,0,100,68)+
rad('tile','b82f41 8F1C2E:41 771225:65 4d0919:86 310510:100',48,42,75,22,10)+
grad('coin','8c4a15 d7a247:13 fce398:30 e3b351:47 c48930:67 f5d27a:86 a9641c:100',5,0,85,100)+
'<radialGradient id="glint"><stop stop-color="#fffdeb"/><stop offset=".28" stop-color="#fff1b3" stop-opacity=".64"/><stop offset="1" stop-color="#fff1a3" stop-opacity="0"/></radialGradient>\n'
const gem=(x,y,w,h=w)=>g(p(diamond(0,0,w,h),'edge',attrs(dark,3))+p('M0 0L0 -'+h+' '+w+' 0Z','gold')+p('M0 0L0 '+h+' -'+w+' 0Z','plane')+p('M0 0L0 -'+h+' -'+w+' 0Z',shine),pos(x,y))
const stud=(x,y,r)=>c(x,y,r+3,'cut')+c(x,y,r,'bead',attrs(dark,2))+c(x-r*.32,y-r*.42,r*.18,'#fffee0')
const glint=(x,y,a=0,k=1)=>g('<ellipse rx="70" ry="5" fill="url(#glint)"/><ellipse rx="22" ry="17" fill="url(#glint)" opacity=".65"/>',pos(x,y,k,a))
const relief=(d,f,w=8)=>g(p(d,'#220405',attrs('#230606',w+3,.7)),'translate(1 6)')+p(d,'edge',attrs('edge',w))+p(d,f,attrs('light',2))
const etch=(d,w=3)=>g(line(d,shine,w+1,.69),'translate(0 2.6)')+line(d,'recess',w)
const horse='M144 571C148 487 276 437 270 344Q243 349 216 369L144 415Q132 441 104 436L64 418Q48 413 44 392L35 354Q32 341 45 325L152 183Q157 140 203 106Q185 70 202 12Q248 36 265 85C406 64 536 172 557 367C566 449 534 513 560 571Z'
const eye='M153 230Q168 184 224 191Q199 231 153 230Z'
const nostril='M61 370Q54 335 91 327Q93 354 61 370Z'
const mane='M269 86C411 65 537 176 557 367C566 449 534 513 560 571L463 571C519 357 438 156 269 86Z'
const groove='M272 90C428 133 525 345 464 569L427 569C515 373 422 155 272 90Z'
const jaw='M169 369Q235 314 272 307Q344 295 329 219C378 329 280 316 233 344Z'
const lip='M46 389Q70 389 113 371Q86 397 52 402Z'
const hoof='M98 611H561L574 625V649H85V625Z'
function knight(mono,x=512,y=512,k=1,rev=false,base=true){
let s
if(mono){
 s=p(horse+eye+nostril+groove+jaw+lip,ink,'fill-rule="evenodd"')
 if(base)s+=p(hoof,ink)
}else{
 s=shadow(horse)+relief(horse,'body',10)
 s+=p(mane,'crest')+p(groove,'recess')+
 line('M278 91C427 143 519 339 462 568','light',5)+line('M276 94C419 151 511 379 427 568','shade',4)
 s+=p('M306 91C441 92 551 239 545 409C522 225 448 143 306 91','light')+
 p('M462 571Q478 538 488 449Q498 519 510 571Z','shade')
 for(const d of ['M354 122Q426 135 462 184Q410 142 354 122','M417 176Q495 200 518 271Q481 210 417 176','M464 253Q533 289 547 366Q523 307 464 253','M489 346Q547 392 547 455Q531 410 489 346','M493 441Q537 491 546 553Q523 506 493 441']){
 s+=g(p(d,'#fff5b4'),'translate(0 4)')+p(d,'shade')
 }
 s+=line('M282 86C428 78 530 205 552 355','light',5)
 s+=p('M270 344Q306 344 327 319C335 411 184 492 151 563C163 490 275 435 270 344Z','shade')+
 p('M159 566C204 461 375 445 373 284C445 450 314 501 266 566Z','neck')+
 p('M161 566C247 436 364 464 373 284C378 423 286 449 229 502Q190 532 179 566','light')+
 p('M299 566C394 496 436 422 389 287Q483 443 397 566Z','cheek')+
 p('M319 563Q426 481 412 387Q440 474 363 563Z','light')+
 p('M219 126L255 97Q242 54 202 12Q190 83 219 126','light')+
 p('M213 100Q201 75 206 38Q239 72 243 93Z','shade')+
 line('M203 103Q186 69 202 12Q247 36 265 85','light',5)+
 p('M45 325L152 183Q157 145 203 106Q276 80 330 145Q272 125 233 161L174 183Q158 220 45 325','light')+
 p('M163 189Q207 142 282 160Q229 165 203 180Z','shade')+
 p('M191 266Q228 193 276 184Q324 176 335 239C303 192 259 210 234 238Z','light')+
 p('M138 390Q200 297 255 283C336 259 295 220 317 218C360 315 262 301 230 328Z','cheek')+
 p(jaw,'shade')+line('M169 369Q236 316 274 310Q338 298 331 237','light',4)+
 p('M99 430Q127 391 114 343Q136 310 183 272Q131 337 131 367Q138 409 99 430','shade')+
 p('M44 363Q43 312 102 312Q76 292 45 325Z','light')+
 p('M64 418Q114 437 154 393L211 360L144 415Q132 441 104 436Z','shade')+
 p(lip,dark)+line('M55 404Q87 399 112 374','light',3)+
 p(eye,'#300b06',attrs('shade',5))+p('M162 231Q189 227 221 199Q203 231 162 236Z',shine)+
 c(183,205,4,'#ffecaa')+p(nostril,dark,attrs('shade',3))+
 line('M60 374Q94 359 95 328','light',3)+
 line('M38 351Q34 341 45 325L152 183Q157 140 203 106',shine,4)+
 line('M149 565C159 489 269 445 271 349','light',5)+
 glint(194,129,-39,.75)+glint(390,119,28,.6)
 if(base)s+=box(133,562,429,39,9,'rod',attrs(dark,4))+box(108,587,459,22,7,'rod',attrs(dark,4))+
 p(hoof,'rod',attrs(dark,5))+line('M100 616H558L571 628','light',4)+line('M89 645H571','gold',4)+glint(218,622,0,.86)
}
return g(s,pos(x,y,k)+' scale('+(rev?-1:1)+' 1) translate(-305 '+(base?-330:-288)+')')
}
const svg=(w,h,body,title,mono=false)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
<title>Legio Chess — ${title}</title>
${mono?'':'<defs>\n'+defs+'</defs>\n'}${body}</svg>`
const raster=(s,w)=>sharp(Buffer.from(s),{density:144}).resize(w).png().toBuffer()
const tile=box(0,0,1024,1024,0,'tile')+
g(repeat(96,i=>spin(i*3.75,p('M511 222L505 -235H519L513 222Z','#ffc37a'))),'',alpha(.027))+
g(repeat(36,i=>spin(i*10,'<ellipse cx="512" cy="512" rx="452" ry="566" fill="none" stroke="#ffbd82" stroke-width="1.2"/>')),'',alpha(.051))
const shadow=d=>repeat(23,i=>g(p(d,'#1e0307',attrs('#1e0307',4+2.5*i)),'translate(2 '+fix(9+i*.58)+')',alpha(fix(.056-i*.002))))
function scutum(m){
 const shield=t=>`M512 ${78+t} Q${731-t*.55} ${78+t} ${858-t} ${150+t*.6} L${858-t} ${720-t*.47} Q${858-t} ${866-t} 512 ${951-t} Q${166+t} ${866-t} ${166+t} ${720-t*.47} L${166+t} ${150+t*.6} Q${293+t*.55} ${78+t} 512 ${78+t}Z`
 if(m)return p(shield(0)+shield(45),ink,'fill-rule="evenodd"')+knight(m,497,480,.871)+p(diamond(512,838,27,23),ink)
 let s=shadow(shield(0))+g(p(shield(0),'shade',attrs(dark,8)),'translate(0 8)')+p(shield(0),'edge',attrs('light',3))+p(shield(10),'mirror',attrs('recess',4))+
 p(shield(35),'cut',attrs('light',3))+p(shield(47),'wine',attrs(dark,5))+
 clip('vault',shield(48),p('M512 108V932H134V108Z','#ffc778',alpha(.056))+
 g(repeat(37,i=>line('M'+(216+16*i)+' 80v850','#fcb876',1.15,.15))))+
 line(shield(64),'light',2.1,.79)+line(shield(72),'gold',1.5,.82)
 s+=flip(stud(190,185,12)+stud(190,444,10)+stud(190,699,12)+stud(292,123,9)+stud(307,849,9)+
 line('M267 271V213Q326 188 376 181','gold',4)+p('M261 227L267 314L273 227Z','gold')+
 p('M311 211L331 198L356 195L336 208Z','gold')+
 p('M317 783Q365 811 447 836Q365 825 317 783Z','gold'))
 s+=stud(512,101,11)+stud(512,927,10)+gem(512,839,28,24)+
 knight(m,497,480,.871)+glint(368,89,-9)+glint(174,324,90)+glint(759,826,-36,.7)
 return s
}
function aquila(m){
 // Each primary is a separate tapered vane. The wing shoulders wrap over them.
 const primaries=[
 ['M293 315Q173 289 52 142Q67 352 243 422Z','M69 188Q117 302 220 359','M54 149Q101 308 246 415Q85 348 54 149Z'],
 ['M250 433Q145 393 68 315Q106 480 244 504Z','M81 338Q144 433 237 462','M81 343Q135 456 238 497Q125 467 81 343Z'],
 ['M252 512Q150 485 97 448Q154 589 271 589Z','M112 464Q178 532 259 549','M112 470Q175 555 259 582Q162 581 112 470Z'],
 ['M278 604Q196 591 147 562Q201 665 329 682Z','M167 580Q228 627 302 639','M167 584Q234 650 305 669Q215 649 167 584Z']]
 let wing=primaries.map(([d,v,h],i)=>m?p(d,ink):relief(d,'gold',5)+p(h,'shade')+etch(v,3)+g(line(v,'light',3),'translate(1 -3)')).join('')
 const mantle='M347 718C239 620 219 507 219 415Q223 365 252 330Q206 307 168 262Q222 290 295 302L318 320Q171 482 359 668Z'
 wing+=m?p(mantle,ink):relief(mantle,'mirror',5)+p('M178 270Q238 303 295 305L312 319Q229 395 243 485Q213 395 272 327Q204 300 178 270Z','light')+
 etch('M297 325Q168 467 338 676',4)+line('M287 327Q161 466 331 678','light',3)
 const fin='M419 742L512 923L605 742Z'
 const cap='M239 743L289 710H735L785 743L735 776H289Z'
 let bottom=m?p('M435 811L512 935L589 811Z',ink)+p(cap+diamond(512,743,31,20),ink,'fill-rule="evenodd"'):
 relief(fin,'mirror',7)+p('M451 766L512 923V792Z','light')+p('M512 923L564 772H535Z','shade')+
 box(424,761,176,45,12,'rod',attrs(dark,4))+box(443,796,138,22,6,'rod',attrs(dark,4))+
 relief(cap,'rod',6)+flip(gem(281,743,42,32)+box(315,706,24,76,6,'mirror',attrs(dark,3))+
 box(346,711,11,65,4,'mirror',attrs(dark,2)))+glint(419,727)
 const boss=diamond(512,743,88,86)
 bottom+=m?'':
 relief(boss,'cut',4)+p(diamond(512,743,69,67),'garnet',attrs(dark,3))+gem(512,743,47,46)+glint(483,690,-45,.5)
 return flip(wing)+knight(m,513,354,.722)+g(bottom,'translate(0 -15)')
}
function laureate(m){
 const leaf='M0 0C-43 -43 -36 -102 0 -146C23 -105 47 -60 0 0Z'
 function blade(x,y,a,k){
 return g(m?p(leaf,ink):relief(leaf,'gold',3)+p('M0 -3Q8 -65 0 -145C33 -100 36 -55 0 -3','plane')+
 p('M0 -4Q-37 -65 0 -145Q-20 -75 0 -4','light')+
 p('M0 0Q12 -65 0 -141Q4 -80 -5 -10Z','shade')+line('M0 -11Q10 -88 0 -140',shine,1.8),pos(x,y,k,a))
 }
 let w=line('M561 925C330 880 115 752 115 493Q115 277 310 157',m?ink:'gold',m?18:12)
 for(let i=0;i<7;i++){
 const a=13+20.5*i, t=a*Math.PI/180, x=fix(512-395*Math.sin(t)),y=fix(506+395*Math.cos(t)),k=[.91,1,1,1,.98,.92,.83][i]
 w+=blade(x,y,a-120,k*1.08)+blade(x,y,a-63,k*.94)
 }
 w+=blade(289,171,57,.94)
 let med=m?'':shadow('M205 509A307 307 0 1 1 819 509A307 307 0 1 1 205 509Z')+
 c(512,509,316,'edge',attrs(dark,4))+c(512,509,304,'garnet',attrs('light',3))+c(512,509,288,'none',attrs('gold',2))
 return g(med+flip(w)+ (m?p(diamond(512,127,38,53),ink):gem(512,127,39,51)+gem(512,908,45,41)+
 glint(235,370,-59,.65))+knight(m,491,485,.71),pos(26.624,26.624,.948))
}
function denarius(m){
 const L='M281 287H326V329H356V287H399V329H429V287H474V363L418 393V684H595Q693 684 720 647H736L704 747H283V731Q328 729 328 686V393L281 363Z'
 const C='M742 418H724C703 351 665 331 620 331C504 331 507 596 627 596Q700 596 733 504H751L739 598Q683 636 611 636C515 636 462 560 462 469C462 351 548 289 628 289Q685 289 718 308L730 288H742Z'
 if(m)return ring(413,ink,39)+ring(352,ink,14)+p(L+C,ink)+repeat(4,i=>spin(i*90,p(diamond(512,138,15),ink)))
 const disc='M75 512A437 437 0 1 1 949 512A437 437 0 1 1 75 512Z'
 let s=shadow(disc)+c(512,523,438,'shade',attrs(dark,6))+c(512,512,438,'edge',attrs('light',4))+
 ring(425,'coin',12)+ring(416,'recess',5)+c(512,512,413,'mirror')+c(512,512,403,'shade')+
 repeat(88,i=>spin(i*360/88,box(505,113,14,35,5,'rod',attrs('#5b2c09',1))))+
 c(512,512,361,'cut',attrs('light',3))+c(512,512,349,'coin',attrs('shade',3))+
 ring(339,'light',3)+ring(334,'shade',2)
 s+=repeat(4,i=>spin(i*90,p(diamond(512,131,30,34),'edge',attrs('shade',3))+p(diamond(512,131,19,22),'red',attrs(dark,3))))
 // Fine engine turning, pressed into the table of the coin
 s+=g(repeat(60,i=>spin(i*6,'<ellipse cx="512" cy="512" rx="289" ry="328" fill="none" stroke="#8f4b11" stroke-width="1.6"/>')),'',alpha(.24))
 s+=g(repeat(144,i=>spin(i*2.5,line('M512 239v108','light',1.4,.6))),'',alpha(.42))
 s+=repeat(2,i=>spin(i*180,gem(512,229,17,19)))
 const lc=L+C
 s+=g(p(lc,'gold',attrs('#fffac8',12)),'translate(0 4)')+p(lc,'recess',attrs('cut',11))+p(lc,'garnet',attrs(dark,4))+
 line('M288 293V358L335 388V686Q335 721 309 735M436 298V336H393V298M363 296V335H320V294M427 691H595Q683 691 725 654','#b74041',3,.58)+
 line('M469 469C469 356 550 295 628 295Q685 296 716 314M524 467C524 543 561 603 627 603Q704 603 738 513','#c94849',3,.6)
 return s+glint(252,163,-37,1.35)+glint(889,723,-60,1)+glint(433,185,-16,.62)
}
function vexillum(m){
 const field='M189 160H835V769L512 940L189 769Z'
 const inner='M224 202H800V748L512 899L224 748Z'
 const rod='M64 148L143 103V129H881V103L960 148L881 193V167H143V193Z'
 const checkers=repeat(9,i=>box(287+50*i,696+(i%2)*50,50,50,0,m?ink:'gold'))
 const emblem=knight(m,519,455,.726,true,false)
 if(m)return p(field+inner,ink,'fill-rule="evenodd"')+p(rod,ink)+emblem+checkers+
 flip(box(204,88,62,113,5,ink)+box(319,88,62,113,5,ink))+p(diamond(512,842,23),ink)
 let s=shadow(field)+p(field,'mirror',attrs(dark,10))+line(field,'light',4)+p(inner,'flag',attrs('shade',5))+
 line('M203 209V760L512 923L821 760V209','shade',3)+
 line('M239 209V737L512 882L785 737V209','gold',3)+
 line('M252 211V730L512 867L772 730V211','gold',1.5)
 s+=clip('hem',inner,box(211,687,602,116,0,'wine')+clip('chequy',repeat(11,i=>'M'+(226+52*i)+' '+(696+((i+1)%2)*50)+'h52v50h-52Z'),box(224,696,576,100,0,'mirror'))+
 box(209,683,600,13,1,'rod')+box(209,796,600,12,1,'rod')+
 p('M351 687H667L512 768Z','#ffdd7a',alpha(.066)))
 s+=gem(512,844,24)+emblem
 s+=box(119,124,786,48,11,'rod',attrs(dark,4))+
 flip(gem(112,148,58,42)+box(154,115,25,66,6,'mirror',attrs(dark,3))+
 box(178,121,13,54,4,'mirror',attrs(dark,3)))
 s+=box(190,169,644,45,4,'rod',attrs(dark,4))+box(189,202,646,24,4,'mirror',attrs('light',2))
 s+=flip([203,322].map(x=>box(x,91,84,129,15,'flag',attrs(dark,4))+box(x+3,92,78,128,10,'none',attrs('gold',7))+
 box(x+10,104,64,6,2,'#ec7070',alpha(.5))+stud(x+42,178,14)).join(''))
 s+=box(464,84,96,137,13,'mirror',attrs(dark,4))+box(475,89,74,125,6,'rod',attrs('shade',4))+
 p(diamond(512,156,31,40),'wine',attrs('shade',3))+gem(512,156,18,26)+glint(432,136,0,.49)+glint(264,800,28,.9)
 return s
}
const marks=[scutum,aquila,laureate,denarius,vexillum]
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
function type(m){
 let s=caps.map(([x,d])=>g(m?p(d,ink,'fill-rule="evenodd"'):p(d,'letter','fill-rule="evenodd" '+attrs('light',1.7))+line(d,'light',1.2,.85),pos(x,0))).join('')
 const f=m?ink:'#ebca84'
 s+=g(small.map(([x,d])=>g(p(d,f),pos(x,0))).join(''),pos(275,266))
 s+=g(p('M0 300L186 297V303Z',f)+p(diamond(211,300,11),f)+p('M1023 300L837 297V303Z',f)+p(diamond(812,300,11),f))
 return s
}
const lock=(i,m)=>svg(1600,480,g(marks[i](m),pos(0,0,.46875))+g(type(m),pos(517,73)),titles[i]+' horizontal'+(m?' • one colour':''),m)
async function exportSet(i){
 const id='C'+(i+1),name=titles[i],folder=id+'/'+id+'_'
 mkdirSync(id,{recursive:true})
 const save=async (key,source,w=1024)=>{
  write(folder+key+'.svg',source)
  const buf=await raster(source,w)
  write(folder+key+(key.startsWith('lockup')?'':'_1024')+'.png',buf)
  if(key==='icon'||key==='mark_mono')write(folder+key+'_48.png',await sharp(buf).resize(48).png().toBuffer())
 }
 const mark=marks[i](false)
 await save('icon',svg(1024,1024,tile+mark,name+' app icon'))
 await save('mark',svg(1024,1024,mark,name))
 await save('mark_mono',svg(1024,1024,marks[i](true),name+' • one colour',true))
 await save('lockup',lock(i,false),1600)
 await save('lockup_mono',lock(i,true),1600)
}
const label=(x,y,t,size=20,col='#e9d9bd',spacing=0,center=false,family='Helvetica',weight=400)=>`<text x="${x}" y="${y}" font-family="${family}" font-size="${size}" letter-spacing="${spacing}" fill="${col}" font-weight="${weight}" text-anchor="${center?'middle':'start'}">${t}</text>`
async function sheet(){
 const w=2640,h=1510, ivory='#f6eedf',old='#d9b45a',muted='#b69c89'
 let s=box(0,0,w,h,0,'#170f12')+box(0,1054,w,456,0,ivory)
 s+=label(74,109,'Legio Chess',78,'#f6e6c3',0,false,'Georgia')+
 label(574,98,'EMBLEM STUDIES',23,old,5)+line('M879 90H1910','#624334',1.5)+
 box(1972,69,36,36,18,ink)+label(2025,96,'#8F1C2E',24,ivory,2)+box(2208,69,36,36,18,old)+label(2261,96,'#D9B45A',24,ivory,2)+
 box(2444,69,36,36,18,shine)+label(2497,96,'GILT',22,ivory,2)
 const row=(y,t,sub,light=false)=>label(74,y,t,21,light?ink:old,2.4,false,'Helvetica',600)+label(74,y+34,sub,21,light?'#745251':muted)
 s+=row(452,'APP ICON','1024 px master')+row(765,'48 PX','Actual size')+row(910,'LOCKUP','Full colour')+
 row(1173,'ONE INK','Oxblood',true)+row(1370,'LOCKUP','One ink',true)
 for(const y of [162,824])s+=line('M74 '+y+'H2566','#573936',1.5)
 s+=line('M74 1303H2566','#d9cbb4',1.5)
 const parts=[]
 for(let i=0;i<5;i++){
 const x=504+i*460,id='C'+(i+1),path=id+'/'+id+'_'
 s+=label(x-105,223,id,23,old,2,true,'Helvetica',600)+label(x+34,225,titles[i],38,ivory,.1,true,'Georgia')
 const add=async (file,y,width,radius=0)=>{
 let data=sharp(path+file+'.png').resize(width)
 if(radius)data=data.composite([{input:Buffer.from(svg(width,width,box(0,0,width,width,radius,'#fff'),'mask',true)),blend:'dest-in'}])
 parts.push({input:await data.png().toBuffer(),top:y,left:x-width/2})
 }
 await add('icon_1024',268,400,88)
 await add('icon_48',731,48,10)
 await add('lockup',872,400)
 await add('mark_mono_1024',1071,214)
 await add('lockup_mono',1340,400)
 }
 await sharp(Buffer.from(svg(w,h,s,'Concept comparison',true))).composite(parts).png().toFile('logos_sheet.png')
}
if(!process.argv.includes('--sheet'))for(let i=0;i<5;i++)await exportSet(i)
await sheet()
