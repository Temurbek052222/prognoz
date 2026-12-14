const S="https://site.api.espn.com/apis/site/v2/sports/";
(async()=>{for(const sp of ["basketball/nba","hockey/nhl"]){
 for(const q of ["scoreboard?dates=20261001-20261215&limit=1000","scoreboard?dates=20261201-20261214&limit=500"]){
  const t=Date.now();const r=await fetch(S+sp+"/"+q,{headers:{"accept-encoding":"gzip"}});const txt=await r.text();let j;try{j=JSON.parse(txt)}catch(e){}
  const ev=j?.events||[];console.log(sp,q,r.status,"bytes",txt.length,"events",ev.length,"done",ev.filter(e=>e.status?.type?.completed).length,"first",ev[0]?.date,"last",ev.at(-1)?.date,"ms",Date.now()-t,"enc",r.headers.get("content-encoding"));}
}})();
