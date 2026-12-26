// node design-lab/fable/build_new_themes2.mjs  (from the app repo root) — renders C5_new2/{dark,light,steel} + new_themes2_sheet.png
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {make,BLOSSOM_M4,MINT_M4,LILAC_M4} from './c5.mjs';
const dir=path.dirname(fileURLToPath(import.meta.url));const out=path.join(dir,'C5_new2');
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});
const S=['home','army','result'],TH=[['blossom',BLOSSOM_M4,'Blossom'],['mint',MINT_M4,'Mint'],['lilac',LILAC_M4,'Lilac']];
for(const [k,T] of TH){fs.mkdirSync(path.join(out,k),{recursive:true});const mod=make(T);
  for(const s of S){const hp=path.join(out,k,s+'.html');fs.writeFileSync(hp,mod[s]);
    const pg=await ctx.newPage();await pg.goto(pathToFileURL(hp).href,{waitUntil:'networkidle'});await pg.evaluate(()=>document.fonts.ready);await pg.waitForTimeout(250);
    const rep=await pg.evaluate(()=>{const small=[],over=[];for(const e of document.querySelectorAll('body *')){const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());const r=e.getBoundingClientRect();
      if(own&&!e.classList.contains('pc')){const fs=parseFloat(getComputedStyle(e).fontSize);const tx=e.textContent.trim().slice(0,22);if(fs<14)small.push(tx+':'+fs);
        if(r.right>390.5||r.left<-.5||r.bottom>844.5)over.push(tx);if(!e.closest('.tabs')&&r.bottom>782.5&&r.height)over.push('under tabs '+tx);}}return {small,over};});
    console.log(k,s,JSON.stringify(rep));await pg.screenshot({path:path.join(out,k,s+'.png')});await pg.close();}}
const html=`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#111;color:#eee;font:600 15px/1 -apple-system,Helvetica,sans-serif;padding:28px;width:1262px}
h1{font-size:22px;margin:0 0 22px}.g{display:grid;grid-template-columns:repeat(3,390px);gap:34px 46px}figure{margin:0}img{width:390px;height:844px;display:block;outline:1px solid #333}
figcaption{padding:0 0 10px;letter-spacing:.04em}</style><h1>Legio Chess — light modern themes (same brand constants: gold LEGIO, oxblood banner, gold keylines)</h1><div class="g">${TH.map(([k,,l])=>S.map(s=>`<figure><figcaption>${l} — ${s}</figcaption><img src="${pathToFileURL(path.join(out,k,s+'.png')).href}"></figure>`).join('')).join('')}</div>`;
const sp=path.join(dir,'.sheetnew2.html');fs.writeFileSync(sp,html);const pg=await ctx.newPage();await pg.setViewportSize({width:1318,height:900});await pg.goto(pathToFileURL(sp).href);await pg.waitForTimeout(300);
await pg.screenshot({path:path.join(dir,'new_themes2_sheet.png'),fullPage:true});fs.unlinkSync(sp);await browser.close();console.log('done');
