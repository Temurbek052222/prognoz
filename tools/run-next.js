// Navbatdagi reelni (data/queue.json) tayyorlaydi va Instagram'ga joylaydi.
//
//   node tools/run-next.js            tayyorlaydi va joylaydi
//   node tools/run-next.js --dry      faqat tayyorlaydi (joylamaydi)
//   node tools/run-next.js --force    oxirgi joylashdan beri vaqt o'tmagan bo'lsa ham joylaydi
//   node tools/run-next.js --min-gap 3.8   postlar orasidagi eng kam vaqt, soatda (standart: 2)
//   node tools/run-next.js --check    faqat tekshiradi: joylash vaqti keldimi (0 — ha, 3/4 — yo'q)
//
// Chiqish kodlari: 0 — joylandi (yoki --dry tayyor), 3 — navbat tugadi (yangi ssenariy kerak),
//                  4 — oxirgi post juda yaqinda joylangan (takror ishga tushish), 1 — xato.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const dry = process.argv.includes('--dry');
const force = process.argv.includes('--force');
const check = process.argv.includes('--check');
const gapArg = process.argv.indexOf('--min-gap');
const minGapH = gapArg === -1 ? 2 : Number(process.argv[gapArg + 1]);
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
if (!dry && !force && last && Date.now() - Date.parse(last.timestamp) < minGapH * 3600 * 1000) {
  console.log(`Oxirgi post ${last.timestamp} da joylangan (${minGapH} soatdan kam). Hali vaqti emas — to'xtadim.`);
  process.exit(4);
}
if (check) { console.log(`Joylash vaqti keldi: ${next.name}`); process.exit(0); }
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
