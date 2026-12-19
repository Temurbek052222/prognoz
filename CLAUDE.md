# Taklifim Reels — Claude uchun ish tartibi

Bu repozitoriy @taklifim.uz Instagram sahifasi uchun reels tayyorlaydi va joylaydi.
Barcha matn, narx va qoidalar uchun manba: **YORIQNOMA.md**. Undagi «Qoidalar — buni qilma» bo'limi majburiy.

## ⚠️ 2026-12-19: ish serverdagi Claude Code'ga topshirildi

Egasi qarori: reels tayyorlash va joylash endi **serverdagi Claude Code** zimmasida. Eski videolar
«taxtaga o'xshash, animatsiya kam» deb topildi — yangi uslub (Remotion / Three.js + GSAP) quriladi.
Bulutdagi eski Claude sessiyasining 4 soatlik joylash va kunlik kontent vazifalari **to'xtatilgan**.
Quyidagi bo'limlar tarix va qoidalar manbai sifatida qoladi; yangi tartibni server Claude shu faylga yozadi.

## Hozirgi yo'nalish (sahifa egasining ko'rsatmasi)

- Reellar **shablonlar haqida emas**, **Telegram botdan foydalanishni o'rgatadi**: odamni Start'dan **to'lovgacha** olib boradi.
- Til **jaydari, oddiy**, lekin hurmatli («siz»). Ovoz: Azure **Madina** (`uz-UZ-MadinaNeural`). Musiqa: faqat `assets/music/wedding-nasheed.mp3`.
- Bot suhbati **animatsiya** qilinadi (`templates/chat.html`), haqiqiy Telegram yozuvi emas.
- Har **4 soatda** bitta yangi reel. **2026-12-19 dan joylashni Claude bajaradi** (egasining ko'rsatmasi): rejalashtirilgan vazifa har 4 soatda «Avtomatik joylash» bo'limi bo'yicha `run-next.js` ni ishga tushiradi. Kalitlar sessiya proksisida. GitHub Actions (`post.yml`) repo Secrets'da kalit bo'lmagani uchun hozir joylay olmaydi; egasi `META_TOKEN`, `AZURE_SPEECH_KEY` ni qo'shsa, Actions ham ishlaydi (`min-gap` ikki marta joylashga yo'l qo'ymaydi).
- **Claude'ning kunlik vazifasi — kontent yozish:** `data/queue.json` da joylanmagan reellar 8 tadan kam qolsa, «Yangi reel qo'shish» bo'yicha yangilarini yozing (kadrlarni tekshirib), tartib raqami bilan navbat oxiriga qo'shing va push qiling.
- **Joylash nazorati (egasi ruxsat bergan, 2026-11-30):** har uyg'onishda `data/posted.jsonl` dagi oxirgi postga qarang. U **6 soatdan** eski bo'lsa va navbatda reel bo'lsa, GitHub jadvali o'tkazib yuborgan bo'ladi: workflow'ni ishga tushiring — `gh api -X POST repos/Temurbek052222/prognoz/actions/workflows/post.yml/dispatches -f ref=main` — va hisobotda qisqa ayting. Bir uyg'onishda bir martadan ortiq ishga tushirmang. Joylashni baribir Actions bajaradi.
- Reellar navbatda **raqam tartibida** turishi kerak (4-qadamdan oldin 5-qadam chiqmasin).

## Avtomatik joylash (rejalashtirilgan ishga tushirishda)

1. `node tools/run-next.js`. U navbatdagi reelni tayyorlaydi va joylaydi.
   - **0**: joylandi. 2-qadamga o'ting.
   - **3** (navbat tugadi): «Yangi reel qo'shish» bo'yicha 1–3 ta yangi reel yozing, `data/queue.json` ga qo'shing va `run-next.js` ni qayta ishga tushiring.
   - **4** (oxirgi post 2 soatdan kam vaqt oldin joylangan): hech narsa qilmang. Bu takroriy ishga tushish.
   - **1** (xato): **joylamang**. Xatoni aniqlang. Tuzatib bo'lmasa, nima bo'lganini qisqa yozib, to'xtang.
2. `data/posted.jsonl` va yangi fayllarni commit qilib, `main` ga push qiling.
3. Qisqa hisobot bering: qaysi reel, havola (permalink), muammo bo'lgan bo'lsa nima.

Hech qachon bir ishga tushishda bittadan ortiq reel joylamang. Joylangan postni o'chirmang yoki tahrirlamang.

## Yangi reel qo'shish (bot qo'llanmasi)

- Ssenariy: `specs/bot/NN-nom.json`. Format va harakatlar ro'yxati `tools/chat.js` boshida yozilgan. Bot xabarlari `specs/bot/_messages.json` da.
- Bot xabarlari YORIQNOMA.md 3-bo'limidagi matnlarga mos bo'lsin. Yangi bot xabarini o'ylab topmang. Kerak bo'lsa, yo'riqnomadagi matndan oling.
- Har reel: 0–2 s ilmoq (savol), o'rtada bitta aniq qadam, oxirida CTA (`@taklifimuz_bot`, «avval bepul ko'rasiz, yoqsa to'laysiz»). 25–40 s.
- Caption: `captions/<name>.txt`, mavjudlari uslubida (qadamlar, CTA, xeshteglar).
- Joylashdan oldin kadrlarni tekshiring: `node tools/chat.js specs/bot/NN.json --stills 3,10,20 <papka>`. Matn sig'masa yoki ustma-ust tushsa, tuzating.
- Mavzu g'oyalari (hali qilinmaganlari):
  - savol-javob reellari: «Qancha turadi?», «To'lovdan keyin o'zgartirsa bo'ladimi?», «Mehmon qanday javob beradi?», «Xarita bo'ladimi?», «Telegram bo'lmasa-chi?»;
  - tug'ilgan kun uchun yaratish (Klassik bazm, Sehrli tort, suratli tabrik);
  - «👀 Namunalar» tugmasi, «💬 Yordam» (savolga admin javob beradi);
  - «🎬 Instagram uchun video» (15 000 so'm);
  - musiqa tanlash (17 ta, botda eshitib ko'riladi);
  - «Kimning nomidan», to'y dasturi;
  - qiz uzatish, nahorgi osh, fotiha, kelin salom uchun;
  - mavjud qadamlarning yangi ilmoq bilan qisqa variantlari.

## Texnik ma'lumot

- Ish jarayoni va buyruqlar: README.md.
- Kalitlar muhitning tarmoq sirlarida saqlanadi, proksi ularni o'zi qo'shadi. Kodga, repozitoriyga yoki chatga kalit yozmang:
  - `graph.facebook.com`, `rupload.facebook.com`: Meta tokeni;
  - `northeurope.tts.speech.microsoft.com`: Azure Speech kaliti.
- Instagram akkaunt ID: `17841454099561319` (@taklifim.uz).
- `out/`, `build/`, `cache/` papkalari repozitoriyda saqlanmaydi. Sayt yozuvlari (`out/raw/*.mp4`) kerak bo'lganda `run-next.js` o'zi yozib oladi.
- Tarmoqda faqat `demo-*.documen.uz` saytlari ochiq. Haqiqiy mijoz saytlarini ochmang.

## Eslatma

- Azure sinov davri **2026-12-27** da tugaydi. 2026-12-20 dan keyin hisobotda egasiga eslating: Azure portalida **Upgrade** (Pay-as-you-go) qilish kerak, Free F0 tarifi bepul qoladi.
  TTS 401/403 xatosi bersa, sababi shu bo'lishi mumkin.
