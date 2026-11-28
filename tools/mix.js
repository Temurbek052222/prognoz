// Videoga fon musiqasi va (bo'lsa) ovozli o'qishni qo'shadi.
// Ovoz eshitilganda musiqa avtomatik pasayadi (ducking). Yakuniy ovoz Instagram uchun -14 LUFS.
//
//   node tools/mix.js <video.mp4> <chiqish.mp4> --music assets/music/wedding-nasheed.mp3
//        [--music-start 0] [--voice ovoz.wav]
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const [video, out] = process.argv.slice(2);
const arg = (n, d) => { const i = process.argv.indexOf(n); return i === -1 ? d : process.argv[i + 1]; };
const music = arg('--music');
const musicStart = Number(arg('--music-start', 0));
const voice = arg('--voice');

const dur = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video]).toString());
const fadeOut = Math.max(0, dur - 1.8).toFixed(2);

const inputs = ['-i', video, '-ss', String(musicStart), '-stream_loop', '-1', '-i', music];
let filter;
if (voice) {
  inputs.push('-i', voice);
  filter =
    `[1:a]atrim=duration=${dur},asetpts=PTS-STARTPTS,aresample=48000,volume=0.55,` +
    `afade=t=in:d=0.5,afade=t=out:st=${fadeOut}:d=1.8[m];` +
    `[2:a]aresample=48000,apad,atrim=duration=${dur},asplit=2[v][sc];` +
    `[m][sc]sidechaincompress=threshold=0.03:ratio=9:attack=60:release=450[md];` +
    `[md][v]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]`;
} else {
  filter =
    `[1:a]atrim=duration=${dur},asetpts=PTS-STARTPTS,aresample=48000,` +
    `afade=t=in:d=0.5,afade=t=out:st=${fadeOut}:d=1.8,loudnorm=I=-14:TP=-1.5:LRA=11[a]`;
}

fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', filter,
  '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
  '-t', String(dur), '-movflags', '+faststart', out]);
console.log(`Tayyor: ${out} (${dur.toFixed(1)} s${voice ? ', ovoz bilan' : ''})`);
