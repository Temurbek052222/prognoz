const E="https://site.api.espn.com/apis/site/v2/sports/soccer/";
const cc=["uzb","arm","egy","kaz","aze","geo","blr","ukr","rus","pol","cze","svk","hun","rou","bul","srb","cro","slo","bih","mne","mkd","alb","kos","gre","cyp","isr","tur","aut","sui","ger","den","swe","nor","fin","isl","irl","nir","wal","sco","eng","ned","bel","lux","fra","esp","por","ita","mlt","est","lva","ltu","mda","and","smr","fro","gib","ksa","uae","qat","irn","irq","jor","kuw","bhr","omn","mar","tun","alg","rsa","nga","gha","jpn","kor","chn","aus","ind","tha","idn","vie","mys"];
async function j(u){try{const r=await fetch(u);if(!r.ok)return {err:r.status};return await r.json()}catch(e){return {err:e.message}}}
(async()=>{
  const ok=[];
  for(const c of cc){for(const d of ["1","2"]){const s=c+"."+d;const t=await j(E+s+"/teams");const lg=t?.sports?.[0]?.leagues?.[0];const n=lg?.teams?.length||0;
    if(n){let sched="-",stats="-",stand="-";const tid=lg.teams[0].team.id;const sc=await j(E+s+"/teams/"+tid+"/schedule");const done=(sc.events||[]).filter(e=>e.competitions?.[0]?.status?.type?.completed);sched=done.length+"/"+(sc.events||[]).length+" season="+(sc.season?.year||sc.requestedSeason?.year||"?");
      if(done.length){const sm=await j(E+s+"/summary?event="+done.at(-1).id);const st=sm?.boxscore?.teams?.[0]?.statistics||[];stats=st.filter(x=>["wonCorners","shotsOnTarget","yellowCards"].includes(x.name)).map(x=>x.name+"="+x.displayValue).join(",")||"none";}
      const sd=await j("https://site.api.espn.com/apis/v2/sports/soccer/"+s+"/standings");stand=(sd?.children?.[0]?.standings?.entries||[]).length;
      console.log(`OK ${s} "${lg.name}" teams=${n} done/all=${sched} stats=[${stats}] standings=${stand}`);ok.push(s)}
    else console.log(`-- ${s} ${t.err||"empty"}`)}}
  console.log("ESPN_OK="+JSON.stringify(ok));
  for(const key of ["123","3"]){for(const c of ["Uzbekistan","Armenia","Egypt"]){const d=await j(`https://www.thesportsdb.com/api/v1/json/${key}/search_all_leagues.php?c=${c}&s=Soccer`);
    console.log(`TSDB key=${key} ${c}:`,JSON.stringify((d.countries||d.countrys||[]).map(l=>[l.idLeague,l.strLeague,l.strCurrentSeason])).slice(0,400),d.err||"")}}
  const uz=await j("https://www.thesportsdb.com/api/v1/json/123/search_all_leagues.php?c=Uzbekistan&s=Soccer");const lid=(uz.countries||[])[0]?.idLeague;const ssn=(uz.countries||[])[0]?.strCurrentSeason;
  if(lid){for(const ep of [`eventspastleague.php?id=${lid}`,`eventsnextleague.php?id=${lid}`,`lookuptable.php?l=${lid}&s=${ssn}`,`lookup_all_teams.php?id=${lid}`,`eventsseason.php?id=${lid}&s=${ssn}`]){const d=await j("https://www.thesportsdb.com/api/v1/json/123/"+ep);
    const k=Object.keys(d||{});const arr=d[k[0]];console.log("TSDB",ep,"keys",k.join(","),"n",Array.isArray(arr)?arr.length:String(arr).slice(0,80),Array.isArray(arr)?JSON.stringify(arr[0]).slice(0,300):"")}}
})();
