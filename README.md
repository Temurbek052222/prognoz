# Taklifim Reels

@taklifim.uz Instagram sahifasi uchun reels tayyorlash va joylash vositalari.
Barcha matnlar va qoidalar: [YORIQNOMA.md](YORIQNOMA.md).

## Jarayon

1. **Yozib olish:** namunaviy saytni telefon ko'rinishida (1080×1920, 30 fps) haqiqiy vaqtda yozadi.
   ```bash
   node tools/record.js specs/osmon.rec.json out/raw/osmon.mp4
   ```
2. **Montaj:** bo'laklarni kesadi, subtitr, bosish belgisi va CTA kartasini qo'shadi, subtitrlarni
   Madina ovozida (Azure, `uz-UZ-MadinaNeural`) o'qitadi va Wedding Nasheed bilan aralashtiradi (-14 LUFS).
   ```bash
   node tools/compose.js specs/osmon.reel.json out/reels/osmon.mp4
   ```
3. **Joylash:** @taklifim.uz sahifasiga reel sifatida e'lon qiladi va `data/posted.jsonl` ga yozadi.
   ```bash
   node tools/publish.js out/reels/osmon.mp4 out/reels/osmon.caption.txt --name osmon
   ```

## Tuzilma

| Papka | Nima |
|---|---|
| `specs/` | Har bir reel ssenariysi: `*.rec.json` (yozib olish), `*.reel.json` (montaj) |
| `templates/compose.html` | Montaj shabloni (subtitr, CTA kartasi) |
| `tools/` | Yozib olish, montaj, ovoz (TTS), aralashtirish, joylash va tekshirish skriptlari |
| `data/posted.jsonl` | E'lon qilingan reellar jurnali (takrorlanmasligi uchun) |
| `assets/music/` | Fon musiqasi |
| `fonts/` | Shriftlar (Google Fonts, OFL) |

## Talablar

Node.js, Playwright (Chromium), ffmpeg. Tarmoqda `demo-*.documen.uz` ochiq bo'lishi kerak.
Kalitlar muhitning tarmoq sirlarida saqlanadi (kodda yoki repozitoriyda emas) va proksi ularni o'zi qo'shadi:
`graph.facebook.com` va `rupload.facebook.com` (Meta tokeni), `northeurope.tts.speech.microsoft.com` (Azure Speech kaliti).
