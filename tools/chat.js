// Bot qo'llanma reeli: ssenariydan (specs/bot/*.json) animatsiyali suhbat videosini yig'adi.
//
//   node tools/chat.js specs/bot/01-start.json out/reels/bot-01-start.mp4
//   node tools/chat.js specs/bot/01-start.json --stills 2,6,10 <papka>     (faqat kadrlar)
//
// Ssenariy "beats" (bo'laklar)dan iborat. Har bo'lakda: "say" (Madina o'qiydi), "cap" (subtitr) va
// "actions" — bo'lak boshidan necha soniyada nima bo'lishi:
//   { "at": 1.0, "tap": "✨ Bepul yaratib ko‘rish" }   tugma bosiladi ("START", "SEND", "kb:..." ham bo'ladi)
//   { "at": 1.4, "bot": "welcome" }                    bot xabari (messages ichidan)
//   { "at": 0.5, "user": "/start" }                    foydalanuvchi xabari
//   { "at": 0.5, "type": "Jasur" }                     foydalanuvchi yozadi va yuboradi
//   { "at": 0.5, "photo": "receipt" }                  foydalanuvchi chek rasmini yuboradi
//   { "at": 0.5, "site": { "raw": "out/raw/osmon.mp4", "from": 3, "dur": 5, "domain": "…", "stamp": true } }
//   { "at": 0.5, "keyboard": true }                    pastki menyu paydo bo'ladi
//   { "at": 0.5, "loc": true }                         foydalanuvchi joylashuv (lokatsiya) yuboradi
//   { "at": 0.5, "toast": "Havola nusxalandi" }       qisqa bildirishnoma
// Har qanday harakatga "block": false qo'shilsa, bo'lak uni kutmaydi (masalan, sayt ochiq turganda ovoz davom etadi).
// Bo'lak uzunligi ovoz va harakatlarning eng uzuniga qarab avtomatik hisoblanadi.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const tts = require('./tts');

const ROOT = path.resolve(__dirname, '..');
const [specPath, ...rest] = process.argv.slice(2);
const stills = rest[0] === '--stills';
const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
// Umumiy bot xabarlari (specs/bot/_messages.json) + ssenariyning o'z xabarlari
spec.messages = { ...JSON.parse(fs.readFileSync(path.join(path.dirname(specPath), '_messages.json'), 'utf8')), ...(spec.messages || {}) };
const name = path.basename(specPath, '.json');
const dir = path.join(ROOT, 'build', 'bot-' + name);
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });

const msgs = [], taps = [], typing = [], sites = [], toasts = [], captions = [], voice = [];
let startTap = null, keyboardFrom = null;
const message = key => {
  const m = spec.messages[key];
  if (!m) throw new Error('Xabar topilmadi: ' + key);
  return m;
};

// Boshlang'ich holat: suhbatda oldindan turgan xabarlar
for (const p of spec.pre || []) {
  if (p.bot) msgs.push({ t: -10, kind: 'bot', ...message(p.bot) });
  if (p.user) msgs.push({ t: -10, kind: 'user', text: p.user });
}
if (spec.keyboardFromStart) keyboardFrom = -10;

let t = 0;
for (const b of spec.beats) {
  const v = b.say ? tts.say(b.say) : null;
  const vAt = t + (b.vdelay ?? 0.15);
  if (v) voice.push({ ...v, at: vAt, what: b.say });
  let len = v ? (b.vdelay ?? 0.15) + v.dur + 0.3 : 1.0;
  for (const a of b.actions || []) {
    const at = t + a.at;
    let tail = a.at + 0.7;
    if (a.tap) { taps.push({ t: at, target: a.tap }); if (a.tap === 'START') startTap = at; }
    if (a.bot) { msgs.push({ t: at, kind: 'bot', ...message(a.bot) }); tail = a.at + 1.0; }
    if (a.user) msgs.push({ t: at, kind: 'user', text: a.user });
    if (a.photo) msgs.push({ t: at, kind: 'photo' });
    if (a.loc) msgs.push({ t: at, kind: 'loc' });
    if (a.toast) toasts.push({ t: at, text: a.toast });
    if (a.keyboard) keyboardFrom = at;
    if (a.type) {
      const d = a.dur ?? Math.max(0.7, a.type.length * 0.075);
      typing.push({ t0: at, t1: at + d, text: a.type });
      taps.push({ t: at + d + 0.05, target: 'SEND' });
      msgs.push({ t: at + d + 0.25, kind: 'user', text: a.type });
      tail = a.at + d + 0.9;
    }
    if (a.site) {
      const s = a.site, k = sites.length;
      const fdir = path.join(dir, `site${k}`);
      fs.mkdirSync(fdir);
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(s.from), '-t', String(s.dur),
        '-i', path.resolve(ROOT, s.raw), '-vf', 'fps=30,scale=568:-1', '-q:v', '3', path.join(fdir, '%05d.jpg')]);
      const frames = fs.readdirSync(fdir).sort().map(f => `site${k}/${f}`);
      sites.push({ t0: at, t1: at + s.dur, frames, domain: s.domain || '', stamp: !!s.stamp });
      tail = a.at + s.dur + 0.5;
    }
    if (a.block !== false) len = Math.max(len, tail);
  }
  if (b.cap) captions.push({ t0: t, t1: t + len - 0.05, text: b.cap });
  t += len;
}

// Yakuniy karta
const end = { ...spec.end, t: +t.toFixed(3) };
let endDur = spec.end.dur || 4;
if (spec.end.say) {
  const v = tts.say(spec.end.say);
  voice.push({ ...v, at: t + 0.35, what: spec.end.say });
  endDur = Math.max(endDur, v.dur + 1.1);
}
const duration = +(t + endDur).toFixed(3);

voice.sort((a, b) => a.at - b.at).forEach((v, i, all) => {
  const next = all[i + 1];
  if (next && v.at + v.dur > next.at - 0.05) console.warn(`⚠ Ovoz ustma-ust: "${v.what}"`);
});

const SPEC = { duration, step: spec.step, captions, end, msgs, taps, typing, sites, toasts, startTap, keyboardFrom, keyboard: spec.keyboard || null };
const tpl = fs.readFileSync(path.join(ROOT, 'templates', 'chat.html'), 'utf8');
fs.writeFileSync(path.join(dir, 'index.html'), tpl.replace('/*SPEC*/', `window.SPEC = ${JSON.stringify(SPEC)};`));
console.log(`Bot reeli "${name}": ${duration.toFixed(1)} s, xabarlar: ${msgs.length}, bosishlar: ${taps.length}, ovoz: ${voice.length}`);

const render = (...args) => execFileSync('node', [path.join(ROOT, 'render.js'), path.join(dir, 'index.html'), ...args], { stdio: 'inherit' });
if (stills) {
  render(...rest);
} else {
  const out = path.resolve(rest[0]);
  const silent = path.join(dir, 'silent.mp4');
  render(silent);
  const mixArgs = [path.join(ROOT, 'tools', 'mix.js'), silent, out,
    '--music', path.resolve(ROOT, spec.music || 'assets/music/wedding-nasheed.mp3'), '--music-start', String(spec.musicStart || 0)];
  if (voice.length) mixArgs.push('--voice', tts.track(voice, duration, path.join(dir, 'voice.wav')));
  execFileSync('node', mixArgs, { stdio: 'inherit' });
}
