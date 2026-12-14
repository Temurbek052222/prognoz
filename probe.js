const T="https://www.thesportsdb.com/api/v1/json/123/";
async function j(u){try{const r=await fetch(u);if(!r.ok)return {err:r.status};return await r.json()}catch(e){return {err:e.message}}}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const countries=["Uzbekistan","Armenia","Egypt","Poland","Czech Republic","Ukraine","Croatia","Serbia","Hungary","Kazakhstan","Switzerland","Romania","Israel","Cyprus","Bulgaria","Slovakia","Slovenia","Azerbaijan","Georgia","Belarus","Finland","Ireland","Iceland","Bosnia-Herzegovina","Albania","South-Korea","United-Arab-Emirates","Qatar","Iran","Morocco","Algeria","Tunisia","Thailand","Indonesia","Malaysia","Vietnam","Kyrgyzstan","Tajikistan","Turkmenistan","Moldova","Latvia","Lithuania","Estonia","North-Macedonia","Montenegro","Kosovo","Wales","Northern-Ireland","Iraq","Jordan","Kuwait","Bahrain","Oman","Nigeria","Ghana","Costa-Rica","Honduras","Guatemala","Venezuela","Bolivia","Canada","New-Zealand"];
 for(const c of countries){const d=await j(T+"search_all_leagues.php?c="+encodeURIComponent(c.replace(/-/g," "))+"&s=Soccer");const ls=(d.countries||[]).filter(l=>!/women|cup|u\d\d|youth|reserve|super cup/i.test(l.strLeague));
   console.log("L",c,"|",ls.slice(0,3).map(l=>l.idLeague+":"+l.strLeague+":"+l.strCurrentSeason).join(" ; ")||("none "+(d.err||"")));await sleep(700)}
 // team-level free endpoints
 const st=await j(T+"search_all_teams.php?l="+encodeURIComponent("Uzbekistan Super League"));console.log("search_all_teams UZ n",(st.teams||[]).length,(st.teams||[]).slice(0,3).map(t=>t.idTeam+":"+t.strTeam+":"+t.idESPN).join(" ; "),st.err||"");
 const tid=(st.teams||[])[0]?.idTeam;
 if(tid){for(const ep of ["eventslast.php?id="+tid,"eventsnext.php?id="+tid,"lookupteam.php?id="+tid]){const d=await j(T+ep);const k=Object.keys(d||{});const a=d[k[0]];console.log("EP",ep,"n",Array.isArray(a)?a.length:String(a).slice(0,60),Array.isArray(a)?JSON.stringify(a[0]).slice(0,350):"",d.err||"");await sleep(700)}}
 const ev=await j(T+"eventsseason.php?id=4794&s=2026");const evs=ev.events||[];console.log("eventsseason n",evs.length,"dates",evs.map(e=>e.dateEvent).slice(0,3).join(","),"...",evs.map(e=>e.dateEvent).slice(-3).join(","));
 const ev2=await j(T+"eventsround.php?id=4794&r=20&s=2026");console.log("eventsround n",(ev2.events||[]).length,JSON.stringify((ev2.events||[])[0]||{}).slice(0,200),ev2.err||"");
 const pl=await j(T+"search_all_teams.php?l="+encodeURIComponent("Polish Ekstraklasa"));console.log("PL teams",(pl.teams||[]).length);
})();
