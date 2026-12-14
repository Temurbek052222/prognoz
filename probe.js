const E="https://site.api.espn.com/apis/site/v2/sports/soccer/";
async function j(u){try{const r=await fetch(u);if(!r.ok)return {err:r.status};return await r.json()}catch(e){return {err:e.message}}}
(async()=>{
 const t=await j(E+"eng.1/teams");const tm=t.sports[0].leagues[0].teams[0].team;console.log("TEAMKEYS",Object.keys(tm).join(","),"| logo",JSON.stringify(tm.logos?.[0]).slice(0,200),"| color",tm.color,tm.alternateColor);
 const sc=await j(E+"eng.1/teams/"+tm.id+"/schedule");const done=(sc.events||[]).filter(e=>e.competitions?.[0]?.status?.type?.completed);const ev=done.at(-1);
 console.log("SCHED comp keys",Object.keys(ev.competitions[0]).join(","),"| competitor keys",Object.keys(ev.competitions[0].competitors[0]).join(","));
 const sm=await j(E+"eng.1/summary?event="+ev.id);console.log("SUMMARY keys",Object.keys(sm).join(","));
 const hc=sm.header?.competitions?.[0];console.log("HEADER comp keys",Object.keys(hc||{}).join(","),"| competitor keys",Object.keys(hc?.competitors?.[0]||{}).join(","),"| linescores",JSON.stringify(hc?.competitors?.map(c=>[c.homeAway,c.score,c.linescores]))?.slice(0,300),"| status",JSON.stringify(hc?.status?.type).slice(0,200));
 const ke=sm.keyEvents||[];console.log("KEYEVENTS n",ke.length,"types",[...new Set(ke.map(k=>k.type?.text))].join("|"));const g=ke.find(k=>/goal/i.test(k.type?.text||""));console.log("GOAL sample",JSON.stringify(g&&{type:g.type,clock:g.clock,period:g.period,team:g.team?.id,scoringPlay:g.scoringPlay}).slice(0,300));
 const all=await j(E+"all/scoreboard");console.log("ALL scoreboard",all.err||("events "+(all.events||[]).length+" leagues "+(all.leagues||[]).length));
 const all2=await j("https://site.web.api.espn.com/apis/site/v2/sports/soccer/scoreboard?dates=20261215");console.log("WEB scoreboard",all2.err||("events "+(all2.events||[]).length));
 const sb=await j(E+"eng.1/scoreboard");const e1=sb.events?.[0];console.log("SB event competitor logo",JSON.stringify(e1?.competitions?.[0]?.competitors?.[0]?.team?.logo),"| status",JSON.stringify(e1?.status?.type)?.slice(0,150),"| odds?",JSON.stringify(e1?.competitions?.[0]?.odds?.[0]||null).slice(0,250));
 const fonts=await fetch("https://fonts.googleapis.com/css2?family=Inter:wght@400;600&display=swap",{headers:{"User-Agent":"Mozilla/5.0 Chrome/124"}});console.log("FONTS css",fonts.status,(await fonts.text()).slice(0,200));
})();
