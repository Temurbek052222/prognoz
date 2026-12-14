const T="https://www.thesportsdb.com/api/v1/json/123/";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function j(u){for(let i=0;i<3;i++){try{const r=await fetch(u);if(r.status===429){console.log("429 wait");await sleep(20000);continue}if(!r.ok)return {err:r.status};return await r.json()}catch(e){return {err:e.message}}}return {err:"429x3"}}
(async()=>{
 const show=(lbl,d)=>{const k=Object.keys(d||{});const a=d[k[0]];console.log("EP",lbl,"key",k[0],"n",Array.isArray(a)?a.length:String(a).slice(0,60),Array.isArray(a)?JSON.stringify(a[0]).slice(0,420):"",d.err||"")};
 let d=await j(T+"search_all_teams.php?l="+encodeURIComponent("Uzbekistan Super League"));show("search_all_teams(l=UZ)",d);const tid=(d.teams||[])[0]?.idTeam;await sleep(3000);
 d=await j(T+"lookup_all_teams.php?id=4794");show("lookup_all_teams(4794)",d);await sleep(3000);
 if(tid){d=await j(T+"eventslast.php?id="+tid);show("eventslast",d);await sleep(3000);d=await j(T+"eventsnext.php?id="+tid);show("eventsnext",d);await sleep(3000)}
 d=await j(T+"lookuptable.php?l=4794&s=2026");show("lookuptable",d);await sleep(3000);
 d=await j(T+"eventsseason.php?id=4794&s=2026");show("eventsseason",d);console.log("  dates:",(d.events||[]).map(e=>e.dateEvent).join(","));await sleep(3000);
 d=await j(T+"eventspastleague.php?id=4794");show("eventspastleague",d);await sleep(3000);
 d=await j(T+"eventsnextleague.php?id=4794");show("eventsnextleague",d);await sleep(3000);
 d=await j(T+"searchteams.php?t=Pakhtakor");show("searchteams",d);await sleep(3000);
 const more=["Czech","Switzerland","Romania","Israel","Cyprus","Bulgaria","Slovakia","Slovenia","Azerbaijan","Georgia","Belarus","Finland","Ireland","Iceland","Bosnia and Herzegovina","Albania","South Korea","United Arab Emirates","Qatar","Iran","Morocco","Algeria","Tunisia","Thailand","Indonesia","Malaysia","Vietnam","Kyrgyzstan","Tajikistan","Moldova","Latvia","Lithuania","Estonia","North Macedonia","Montenegro","Wales","Northern Ireland","Iraq","Jordan","Nigeria","Ghana","Costa Rica","Honduras","Venezuela","Bolivia","Canada","Scotland"];
 for(const c of more){const x=await j(T+"search_all_leagues.php?c="+encodeURIComponent(c)+"&s=Soccer");const ls=(x.countries||[]).filter(l=>!/women|cup|u\d\d|youth|reserve|super cup|play-?off|amateur/i.test(l.strLeague));
   console.log("L",c,"|",ls.slice(0,3).map(l=>l.idLeague+":"+l.strLeague+":"+l.strCurrentSeason).join(" ; ")||("none "+(x.err||"")));await sleep(3000)}
})();
