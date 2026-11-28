// HTML shablonni Instagram Reels uchun MP4 videoga aylantiradi (1080x1920, 30fps).
//
// Video:     node render.js templates/reel1.html out/reel1.mp4 [--music fayl.mp3]
// Kadrlar:   node render.js templates/reel1.html --stills 1,4.5,9.6 out/stills
//
// Shablon sahifasi quyidagilarni e'lon qilishi kerak:
//   window.REEL_DURATION  - davomiylik (ms)
//   window.REEL_READY     - true bo'lganda render boshlanadi
//   window.seek(ms)       - sahifani shu vaqt holatiga keltiradi
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const FPS = 30;

function arg(name) {
  const i = process.argv.indexOf(name);
  return i === -1 ? null : process.argv[i + 1];
}

(async () => {
  const tpl = process.argv[2];
  const stills = arg('--stills');
  const music = arg('--music');

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await page.goto('file://' + path.resolve(tpl));
  await page.waitForFunction(() => window.REEL_READY === true);
  const durationMs = await page.evaluate(() => window.REEL_DURATION);

  if (stills) {
    const dir = process.argv[process.argv.indexOf('--stills') + 2];
    fs.mkdirSync(dir, { recursive: true });
    for (const s of stills.split(',').map(Number)) {
      await page.evaluate(ms => window.seek(ms), s * 1000);
      await page.screenshot({ path: path.join(dir, `t${s.toFixed(1)}.png`) });
    }
    await browser.close();
    console.log('Kadrlar saqlandi:', dir);
    return;
  }

  const out = process.argv[3];
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const audioIn = music
    ? ['-i', music]
    : ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo'];
  const audioFilter = music
    ? ['-af', `afade=t=out:st=${durationMs / 1000 - 1.5}:d=1.5`]
    : [];
  const ff = spawn('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    ...audioIn,
    '-map', '0:v', '-map', '1:a', '-shortest',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
    '-profile:v', 'high', '-r', String(FPS),
    ...audioFilter,
    '-c:a', 'aac', '-b:a', '128k', '-ar', '48000',
    '-movflags', '+faststart', out,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });

  const frames = Math.round((durationMs / 1000) * FPS);
  for (let i = 0; i < frames; i++) {
    await page.evaluate(ms => window.seek(ms), (i * 1000) / FPS);
    const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 90 === 0) process.stdout.write(`kadr ${i}/${frames}\r`);
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg xatosi: ' + c)))));
  await browser.close();
  console.log(`\nTayyor: ${out}`);
})().catch(e => { console.error(e); process.exit(1); });
