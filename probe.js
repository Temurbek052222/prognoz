const S="https://site.api.espn.com/apis/site/v2/sports/",ST="https://site.api.espn.com/apis/v2/sports/";
async function j(u){try{const r=await fetch(u);if(!r.ok)return {err:r.status};return await r.json()}catch(e){return {err:e.message}}}
const cut=(o,n=600)=>{const s=JSON.stringify(o);return s&&s.length>n?s.slice(0,n)+"…":s};
(async()=>{for(const p of ["basketball/nba","hockey/nhl"]){
  console.log("=====",p);
  const t=await j(S+p+"/teams");const tm=t.sports?.[0]?.leagues?.[0]?.teams||[];console.log("TEAMS",tm.length,cut(tm[0]?.team,300));
  const st=await j(ST+p+"/standings");console.log("STAND children",(st.children||[]).map(c=>c.name+":"+(c.standings?.entries||[]).length).join(", "),"season",st.children?.[0]?.standings?.season);
  const e0=st.children?.[0]?.standings?.entries?.[0];console.log("STAND stats",(e0?.stats||[]).map(s=>s.name+"="+(s.displayValue??s.value)).join(" | "));
  const tid=tm[0]?.team?.id;const sc=await j(S+p+"/teams/"+tid+"/schedule");const evs=sc.events||[];const done=evs.filter(e=>e.competitions?.[0]?.status?.type?.completed);
  console.log("SCHED events",evs.length,"done",done.length,"season",cut(sc.season,120),"score sample",cut(done.at(-1)?.competitions?.[0]?.competitors?.[0]?.score,120));
  const sb=await j(S+p+"/scoreboard");const ev=(sb.events||[]).find(e=>e.status?.type?.state==="pre")||sb.events?.[0];
  console.log("SB events",(sb.events||[]).length,"pre id",ev?.id,ev?.date);
  if(ev){const sm=await j(S+p+"/summary?event="+ev.id);console.log("SUM keys",Object.keys(sm).join(","));
    console.log("PICKCENTER",cut(sm.pickcenter?.[0],700));
    console.log("INJURIES",cut(sm.injuries,700));
    console.log("HEADER comp",cut(sm.header?.competitions?.[0]?.competitors?.map(c=>({ha:c.homeAway,id:c.team?.id,rec:c.record,ls:c.linescores})),500));
    console.log("SEASONSERIES",cut(sm.seasonseries,300));console.log("LASTFIVE",cut(sm.lastFiveGames?.[0]?.events?.[0],250))}
  const dsum=done.at(-1);if(dsum){const sm2=await j(S+p+"/summary?event="+dsum.id);console.log("DONE linescores",cut(sm2.header?.competitions?.[0]?.competitors?.map(c=>[c.homeAway,c.score,(c.linescores||[]).map(l=>l.displayValue)]),300),"status",cut(sm2.header?.competitions?.[0]?.status?.type,160))}
}})();
