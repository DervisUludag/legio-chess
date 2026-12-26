// node design-lab/fable/build5.mjs  (from the app repo root) — renders C5 (dark) + C5L (light), C5_sheet.png and C5_both_sheet.png
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
const dir=path.dirname(fileURLToPath(import.meta.url));
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});
const S=['home','army','result'];
for(const c of ['C5','C5L','C5S','C5_metal']){
  const mod=(await import(pathToFileURL(path.join(dir,c.toLowerCase()+'.mjs')).href)).default;
  for(const s of S){
    const hp=path.join(dir,c,s+'.html'); fs.writeFileSync(hp,mod[s]);
    const pg=await ctx.newPage(); await pg.goto(pathToFileURL(hp).href,{waitUntil:'networkidle'});
    await pg.evaluate(()=>document.fonts.ready); await pg.waitForTimeout(250);
    const rep=await pg.evaluate(()=>{const small=[],over=[],low=[];
      const lum=c=>{const [r,g,b]=c.match(/[\d.]+/g).slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b};
      const solidBg=e=>{for(;e;e=e.parentElement){const b=getComputedStyle(e).backgroundColor;const m=b.match(/[\d.]+/g);if(m&&(m.length<4||+m[3]===1))return b;if(getComputedStyle(e).backgroundImage!=='none'&&e!==document.body)return null;}return null};
      for(const e of document.querySelectorAll('body *')){const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());const r=e.getBoundingClientRect();
        if(own&&!e.classList.contains('pc')){const cs=getComputedStyle(e);const fs=parseFloat(cs.fontSize);const tx=e.textContent.trim().slice(0,22);if(fs<14)small.push(tx+':'+fs);if(!e.closest('.tabs')&&r.bottom>782.5&&r.height)over.push('under tabs '+tx+':'+Math.round(r.bottom));
          if(r.right>390.5||r.left<-.5||r.bottom>844.5)over.push(tx+':'+Math.round(r.right)+','+Math.round(r.bottom));
          if(e.scrollWidth>e.clientWidth+1&&cs.display!=='inline'&&!e.closest('svg'))over.push('clip '+tx);
          const bg=e.closest('svg')?null:solidBg(e);const fg=e.closest('svg')?null:cs.color;
          if(bg&&fg&&!/transparent|, 0\)/.test(fg)){const a=lum(fg),b=lum(bg);const k=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(k<4.5)low.push(tx+':'+k.toFixed(2));}}}
      return {small,over,low};});
    console.log(c,s,JSON.stringify(rep));
    await pg.screenshot({path:path.join(dir,c,s+'.png')}); await pg.close();
  }
}
const sheet=async(file,title,rows)=>{const html=`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#111;color:#eee;font:600 15px/1 -apple-system,Helvetica,sans-serif;padding:28px;width:1262px}
h1{font-size:22px;margin:0 0 22px}.g{display:grid;grid-template-columns:repeat(3,390px);gap:34px 46px}figure{margin:0}img{width:390px;height:844px;display:block;outline:1px solid #333}
figcaption{padding:0 0 10px;letter-spacing:.04em}</style><h1>${title}</h1><div class="g">${rows.map(([c,l])=>S.map(s=>`<figure><figcaption>${l} — ${s}</figcaption><img src="${pathToFileURL(path.join(dir,c,s+'.png')).href}"></figure>`).join('')).join('')}</div>`;
  const sp=path.join(dir,'.sheet5.html'); fs.writeFileSync(sp,html);
  const pg=await ctx.newPage(); await pg.setViewportSize({width:1318,height:900}); await pg.goto(pathToFileURL(sp).href); await pg.waitForTimeout(300);
  await pg.screenshot({path:path.join(dir,file),fullPage:true}); await pg.close(); fs.unlinkSync(sp);};
await sheet('C5_sheet.png','Legio Chess — C5 · AQUILA COLOURS (dark)',[['C5','C5 dark']]);
await sheet('C5_both_sheet.png','Legio Chess — C5 · AQUILA COLOURS — dark (C5) and light (C5L)',[['C5','C5 dark'],['C5L','C5L light']]);
await sheet('C5_themes_sheet.png','Legio Chess — C5 themes: Dark · Light · Steel',[['C5','Dark'],['C5L','Light'],['C5S','Steel']]);
await sheet('metal_sheet.png','Legio Chess — metal pass: Steel v1 (flat) · Steel v2 (metallic) · Dark with metallic bronze',[['C5S_v1','Steel v1'],['C5S','Steel v2'],['C5_metal','Dark-metal']]);
await browser.close(); console.log('done');
