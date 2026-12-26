// node design-lab/fable/build4.mjs  (from the app repo root) — renders C4 + C4_sheet.png and runs size/overflow checks
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
const dir=path.dirname(fileURLToPath(import.meta.url));
const mod=(await import(pathToFileURL(path.join(dir,'c4.mjs')).href)).default;
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});
for(const s of ['home','army','result']){
  const hp=path.join(dir,'C4',s+'.html'); fs.writeFileSync(hp,mod[s]);
  const pg=await ctx.newPage(); await pg.goto(pathToFileURL(hp).href,{waitUntil:'networkidle'});
  await pg.evaluate(()=>document.fonts.ready); await pg.waitForTimeout(250);
  const rep=await pg.evaluate(()=>{const small=[],over=[];
    for(const e of document.querySelectorAll('body *')){const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());const r=e.getBoundingClientRect();
      if(own&&!e.classList.contains('pc')){const fs=parseFloat(getComputedStyle(e).fontSize);if(fs<12)small.push(e.textContent.trim().slice(0,20)+':'+fs);
        if(r.right>390.5||r.left<-.5||r.bottom>844.5)over.push(e.textContent.trim().slice(0,20)+':'+Math.round(r.right)+','+Math.round(r.bottom));
        if(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline'&&!e.closest('svg'))over.push('clip '+e.textContent.trim().slice(0,20));}}
    return {small,over};});
  console.log(s,JSON.stringify(rep));
  await pg.screenshot({path:path.join(dir,'C4',s+'.png')}); await pg.close();
}
const html=`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#111;color:#eee;font:600 15px/1 -apple-system,Helvetica,sans-serif;padding:28px;width:1262px}
h1{font-size:22px;margin:0 0 22px}.g{display:grid;grid-template-columns:repeat(3,390px);gap:46px}figure{margin:0}img{width:390px;height:844px;display:block;outline:1px solid #333}
figcaption{padding:0 0 10px;letter-spacing:.04em}</style><h1>Chess Legion — C4 · COLOURS + LEGION (C3 base, Aquila elements, Codex fixes)</h1><div class="g">${
['home','army','result'].map(s=>`<figure><figcaption>C4 — ${s}</figcaption><img src="${pathToFileURL(path.join(dir,'C4',s+'.png')).href}"></figure>`).join('')}</div>`;
const sp=path.join(dir,'.sheet4.html'); fs.writeFileSync(sp,html);
const pg=await ctx.newPage(); await pg.setViewportSize({width:1318,height:900}); await pg.goto(pathToFileURL(sp).href); await pg.waitForTimeout(300);
await pg.screenshot({path:path.join(dir,'C4_sheet.png'),fullPage:true}); fs.unlinkSync(sp);
await browser.close(); console.log('done');
