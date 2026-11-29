// Tayyor reelni @taklifim.uz Instagram sahifasiga joylaydi va data/posted.jsonl ga yozib qo'yadi.
// Tokenni tarmoq proksi qo'shadi (graph.facebook.com va rupload.facebook.com uchun), kodda token yo'q.
//
//   node tools/publish.js <video.mp4> <caption.txt> --name osmon
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const IG_USER_ID = '17841454099561319'; // @taklifim.uz
const GRAPH = 'https://graph.facebook.com';

const [video, captionFile] = process.argv.slice(2);
const arg = (n, d) => { const i = process.argv.indexOf(n); return i === -1 ? d : process.argv[i + 1]; };
const name = arg('--name', path.basename(video, '.mp4'));

function curl(args) {
  const auth = process.env.META_TOKEN ? ['-H', `Authorization: Bearer ${process.env.META_TOKEN}`] : [];
  const out = execFileSync('curl', ['-sS', '--max-time', '300', ...auth, ...args]).toString();
  const json = JSON.parse(out);
  if (json.error) throw new Error(`Meta API xatosi: ${JSON.stringify(json.error)}`);
  return json;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const caption = fs.readFileSync(captionFile, 'utf8').trim();
  const size = fs.statSync(video).size;

  // 1–2. Konteyner (hali e'lon qilinmaydi) va videoni yuklash.
  // Meta yuklash serveri ba'zan vaqtincha "ProcessingFailedError" qaytaradi: yangi konteyner bilan 3 martagacha qayta urinamiz.
  let c;
  for (let attempt = 1; ; attempt++) {
    c = curl(['-X', 'POST', `${GRAPH}/${IG_USER_ID}/media`,
      '--data-urlencode', 'media_type=REELS', '--data-urlencode', 'upload_type=resumable',
      '--data-urlencode', 'share_to_feed=true', '--data-urlencode', `caption=${caption}`]);
    console.log(`Konteyner (${attempt}-urinish):`, c.id);
    const up = curl(['-X', 'POST', c.uri, '-H', 'offset: 0', '-H', `file_size: ${size}`,
      '-H', 'Content-Type: application/octet-stream', '--data-binary', '@' + video]);
    if (up.success) break;
    console.log('Yuklash rad etildi:', JSON.stringify(up));
    const auth = up.debug_info && up.debug_info.type === 'NotAuthorizedError';
    if (auth || attempt >= 3) throw new Error('Yuklash muvaffaqiyatsiz: ' + JSON.stringify(up));
    await sleep(30000);
  }
  console.log('Yuklandi:', (size / 1e6).toFixed(1), 'MB');

  // 3. Instagram qayta ishlashini kutish (10 daqiqagacha)
  for (let i = 0; ; i++) {
    const s = curl([`${GRAPH}/${c.id}?fields=status_code,status`]);
    if (s.status_code === 'FINISHED') break;
    if (s.status_code === 'ERROR' || s.status_code === 'EXPIRED') throw new Error('Qayta ishlash xatosi: ' + s.status);
    if (i >= 60) throw new Error('Qayta ishlash juda uzoq davom etdi: ' + s.status);
    await sleep(10000);
  }

  // 4. E'lon qilish
  const p = curl(['-X', 'POST', `${GRAPH}/${IG_USER_ID}/media_publish`, '--data-urlencode', `creation_id=${c.id}`]);
  const m = curl([`${GRAPH}/${p.id}?fields=id,permalink,timestamp`]);
  const rec = { name, media_id: m.id, permalink: m.permalink, timestamp: m.timestamp };
  fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
  fs.appendFileSync(path.join(ROOT, 'data', 'posted.jsonl'), JSON.stringify(rec) + '\n');
  console.log('E\'lon qilindi:', m.permalink);
})().catch(e => { console.error(e.message); process.exit(1); });
