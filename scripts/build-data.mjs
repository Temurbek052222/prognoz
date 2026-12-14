// APK yig'ilishida ishlaydi: jamoalar bazasi (teams.js) va oflayn shriftlarni tayyorlaydi.
// Natija: build-assets/data/teams.js, build-assets/fonts/*
import fs from "node:fs";
const OUT="build-assets";fs.mkdirSync(OUT+"/data",{recursive:true});fs.mkdirSync(OUT+"/fonts",{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function j(u,tries=2){for(let i=0;i<tries;i++){try{const c=new AbortController();const t=setTimeout(()=>c.abort(),15000);const r=await fetch(u,{signal:c.signal});clearTimeout(t);
  if(r.status===429){await sleep(20000);continue}if(!r.ok)return null;return await r.json()}catch(e){await sleep(2000)}}return null}

/* 1) ESPN: ilovadagi barcha turnirlar jamoalari (logotip bilan) */
const html=fs.readFileSync("futbol-prognoz.html","utf8");
const NAMES=JSON.parse(html.match(/const LEAGUE_NAMES=(\{.*?\});/)[1]);
const E="https://site.api.espn.com/apis/site/v2/sports/soccer/";
const teams=[],seen=new Set();let espnN=0;
for(const slug of Object.keys(NAMES)){
  const d=await j(E+slug+"/teams");const arr=d?.sports?.[0]?.leagues?.[0]?.teams||[];
  for(const x of arr){const t=x.team;if(!t?.id||seen.has(t.id))continue;seen.add(t.id);
    teams.push([String(t.id),t.displayName||t.name||"",t.shortDisplayName||t.displayName||"",t.abbreviation||"",slug,(t.logos?.[0]?.href||"").replace("https://a.espncdn.com/i/teamlogos/soccer/500/","")]);espnN++}
  console.log("ESPN",slug,arr.length);
}

/* 2) TheSportsDB (bepul): ESPN'da yo'q ligalar — faqat jamoa nomlari */
const T="https://www.thesportsdb.com/api/v1/json/123/";
const EXTRA=[
 [4794,"Uzbekistan Super League","2026","O'zbekiston · Superliga"],[4619,"Armenian Premier League","2026-2027","Armaniston · Premer-liga"],
 [4829,"Egyptian Premier League","2026-2027","Misr · Premer-liga"],[4649,"Kazakhstan Premier League","2026","Qozog'iston · Premer-liga"],
 [4969,"Kyrgyz Premier League","2026","Qirg'iziston · Premer-liga"],[4811,"Tajikistan Vysshaya Liga","2026","Tojikiston · Oliy liga"],
 [4422,"Polish Ekstraklasa","2026-2027","Polsha · Ekstraklasa"],[4354,"Ukrainian Premier League","2026-2027","Ukraina · Premer-liga"],
 [4629,"Croatian First Football League","2026-2027","Xorvatiya · HNL"],[4671,"Serbian Super Liga","2026-2027","Serbiya · Superliga"],
 [4690,"Hungarian NB I","2026-2027","Vengriya · NB I"],[4691,"Romanian Liga I","2026-2027","Ruminiya · Liga I"],
 [4644,"Israeli Premier League","2026-2027","Isroil · Premer-liga"],[4630,"Cypriot First Division","2026-2027","Kipr · Birinchi divizion"],
 [4626,"Bulgarian First League","2026-2027","Bolgariya · Birinchi liga"],[4672,"Slovak First Football League","2026-2027","Slovakiya · Birinchi liga"],
 [4692,"Slovenian 1. SNL","2026-2027","Sloveniya · 1. SNL"],[4693,"Azerbaijani Premier League","2026-2027","Ozarbayjon · Premer-liga"],
 [4638,"Georgian Erovnuli Liga","2026","Gruziya · Erovnuli liga"],[4622,"Belarus Vyscha Liga","2026","Belarus · Oliy liga"],
 [4624,"Bosnian Premier Liga","2026-2027","Bosniya · Premer-liga"],[4617,"Albanian Superliga","2026-2027","Albaniya · Superliga"],
 [4656,"Montenegrin First League","2026-2027","Chernogoriya · Birinchi liga"],[4655,"Moldovan National Division","2026-2027","Moldova · Milliy divizion"],
 [4650,"Latvian Higher League","2026","Latviya · Oliy liga"],[4651,"Lithuanian TOPLYGA","2026","Litva · A liga"],
 [4634,"Estonian Meistriliiga","2026","Estoniya · Meistriliiga"],[4659,"Northern Irish Premiership","2026-2027","Shim. Irlandiya · Premershp"],
 [4689,"South Korean K League 1","2026","Janubiy Koreya · K liga 1"],[4678,"UAE Pro League","2026-2027","BAA · Pro liga"],
 [4663,"Qatar Stars League","2026-2027","Qatar · Yulduzlar ligasi"],[4742,"Iranian Persian Gulf Pro League","2026-2027","Eron · Fors ko'rfazi Pro ligasi"],
 [5056,"Iraqi Premier League","2026-2027","Iroq · Premer-liga"],[5055,"Jordanian Pro League","2026-2027","Iordaniya · Pro liga"],
 [4743,"Thai League 1","2026-2027","Tailand · Liga 1"],[4790,"Indonesian Super League","2026-2027","Indoneziya · Superliga"],
 [4792,"Malaysian Super League","2026-2027","Malayziya · Superliga"],[4803,"Vietnamese V.League 1","2026-2027","Vyetnam · V.liga 1"],
 [4520,"Moroccan Championship","2026-2027","Marokash · Botola Pro"],[4753,"Algerian Ligue 1","2026-2027","Jazoir · Liga 1"],
 [4828,"Tunisian Ligue 1","2026-2027","Tunis · Liga 1"],[4827,"Nigerian NPFL","2026-2027","Nigeriya · NPFL"],
 [4974,"Ghanaian Premier League","2026-2027","Gana · Premer-liga"],[4815,"Costa-Rica Liga FPD","2026-2027","Kosta-Rika · Primera"],
 [4818,"Honduras Liga Nacional de Futbol","2026-2027","Gonduras · Milliy liga"],[4513,"Venezuela Primera Division","2026","Venesuela · Primera"],
 [4685,"Bolivian Primera División","2026","Boliviya · Primera"],[4820,"Canadian Premier League","2026","Kanada · Premer-liga"]];
const extraNames={};let tsdbN=0;const T0=Date.now(),BUDGET=9*60e3;
for(const [id,name,season,uz] of EXTRA){
  if(Date.now()-T0>BUDGET){console.log("TSDB vaqt tugadi, qolgani o'tkazildi:",uz);continue}
  const slug="x."+id;extraNames[slug]=uz;const found=new Map();
  const a=await j(T+"search_all_teams.php?l="+encodeURIComponent(name));(a?.teams||[]).forEach(t=>found.set(t.idTeam,[t.strTeam,t.strTeamShort||t.strTeam,t.strBadge||""]));await sleep(3000);
  const b=found.size<12&&Date.now()-T0<BUDGET?await j(T+"eventsseason.php?id="+id+"&s="+encodeURIComponent(season)):null;(b?.events||[]).forEach(e=>{if(!found.has(e.idHomeTeam))found.set(e.idHomeTeam,[e.strHomeTeam,e.strHomeTeam,""]);if(!found.has(e.idAwayTeam))found.set(e.idAwayTeam,[e.strAwayTeam,e.strAwayTeam,""])});await sleep(2500);
  for(const [tid,[n,s,badge]] of found){if(!tid||!n)continue;teams.push(["x"+tid,n,s,"",slug,badge?("tsdb:"+badge.replace("https://r2.thesportsdb.com/images/media/team/badge/","")):""]);tsdbN++}
  console.log("TSDB",uz,found.size);
}
fs.writeFileSync(OUT+"/data/teams.js","/* Futbol Prognoz jamoalar bazasi — "+new Date().toISOString().slice(0,10)+" */\nwindow.TEAMS_DB="+JSON.stringify({built:Date.now(),extra:extraNames,teams})+";\n");
console.log(`TEAMS espn=${espnN} extra=${tsdbN} leagues=${Object.keys(NAMES).length}+${EXTRA.length}`);

/* 3) Shriftlar: oflayn ishlashi uchun ilova ichiga */
const css=await (await fetch("https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&display=swap",{headers:{"User-Agent":"Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/124 Mobile Safari/537.36"}})).text();
let out="",n=0;const blocks=css.split("/*").slice(1);
for(const blk of blocks){const sub=blk.slice(0,blk.indexOf("*/")).trim();if(!/^(latin|latin-ext|cyrillic|cyrillic-ext)$/.test(sub))continue;
  const face=blk.slice(blk.indexOf("@font-face"));const url=face.match(/url\((https:[^)]+)\)/)?.[1];if(!url)continue;
  const f="f"+(n++)+".woff2";fs.writeFileSync(OUT+"/fonts/"+f,Buffer.from(await (await fetch(url)).arrayBuffer()));out+=face.replace(url,f)+"\n"}
fs.writeFileSync(OUT+"/fonts/fonts.css",out);console.log("FONTS",n);
