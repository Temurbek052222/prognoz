// Azure Speech orqali o'zbekcha ovoz (Madina). Kalitni tarmoq proksi qo'shadi, kodda kalit yo'q.
// Bir xil matn qayta so'ralmasligi uchun natijalar cache/tts/ papkasida saqlanadi.
const { execFileSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const HOST = 'https://northeurope.tts.speech.microsoft.com';
const VOICE = 'uz-UZ-MadinaNeural';
const RATE = '+8%';
const CACHE = path.join(ROOT, 'cache', 'tts');

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function duration(file) {
  return Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString());
}

// Matnni o'qitadi, { file, dur } qaytaradi.
function say(text, { voice = VOICE, rate = RATE } = {}) {
  fs.mkdirSync(CACHE, { recursive: true });
  const hash = crypto.createHash('sha1').update(`${voice}|${rate}|${text}`).digest('hex').slice(0, 16);
  const file = path.join(CACHE, `${hash}.wav`);
  if (!fs.existsSync(file)) {
    const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="uz-UZ">` +
      `<voice name="${voice}"><prosody rate="${rate}">${esc(text)}</prosody></voice></speak>`;
    const ssmlFile = file.replace(/\.wav$/, '.ssml');
    fs.writeFileSync(ssmlFile, ssml);
    const code = execFileSync('curl', ['-sS', '--max-time', '60', '-X', 'POST', `${HOST}/cognitiveservices/v1`,
      '-H', 'Content-Type: application/ssml+xml',
      '-H', 'X-Microsoft-OutputFormat: riff-48khz-16bit-mono-pcm',
      '-H', 'User-Agent: taklifim-reels',
      ...(process.env.AZURE_SPEECH_KEY ? ['-H', `Ocp-Apim-Subscription-Key: ${process.env.AZURE_SPEECH_KEY}`] : []),
      '--data-binary', '@' + ssmlFile, '-o', file, '-w', '%{http_code}']).toString();
    fs.rmSync(ssmlFile);
    if (code !== '200') { fs.rmSync(file, { force: true }); throw new Error(`TTS xatosi (HTTP ${code}): ${text}`); }
  }
  // Boshidagi va oxiridagi jimlikni hisobga olmaslik uchun haqiqiy davomiylik
  return { file, dur: duration(file) };
}

// Ovoz bo'laklarini vaqt chizig'iga joylab, bitta WAV yasaydi: items = [{ file, at }]
function track(items, total, out) {
  const inputs = items.flatMap(i => ['-i', i.file]);
  const parts = items.map((it, k) => `[${k}:a]adelay=delays=${Math.round(it.at * 1000)}:all=1[a${k}]`);
  const filter = parts.join(';') + ';' + items.map((_, k) => `[a${k}]`).join('') +
    `amix=inputs=${items.length}:normalize=0,apad,atrim=duration=${total}[v]`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', filter, '-map', '[v]', '-ar', '48000', out]);
  return out;
}

module.exports = { say, track, duration };
