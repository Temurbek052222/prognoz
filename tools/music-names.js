// Sayt yuklagan fayllar ichidan musiqa ro'yxatini (fayl -> nom) topadi.
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {});
  const page = await browser.newPage();
  const pending = [];
  page.on('response', r => pending.push(r.text().then(t => ({ url: r.url(), t })).catch(() => ({ url: r.url(), t: '' }))));
  await page.goto('https://' + process.argv[2] + '/', { waitUntil: 'networkidle', timeout: 60000 });
  for (const { url, t } of await Promise.all(pending)) {
    const i = t.indexOf('Wedding Nasheed');
    if (i >= 0) console.log(url, '\n', t.slice(Math.max(0, i - 1500), i + 300).replace(/\s+/g, ' '));
  }
  await browser.close();
})();
