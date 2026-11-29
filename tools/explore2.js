// Tugmani bosib, har N soniyada kadr oladi va aylantiriladigan (scroll) elementlarni topadi.
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
(async () => {
  const [host, clickText, out, total = '16', every = '2'] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {});
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto('https://' + host + '/', { waitUntil: 'load', timeout: 45000 });
  await page.waitForTimeout(2500);
  if (clickText) await page.getByText(clickText, { exact: false }).first().click({ timeout: 5000 }).catch(e => console.log('click fail:', e.message.split('\n')[0]));
  for (let s = 0; s <= Number(total); s += Number(every)) {
    if (s) await page.waitForTimeout(Number(every) * 1000);
    await page.screenshot({ path: path.join(out, `c${String(s).padStart(2, '0')}.png`) });
  }
  const sc = await page.evaluate(() => {
    const r = [{ el: 'document', sh: document.scrollingElement.scrollHeight, ch: innerHeight }];
    document.querySelectorAll('*').forEach(e => { const cs = getComputedStyle(e); if (/(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 50) r.push({ el: e.tagName + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ').join('.') : ''), sh: e.scrollHeight, ch: e.clientHeight }); });
    return r;
  });
  console.log(JSON.stringify(sc));
  await browser.close();
})();
