// Xom yozuvdan tayyor reel yig'adi: bo'laklarni kesadi, subtitr, bosish belgisi va CTA kartasini qo'shadi,
// subtitrlarni Madina ovozida o'qitadi va nashida bilan aralashtiradi.
//
//   node tools/compose.js specs/osmon.reel.json out/reels/osmon.mp4
//   node tools/compose.js specs/osmon.reel.json --stills 1,5,12,20 <papka>   (faqat kadrlar, ovozsiz)
//
// Subtitrda "say" bo'lsa, o'sha matn o'qiladi va subtitr ovoz tugaguncha ekranda turadi.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const tts = require('./tts');

const ROOT = path.resolve(__dirname, '..');
const FPS = 30;

const [specPath, ...rest] = process.argv.slice(2);
const stills = rest[0] === '--stills';
const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const raw = path.resolve(ROOT, spec.raw);
const events = JSON.parse(fs.readFileSync(raw.replace(/\.mp4$/, '.json'), 'utf8')).events;
const name = path.basename(specPath).split('.')[0];
const dir = path.join(ROOT, 'build', name);
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(path.join(dir, 'frames'), { recursive: true });

// 1. Sayt yozuvidan bo'laklarni kesish
const frames = [], cuts = [];
let t = 0, tap = null;
spec.segments.forEach(([a, b], i) => {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(a), '-to', String(b), '-i', raw,
    '-vf', `fps=${FPS}`, '-q:v', '2', path.join(dir, 'frames', `s${i}_%05d.jpg`)]);
  const files = fs.readdirSync(path.join(dir, 'frames')).filter(f => f.startsWith(`s${i}_`)).sort();
  if (i > 0) cuts.push(+t.toFixed(3));
  for (const e of events) {
    if (e.type === 'tap' && e.t >= a && e.t < b) tap = { t: +(t + e.t - a).toFixed(3), x: e.x, y: e.y };
  }
  frames.push(...files.map(f => 'frames/' + f));
  t += files.length / FPS;
});
const duration = frames.length / FPS;
const end = { ...spec.end, t: +(duration - spec.end.dur).toFixed(3) };

// 2. Ovoz: har bir "say" o'qitiladi, subtitr vaqti ovozga moslanadi
const voice = [];
const captions = spec.captions.map(c => {
  const cap = { ...c };
  if (c.say) {
    const v = tts.say(c.say);
    const at = c.t0 + 0.1;
    voice.push({ ...v, at, what: c.say });
    if (cap.t1 == null) cap.t1 = +(at + v.dur + 0.25).toFixed(2);
  }
  return cap;
});
if (end.say) {
  const v = tts.say(end.say);
  voice.push({ ...v, at: end.t + 0.35, what: end.say });
}
voice.sort((a, b) => a.at - b.at);
voice.forEach((v, i) => {
  const next = voice[i + 1];
  const stop = v.at + v.dur;
  if (next && stop > next.at - 0.1) console.warn(`⚠ Ovoz ustma-ust tushadi (${stop.toFixed(2)} > ${next.at.toFixed(2)}): "${v.what}"`);
  if (stop > duration - 0.2) console.warn(`⚠ Ovoz video tugaganidan keyin ham davom etadi (${stop.toFixed(2)} > ${duration.toFixed(2)}): "${v.what}"`);
});

// 3. Montaj sahifasi
const SPEC = { duration, frames, cuts, tap, captions, theme: spec.theme, end };
const tpl = fs.readFileSync(path.join(ROOT, 'templates', 'compose.html'), 'utf8');
fs.writeFileSync(path.join(dir, 'index.html'), tpl.replace('/*SPEC*/', `window.SPEC = ${JSON.stringify(SPEC)};`));
console.log(`Montaj: ${frames.length} kadr (${duration.toFixed(1)} s), kesimlar: ${cuts.join(', ')}, ` +
  `bosish: ${tap ? tap.t + ' s' : 'yo\'q'}, ovoz bo'laklari: ${voice.length}`);

const render = (...args) => execFileSync('node', [path.join(ROOT, 'render.js'), path.join(dir, 'index.html'), ...args], { stdio: 'inherit' });
if (stills) {
  render(...rest);
} else {
  // 4. Video (ovozsiz) -> ovoz yo'lagi -> musiqa bilan aralashtirish
  const out = path.resolve(rest[0]);
  const silent = path.join(dir, 'silent.mp4');
  render(silent);
  const mixArgs = [path.join(ROOT, 'tools', 'mix.js'), silent, out,
    '--music', path.resolve(ROOT, spec.music || 'assets/music/wedding-nasheed.mp3'),
    '--music-start', String(spec.musicStart || 0)];
  if (voice.length) mixArgs.push('--voice', tts.track(voice, duration, path.join(dir, 'voice.wav')));
  execFileSync('node', mixArgs, { stdio: 'inherit' });
}
