const fs=require("fs");fs.mkdirSync("out",{recursive:true});
const S="https://site.api.espn.com/apis/site/v2/sports/";
async function j(u){try{const r=await fetch(u);if(!r.ok)return {err:r.status};return await r.json()}catch(e){return {err:e.message}}}
const save=(n,o)=>fs.writeFileSync("out/"+n+".json",JSON.stringify(o));
(async()=>{for(const [sp,k] of [["basketball/nba","nba"],["hockey/nhl","nhl"]]){
  const t=await j(S+sp+"/teams");save(k+"-teams",t);const ts=t?.sports?.[0]?.leagues?.[0]?.teams||[];
  const sc=await j(S+sp+"/teams/"+ts[0].team.id+"/schedule");save(k+"-sched",sc);
  const sc2=await j(S+sp+"/teams/"+ts[1].team.id+"/schedule");save(k+"-sched2",sc2);
  const ev=sc.events||[];const done=ev.filter(e=>e.competitions?.[0]?.status?.type?.completed);
  const ot=done.find(e=>/OT|SO/.test(e.competitions[0].status.type.shortDetail||""))||done.at(-1);
  save(k+"-sum-done",await j(S+sp+"/summary?event="+ot.id));
  const sb=await j(S+sp+"/scoreboard");save(k+"-scoreboard",sb);
  const pre=(sb.events||[]).find(e=>e.status?.type?.state==="pre")||ev.find(e=>!e.competitions?.[0]?.status?.type?.completed);
  if(pre)save(k+"-sum-pre",await j(S+sp+"/summary?event="+pre.id));
  save(k+"-stand",await j("https://site.api.espn.com/apis/v2/sports/"+sp+"/standings"));
  console.log(k,"ok",ts.length,ev.length,ot.id,pre&&pre.id);
}})();
