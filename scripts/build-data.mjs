// APK yig'ilishida ishlaydi: jamoalar bazasi (teams.js) va oflayn shriftlarni tayyorlaydi.
// Natija: build-assets/data/teams.js, build-assets/fonts/*
import fs from "node:fs";
const OUT="build-assets";fs.mkdirSync(OUT+"/data",{recursive:true});fs.mkdirSync(OUT+"/fonts",{recursive:true});
/* Tayyor nusxa bo'lsa (assets-cache), qayta yuklanmaydi: yig'ish 2–3 daqiqada tugaydi.
   Bazani yangilash uchun assets-cache papkasini o'chirib, qayta yig'ing. */
if(fs.existsSync("assets-cache/data/teams.js")&&fs.existsSync("assets-cache/fonts/fonts.css")){
  fs.cpSync("assets-cache/data",OUT+"/data",{recursive:true});fs.cpSync("assets-cache/fonts",OUT+"/fonts",{recursive:true});
  console.log("CACHE: assets-cache ishlatildi");process.exit(0)}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function j(u,tries=2){for(let i=0;i<tries;i++){try{const c=new AbortController();const t=setTimeout(()=>c.abort(),15000);const r=await fetch(u,{signal:c.signal});clearTimeout(t);
  if(r.status===429){await sleep(20000);continue}if(!r.ok)return null;return await r.json()}catch(e){await sleep(2000)}}return null}

/* 1) ESPN: ilovadagi barcha turnirlar jamoalari (logotip bilan) */
const html=fs.readFileSync("futbol-prognoz.html","utf8");
const NAMES=JSON.parse(html.match(/const LEAGUE_NAMES=(\{.*?\});/)[1]);
const E="https://site.api.espn.com/apis/site/v2/sports/soccer/";
/* Qidiruv bazasi uchun ESPN'dagi boshqa turnirlar ham (quyi ligalar, kuboklar, terma jamoalar) */
const MORE=["fifa.world", "uefa.champions", "eng.1", "eng.fa", "eng.league_cup", "esp.1", "esp.copa_del_rey", "usa.1", "concacaf.leagues.cup", "uefa.europa", "uefa.europa.conf", "fifa.friendly", "mex.1", "ger.1", "ger.playoff.relegation", "ger.dfb_pokal", "ita.1", "ita.coppa_italia", "fra.1", "eng.2", "ned.1", "por.1", "fra.coupe_de_france", "ksa.1", "conmebol.libertadores", "concacaf.champions", "fifa.worldq.uefa", "fifa.wcq.ply", "fifa.worldq.concacaf", "fifa.worldq.afc", "fifa.worldq.caf", "fifa.worldq.conmebol", "fifa.worldq.ofc", "uefa.nations", "uefa.champions_qual", "esp.copa_de_la_reina", "ned.cup", "sco.1", "sco.tennents", "sco.cis", "aus.1", "ksa.kings.cup", "por.taca.portugal", "tur.1", "caf.nations", "afc.champions", "afc.cup", "fifa.cwc", "concacaf.gold", "concacaf.gold_qual", "concacaf.nations.league", "concacaf.confederations_playoff", "uefa.euro", "uefa.euroq", "conmebol.america", "mex.2", "afc.asian.cup", "afc.cupq", "aff.championship", "caf.nations_qual", "caf.championship", "uefa.europa_qual", "uefa.europa.conf_qual", "afc.champions_qual", "afc.cup_qual", "rus.1", "rus.1.promotion.relegation", "bel.1", "bel.promotion.relegation", "esp.2", "ger.2", "ita.2", "fra.1.promotion.relegation", "fra.2", "por.1.promotion.relegation", "aut.1", "gre.1", "chn.1", "ned.supercup", "ger.2.promotion.relegation", "eng.trophy", "eng.3", "eng.4", "eng.5", "eng.fa_qual", "sco.1.promotion.relegation", "sco.2", "sco.2.promotion.relegation", "sco.challenge", "sco.tennents_qual", "ned.playoff.relegation", "ned.2", "ned.3.promotion.relegation", "swe.1", "swe.1.promotion.relegation", "den.1", "nor.1.promotion.relegation", "nor.1", "conmebol.sudamericana", "arg.1", "arg.copa", "arg.copa_de_la_superliga", "arg.2", "arg.3", "bra.1", "bra.2", "bra.copa_do_brazil", "bra.camp.carioca", "bra.camp.paulista", "bra.camp.gaucho", "bra.camp.mineiro", "chi.1", "chi.1.promotion.relegation", "chi.copa_chi", "uru.1", "uru.2", "col.superliga", "col.1", "col.copa", "per.1", "par.1", "ecu.1", "ven.1", "bol.ply.rel", "bol.copa", "bol.1", "jpn.1", "concacaf.central.american.cup", "concacaf.champions_cup", "hon.1", "crc.1", "gua.1", "slv.1", "afc.saff.championship", "chn.1.promotion.relegation", "ind.1", "global.gulf_cup", "caf.cosafa", "caf.champions", "caf.confed", "rsa.1", "ger.3", "fra.3", "esp.3", "ita.3", "sco.3", "sco.4", "bel.2", "por.2", "tur.2", "gre.2", "aut.2", "sui.1", "sui.2", "den.2", "swe.2", "nor.2", "jpn.2", "chn.2", "kor.1", "bra.3", "col.2", "chi.2", "rou.1", "isr.1", "cyp.1", "irl.1", "wal.1", "nir.1", "mlt.1", "tha.1", "idn.1", "mys.1", "nga.1", "gha.1", "egy.1"];
const ORDER=[...Object.keys(NAMES),...MORE.filter(x=>!(x in NAMES))];const espnLg={};
const teams=[],seen=new Set();let espnN=0;
for(const slug of ORDER){
  const d=await j(E+slug+"/teams");const arr=d?.sports?.[0]?.leagues?.[0]?.teams||[];
  for(const x of arr){const t=x.team;if(!t?.id||seen.has(t.id))continue;seen.add(t.id);
    teams.push([String(t.id),t.displayName||t.name||"",t.shortDisplayName||t.displayName||"",t.abbreviation||"",slug,(t.logos?.[0]?.href||"").replace("https://a.espncdn.com/i/teamlogos/soccer/500/","")]);espnN++}
  if(arr.length&&!(slug in NAMES))espnLg[slug]=d.sports[0].leagues[0].name||slug;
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
const extraNames={};let tsdbN=0;const T0=Date.now(),BUDGET=22*60e3;
for(const [id,name,season,uz] of EXTRA){
  if(Date.now()-T0>BUDGET){console.log("TSDB vaqt tugadi, qolgani o'tkazildi:",uz);continue}
  const slug="x."+id;extraNames[slug]=uz;const found=new Map();
  const a=await j(T+"search_all_teams.php?l="+encodeURIComponent(name));(a?.teams||[]).forEach(t=>found.set(t.idTeam,[t.strTeam,t.strTeamShort||t.strTeam,t.strBadge||""]));await sleep(3000);
  const b=found.size<12&&Date.now()-T0<BUDGET?await j(T+"eventsseason.php?id="+id+"&s="+encodeURIComponent(season)):null;(b?.events||[]).forEach(e=>{if(!found.has(e.idHomeTeam))found.set(e.idHomeTeam,[e.strHomeTeam,e.strHomeTeam,""]);if(!found.has(e.idAwayTeam))found.set(e.idAwayTeam,[e.strAwayTeam,e.strAwayTeam,""])});await sleep(2500);
  for(const [tid,[n,s,badge]] of found){if(!tid||!n)continue;teams.push(["x"+tid,n,s,"",slug,badge?("tsdb:"+badge.replace("https://r2.thesportsdb.com/images/media/team/badge/","")):""]);tsdbN++}
  console.log("TSDB",uz,found.size);
}
fs.writeFileSync(OUT+"/data/teams.js","/* Futbol Prognoz jamoalar bazasi — "+new Date().toISOString().slice(0,10)+" */\nwindow.TEAMS_DB="+JSON.stringify({built:Date.now(),extra:Object.assign({},espnLg,extraNames),teams})+";\n");
console.log(`TEAMS espn=${espnN} extra=${tsdbN} leagues=${Object.keys(NAMES).length}+${EXTRA.length}`);

/* 3) Shriftlar: oflayn ishlashi uchun ilova ichiga */
const css=await (await fetch("https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&display=swap",{headers:{"User-Agent":"Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/124 Mobile Safari/537.36"}})).text();
let out="",n=0;const blocks=css.split("/*").slice(1);
for(const blk of blocks){const sub=blk.slice(0,blk.indexOf("*/")).trim();if(!/^(latin|latin-ext|cyrillic|cyrillic-ext)$/.test(sub))continue;
  const face=blk.slice(blk.indexOf("@font-face"));const url=face.match(/url\((https:[^)]+)\)/)?.[1];if(!url)continue;
  const f="f"+(n++)+".woff2";fs.writeFileSync(OUT+"/fonts/"+f,Buffer.from(await (await fetch(url)).arrayBuffer()));out+=face.replace(url,f)+"\n"}
fs.writeFileSync(OUT+"/fonts/fonts.css",out);console.log("FONTS",n);
