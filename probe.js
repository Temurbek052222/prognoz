const S="https://site.api.espn.com/apis/site/v2/sports/";
async function j(u){try{const r=await fetch(u);if(!r.ok)return {err:r.status};return await r.json()}catch(e){return {err:e.message}}}
const cut=(o,n=500)=>{const s=JSON.stringify(o);return s&&s.length>n?s.slice(0,n)+"…":s};
(async()=>{for(const sp of ["basketball/nba","hockey/nhl"]){
  console.log("=====",sp);const t=await j(S+sp+"/teams");const ts=t?.sports?.[0]?.leagues?.[0]?.teams||[];console.log("TEAMS",ts.length,cut(ts[0]?.team&&{id:ts[0].team.id,n:ts[0].team.displayName,s:ts[0].team.shortDisplayName,a:ts[0].team.abbreviation,logo:ts[0].team.logos?.[0]?.href},300));
  const tid=ts[0]?.team?.id;const sc=await j(S+sp+"/teams/"+tid+"/schedule");const ev=sc.events||[];const done=ev.filter(e=>e.competitions?.[0]?.status?.type?.completed);
  console.log("SCHED season",cut(sc.season||sc.requestedSeason,150),"events",ev.length,"done",done.length,"| competitor score",cut(done.at(-1)?.competitions?.[0]?.competitors?.[0]?.score,120),"| status",cut(done.at(-1)?.competitions?.[0]?.status?.type,160));
  const next=ev.find(e=>!e.competitions?.[0]?.status?.type?.completed);
  const last=done.at(-1);const sm=await j(S+sp+"/summary?event="+last.id);
  console.log("SUM keys",Object.keys(sm).join(","));console.log("HEADER linescores",cut(sm.header?.competitions?.[0]?.competitors?.map(c=>[c.homeAway,c.score,c.linescores?.map(l=>l.displayValue)]),300));
  console.log("BOX stats",cut(sm.boxscore?.teams?.[0]?.statistics?.map(s=>s.name+"="+s.displayValue),600));
  if(next){const sn=await j(S+sp+"/summary?event="+next.id);console.log("NEXT pickcenter",cut(sn.pickcenter?.[0],700));console.log("NEXT injuries",cut(sn.injuries?.[0],500));console.log("NEXT odds",cut(sn.odds?.[0],300));console.log("NEXT seasonseries",cut(sn.seasonseries?.[0],300));console.log("NEXT keys",Object.keys(sn).join(","))}
  const st=await j("https://site.api.espn.com/apis/v2/sports/"+sp+"/standings");console.log("STAND children",(st.children||[]).map(c=>c.name+":"+(c.standings?.entries||[]).length).join(" | "),"stats",cut(st.children?.[0]?.standings?.entries?.[0]?.stats?.map(s=>s.name+"="+s.displayValue),700));
  const sb=await j(S+sp+"/scoreboard");console.log("SCOREBOARD events",(sb.events||[]).length,cut(sb.events?.[0]?.competitions?.[0]?.competitors?.[0]?.records,200));
}})();
