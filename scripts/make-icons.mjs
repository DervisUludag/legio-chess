// Renders the PWA icons (banner logo: knight over "L", oxblood on the dark ground) with Chrome.
// Needs a running preview server (for the fonts and pieces): npm run build && npm run preview -- --port 4173
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = new URL("../public/icons/", import.meta.url).pathname;
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const page = await browser.newPage();
await page.goto(`${BASE}/`);
await page.waitForSelector(".masthead");

for (const [name, size, safe] of [["icon-192", 192, 0.86], ["icon-512", 512, 0.86], ["icon-512-maskable", 512, 0.62]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.evaluate(({ size, safe }) => {
    document.body.innerHTML = "";
    const w = size * safe * 0.62, h = size * safe;
    const el = document.createElement("div");
    el.style.cssText = `position:fixed;inset:0;display:grid;place-items:center;background:radial-gradient(120% 90% at 30% 0%,#2E0C12 0%,#120708 75%)`;
    el.innerHTML = `<div style="position:relative;width:${w}px;height:${h}px;background:#8F1C2E;clip-path:polygon(0 0,100% 0,100% 100%,50% calc(100% - ${h * 0.14}px),0 100%);display:flex;flex-direction:column;align-items:center;padding-top:${h * 0.1}px">
      <div style="position:absolute;inset:0 ${w * 0.07}px;border-left:${Math.max(1, size / 192)}px solid #E6C387;border-right:${Math.max(1, size / 192)}px solid #E6C387;opacity:.5"></div>
      <span style="display:block;width:${w * 0.66}px;height:${w * 0.66}px;background:#E6C387;-webkit-mask:url(/pieces/classic/bN.svg) center/contain no-repeat"></span>
      <b style="font-family:Cinzel;font-weight:900;font-size:${h * 0.27}px;line-height:1;color:#E6C387;margin-top:${h * 0.03}px">L</b></div>`;
    document.body.appendChild(el);
  }, { size, safe });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}${name}.png` });
}
await browser.close();
console.log("icons written");
