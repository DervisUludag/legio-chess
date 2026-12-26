// node design-lab/fable/build.mjs [C1 C2 C3]  (run from the app repo root so playwright-core resolves)
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
const dir=path.dirname(fileURLToPath(import.meta.url));
const want=process.argv.slice(2).length?process.argv.slice(2):['C1','C2','C3'];
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});
for(const c of want){
  const f=path.join(dir,c.toLowerCase()+'.mjs'); if(!fs.existsSync(f)) continue;
  const mod=(await import(pathToFileURL(f).href)).default;
  for(const s of ['home','army','result']){
    const hp=path.join(dir,c,s+'.html'); fs.writeFileSync(hp,mod[s]);
    const pg=await ctx.newPage(); await pg.goto(pathToFileURL(hp).href,{waitUntil:'networkidle'});
    await pg.evaluate(()=>document.fonts.ready); await pg.waitForTimeout(250);
    const over=await pg.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>391||r.left<-1)&&!e.closest('svg')&&!e.dataset.bleed}).map(e=>e.className+':'+Math.round(e.getBoundingClientRect().right)).slice(0,6));
    if(over.length) console.log(c,s,'overflow-x:',over.join(' | '));
    await pg.screenshot({path:path.join(dir,c,s+'.png')}); await pg.close();
  }
}
// contact sheet
const names={C1:'C1 · GRID NORTH',C2:'C2 · AQUILA',C3:'C3 · COLOURS'};
const html=`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#111;color:#eee;font:600 15px/1 -apple-system,Helvetica,sans-serif;padding:28px;width:1318px}
h1{font-size:22px;margin:0 0 22px}.g{display:grid;grid-template-columns:repeat(3,390px);gap:34px 46px}figure{margin:0}img{width:390px;height:844px;display:block;outline:1px solid #333}
figcaption{padding:0 0 10px;letter-spacing:.04em}</style><h1>Chess Legion — design lab · fable · 3 concepts × home / army builder / result</h1><div class="g">${
['C1','C2','C3'].map(c=>['home','army','result'].map(s=>`<figure><figcaption>${names[c]} — ${s}</figcaption><img src="${pathToFileURL(path.join(dir,c,s+'.png')).href}"></figure>`).join('')).join('')}</div>`;
const sp=path.join(dir,'.sheet.html'); fs.writeFileSync(sp,html);
const pg=await ctx.newPage(); await pg.setViewportSize({width:1374,height:900}); await pg.goto(pathToFileURL(sp).href); await pg.waitForTimeout(300);
await pg.screenshot({path:path.join(dir,'concepts_sheet.png'),fullPage:true}); fs.unlinkSync(sp);
await browser.close(); console.log('done');
