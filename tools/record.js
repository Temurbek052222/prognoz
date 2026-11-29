// Namunaviy saytni telefon ko'rinishida (360x640 @3x = 1080x1920) haqiqiy vaqtda yozib oladi.
//
//   node tools/record.js <spec.json> <chiqish.mp4>
//
// spec.json:
//   { "host": "demo-osmon.documen.uz",
//     "actions": [ {"wait": 2500}, {"click": "OSMONNI OCHISH"}, {"wait": 75000},
//                  {"scrollBy": 600, "ms": 1500} ] }
//
// Yonida <chiqish>.json ham yoziladi: bosishlar vaqti va joyi (montajda bosish belgisi uchun).
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const W = 360, H = 640, DPR = 3, FPS = 30;

(async () => {
  const [specPath, out] = process.argv.slice(2);
  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rec-'));

  const browser = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {});
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto('https://' + spec.host + '/', { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(1500);

  const cdp = await ctx.newCDPSession(page);
  const frames = [];
  cdp.on('Page.screencastFrame', f => {
    const file = path.join(tmp, `f${String(frames.length).padStart(6, '0')}.jpg`);
    fs.writeFileSync(file, Buffer.from(f.data, 'base64'));
    frames.push({ file, ts: f.metadata.timestamp });
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W * DPR, maxHeight: H * DPR, everyNthFrame: 1 });

  const start = Date.now() / 1000;
  const events = [];
  for (const a of spec.actions) {
    if (a.wait) await page.waitForTimeout(a.wait);
    if (a.click) {
      const el = page.getByText(a.click, { exact: false }).first();
      const box = await el.boundingBox();
      events.push({ type: 'tap', t: Date.now() / 1000 - start, x: (box.x + box.width / 2) * DPR, y: (box.y + box.height / 2) * DPR });
      await el.click({ timeout: 5000 });
    }
    if (a.scrollBy) {
      await page.evaluate(({ by, ms }) => new Promise(res => {
        const y0 = scrollY, t0 = performance.now();
        const step = t => {
          const p = Math.min(1, (t - t0) / ms);
          const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          scrollTo(0, y0 + by * e);
          p < 1 ? requestAnimationFrame(step) : res();
        };
        requestAnimationFrame(step);
      }), { by: a.scrollBy, ms: a.ms || 1200 });
    }
  }
  await cdp.send('Page.stopScreencast');
  await browser.close();

  // Kadrlar vaqt belgilari bo'yicha doimiy 30 fps videoga aylantiriladi.
  const t0 = frames[0].ts;
  const list = frames.map((f, i) => {
    const d = i < frames.length - 1 ? frames[i + 1].ts - f.ts : 1 / FPS;
    return `file '${f.file}'\nduration ${d.toFixed(4)}`;
  }).join('\n') + `\nfile '${frames[frames.length - 1].file}'\n`;
  fs.writeFileSync(path.join(tmp, 'list.txt'), list);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'),
    '-vf', `fps=${FPS},scale=${W * DPR}:${H * DPR}`, '-c:v', 'libx264', '-crf', '14', '-preset', 'fast', '-pix_fmt', 'yuv420p', out]);

  // Hodisa vaqtlari videoning birinchi kadriga nisbatan.
  const shift = t0 - start;
  for (const e of events) e.t = +(e.t - shift).toFixed(3);
  fs.writeFileSync(out.replace(/\.mp4$/, '.json'), JSON.stringify({ host: spec.host, events }, null, 1));
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`Yozildi: ${out} (${frames.length} kadr), hodisalar: ${JSON.stringify(events)}`);
})().catch(e => { console.error(e); process.exit(1); });
