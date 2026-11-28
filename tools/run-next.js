// Navbatdagi reelni (data/queue.json) tayyorlaydi va Instagram'ga joylaydi.
//
//   node tools/run-next.js            tayyorlaydi va joylaydi
//   node tools/run-next.js --dry      faqat tayyorlaydi (joylamaydi)
//   node tools/run-next.js --force    oxirgi joylashdan 2 soat o'tmagan bo'lsa ham joylaydi
//
// Chiqish kodlari: 0 — joylandi (yoki --dry tayyor), 3 — navbat tugadi (yangi ssenariy kerak),
//                  4 — oxirgi post juda yaqinda joylangan (takror ishga tushish), 1 — xato.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const dry = process.argv.includes('--dry');
const force = process.argv.includes('--force');
const run = (...args) => execFileSync('node', args, { cwd: ROOT, stdio: 'inherit' });

const queue = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'queue.json'), 'utf8'));
const postedFile = path.join(ROOT, 'data', 'posted.jsonl');
const posted = fs.existsSync(postedFile)
  ? fs.readFileSync(postedFile, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
const done = new Set(posted.map(p => p.name));

const next = queue.find(q => !done.has(q.name));
if (!next) {
  console.log('NAVBAT TUGADI: data/queue.json dagi hamma reel joylangan. CLAUDE.md bo\'yicha yangi ssenariy yozing.');
  process.exit(3);
}

const last = posted[posted.length - 1];
if (!dry && !force && last && Date.now() - Date.parse(last.timestamp) < 2 * 3600 * 1000) {
  console.log(`Oxirgi post ${last.timestamp} da joylangan (2 soatdan kam). Takror ishga tushish bo'lishi mumkin — to'xtadim.`);
  process.exit(4);
}
console.log(`Navbatdagi reel: ${next.name} (${next.kind})`);

// Kerakli sayt yozuvlari bo'lmasa, yozib olinadi (out/ papkasi repozitoriyda saqlanmaydi)
const spec = JSON.parse(fs.readFileSync(path.join(ROOT, next.spec), 'utf8'));
const raws = new Set();
if (spec.raw) raws.add(spec.raw);
for (const b of spec.beats || []) for (const a of b.actions || []) if (a.site) raws.add(a.site.raw);
for (const raw of raws) {
  if (fs.existsSync(path.join(ROOT, raw))) continue;
  const rec = path.join('specs', path.basename(raw, '.mp4') + '.rec.json');
  console.log(`Sayt yozuvi yo'q, yozib olinmoqda: ${raw} (${rec})`);
  run('tools/record.js', rec, raw);
}

const video = path.join('out', 'reels', next.name + '.mp4');
if (next.kind === 'bot') run('tools/chat.js', next.spec, video);
else run('tools/compose.js', next.spec, video);

if (dry) { console.log(`--dry: tayyor, joylanmadi: ${video}`); process.exit(0); }
run('tools/publish.js', video, next.caption, '--name', next.name);
