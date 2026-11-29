// Har bir demo saytning ochilish sahifasini suratga oladi va bosiladigan tugmalar matnini chiqaradi.
//   node tools/landing.js <papka> host1 host2 ...
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs');
(async () => {
  const [out, ...hosts] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {});
  for (const host of hosts) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    try {
      await page.goto('https://' + host + '/', { waitUntil: 'load', timeout: 45000 });
      await page.waitForTimeout(3500);
      await page.screenshot({ path: path.join(out, host.split('.')[0] + '.png') });
      const btns = await page.evaluate(() => [...document.querySelectorAll('button, a, [role=button]')]
        .filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top < innerHeight && r.bottom > 0; })
        .map(e => (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40)).filter(Boolean));
      const h = await page.evaluate(() => document.scrollingElement.scrollHeight);
      console.log(host, '| h=' + h, '| visible:', JSON.stringify(btns));
    } catch (e) { console.log(host, 'ERR', e.message.split('\n')[0]); }
    await ctx.close();
  }
  await browser.close();
})();
