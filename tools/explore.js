// Namunaviy saytni telefon ko'rinishida ochib, bir necha kadr va tarmoq xatolarini yozadi.
// node tools/explore.js <host> <outdir>
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
(async () => {
  const [host, out] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {});
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'uz-UZ' });
  const page = await ctx.newPage();
  const hosts = {}; const failed = [];
  page.on('request', r => { const h = new URL(r.url()).host; hosts[h] = (hosts[h] || 0) + 1; });
  page.on('requestfailed', r => failed.push(new URL(r.url()).host + ' ' + (r.failure() || {}).errorText));
  const t0 = Date.now();
  await page.goto('https://' + host + '/', { waitUntil: 'domcontentloaded', timeout: 45000 });
  for (const s of [1, 3, 6]) {
    await page.waitForTimeout(Math.max(0, s * 1000 - (Date.now() - t0)));
    await page.screenshot({ path: path.join(out, `a${s}.png`) });
  }
  const info = await page.evaluate(() => ({
    title: document.title, h: document.documentElement.scrollHeight,
    buttons: [...document.querySelectorAll('button, a, [role=button], [onclick]')].slice(0, 15).map(e => (e.innerText || e.getAttribute('aria-label') || e.className || '').trim().slice(0, 40)),
    videos: document.querySelectorAll('video').length, audios: document.querySelectorAll('audio').length,
  }));
  console.log(JSON.stringify({ info, hosts, failed: [...new Set(failed)] }, null, 1));
  await browser.close();
})().catch(e => { console.error(e.message); process.exit(1); });
