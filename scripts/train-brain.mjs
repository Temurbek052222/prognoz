// AI MIYA (backend): ilovaning o'z modelini o'tgan ~2 mavsumning minglab o'yinlarida sinaydi
// ("walk-forward": har o'yin faqat undan oldingi natijalar bilan bashorat qilinadi) va natijalardan
// har sport x bozor turi uchun kalibrlash jadvali, tizimli xato va sifat hisobotini tuzadi.
// Natija: build-assets/data/brain.js (ilovaga qo'shiladi) va build-assets/brain.json (release'ga yuklanadi).
import fs from "node:fs";import vm from "node:vm";
const T0=Date.now(),BUDGET=(+process.env.BRAIN_MIN||24)*60e3,left=()=>BUDGET-(Date.now()-T0);
fs.mkdirSync("build-assets/data",{recursive:true});
const html=fs.readFileSync("futbol-prognoz.html","utf8");
const i0=html.indexOf("<script>\n(function(){"),src=html.slice(i0+8,html.indexOf("</script>",i0));
/* ilova kodidan kerakli bo'laklarni olish — model ilovadagi bilan aynan bir xil bo'ladi */
const between=(a,b)=>{const x=src.indexOf(a),y=src.indexOf(b,x+a.length);if(x<0||y<0)throw new Error("topilmadi: "+a);return src.slice(x,y)};
const fn=name=>{const x=src.indexOf("function "+name+"(");if(x<0)throw new Error("funksiya yo'q: "+name);let i=src.indexOf("{",x),d=0;
  for(;i<src.length;i++){const c=src[i];if(c==="{")d++;else if(c==="}"){d--;if(!d)return src.slice(x,i+1)}}throw new Error("yopilmagan: "+name)};
let code=[between("const clamp=(v,a,b)","/* ---------- bukmeker bozorlari ---------- */"),between("/* ---------- bukmeker bozorlari ---------- */","function buildRaw(r){"),fn("buildRaw"),
  fn("fitRatings"),"const norm=s=>String(s||'').toLowerCase();",between("/* ================= NBA (basketbol) va NHL (xokkey) ================= */","const US_FACTORS"),
  between("/* NBA / NHL bozorlari */","/* ---------- interfeys ---------- */"),"const isQ2=0;",fn("lineRes"),fn("settle")].join("\n");
code+="\nObject.assign(globalThis,{model,buildRaw,fitRatings,fitNBA,buildUS,usModel,settle,settleUS,clamp,r2});";
let NOW=Date.now();class FDate extends Date{constructor(...a){if(a.length)super(...a);else super(NOW)}static now(){return NOW}}
const store={};const ctx={console,Math,JSON,Map,Set,WeakMap,Promise,Object,Array,String,Number,isFinite,parseFloat,Date:FDate,
  localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}},API:"",cache:new Map(),getJSON:async()=>null,$:()=>null};
vm.createContext(ctx);vm.runInContext(code,ctx);const A=ctx;
/* tarmoq */
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const MOCK=process.env.BRAIN_MOCK?(await import(process.env.BRAIN_MOCK)).default:null;
async function j(u){if(MOCK)return MOCK(u);for(let i=0;i<3;i++){try{const c=new AbortController(),t=setTimeout(()=>c.abort(),20000);const r=await fetch(u,{signal:c.signal});clearTimeout(t);
  if(r.status===429){await sleep(8000);continue}if(!r.ok)return null;return await r.json()}catch(e){await sleep(1500)}}return null}
async function pool(items,n,f){const out=[];let k=0;await Promise.all(Array.from({length:n},async()=>{while(k<items.length&&left()>60e3){const i=k++;out[i]=await f(items[i])}}));return out}
const num=s=>{const v=typeof s==="object"&&s?(s.value??s.displayValue):s;const x=parseFloat(v);return isFinite(x)?x:NaN};
function games(d){return (d?.events||[]).map(e=>{const c=e.competitions?.[0];if(!c?.status?.type?.completed)return null;const h=c.competitors?.find(x=>x.homeAway==="home"),a=c.competitors?.find(x=>x.homeAway==="away");if(!h||!a)return null;
  const det=String(c.status?.type?.shortDetail||c.status?.type?.detail||"");const hs=num(h.score),as=num(a.score);if(!isFinite(hs)||!isFinite(as))return null;
  return {id:String(e.id),date:e.date,hid:String(h.team?.id),aid:String(a.team?.id),hs,as,ot:/OT|SO/.test(det),so:/SO/.test(det),pen:/Pen|AET/i.test(det)}}).filter(Boolean)}
/* to'plash */
const BIN=p=>Math.max(0,Math.min(15,Math.floor((p-0.02)/0.06)));
const S={};const sk=k=>S[k]=S[k]||{cal:{},bias:{n:0,st:0,sm:0},games:0,top:{n:0,hit:0,exp:0},br:0,bn:0,rows:[],lg:{}};
function record(sport,fold,markets,R,mean,lg){const X=sk(sport);X.games++;X.lg[lg]=(X.lg[lg]||0)+1;
  if(mean){X.bias.n++;X.bias.st+=mean.at-mean.t0;X.bias.sm+=mean.am-mean.m0}
  let best=null;
  for(const m of markets){if(m.eff<0.03||m.eff>0.985)continue;const s=sport==="soccer"?A.settle(m.id,R):A.settleUS(m.id,R);
    const y=s==="won"?1:s==="half-won"?0.75:s==="half-lost"?0.25:s==="lost"?0:null;if(y==null)continue;
    const key=m.cat,B=X.cal[key]=X.cal[key]||{};const b=BIN(m.eff),c=(B[b]=B[b]||[0,0,0]);c[0]++;c[1]+=y;c[2]+=m.eff;
    X.rows.push([fold,key,m.eff,y]);X.br+=(m.eff-y)**2;X.bn++;
    if((m.cat==="res"||m.cat==="ah"||m.cat==="goals"||m.cat==="pts")&&m.eff>=0.6&&m.eff<=0.84&&(!best||m.eff>best.eff))best={eff:m.eff,y}}
  if(best){X.top.n++;X.top.hit+=best.y;X.top.exp+=best.eff}}
/* futbol */
const SOCCER=["eng.1","esp.1","ita.1","ger.1","fra.1","ned.1","por.1","eng.2","tur.1","bel.1","bra.1","usa.1","sco.1","aut.1"];
const E="https://site.api.espn.com/apis/site/v2/sports/";
async function season(base,ids,param){const res=await pool(ids,8,id=>j(base+"teams/"+id+"/schedule"+(param?"?season="+param:"")));const m=new Map();res.forEach(d=>games(d).forEach(g=>m.set(g.id,g)));return [...m.values()].sort((a,b)=>a.date.localeCompare(b.date))}
function walk(list,minPer,refitDays,fit,predict){if(list.length<40)return 0;const ids=[...new Set(list.flatMap(g=>[g.hid,g.aid]))];let k=0,done=0,R=null,fitAt=0;
  const start=list.findIndex((g,i)=>i>=minPer*ids.length/2);if(start<0)return 0;
  for(let i=start;i<list.length;i++){const g=list[i],t=Date.parse(g.date);if(!R||t-fitAt>refitDays*864e5){NOW=t-3600e3;fitAt=t;const before=list.filter(x=>Date.parse(x.date)<t-3600e3);R=fit(before,ids)}
    if(predict(g,R))done++}return done}
const t=(lg,s)=>console.log(`[${Math.round((Date.now()-T0)/1000)}s]`,lg,s);
for(const lg of SOCCER){if(left()<5*60e3)break;
  const st=await j(E+"soccer/"+lg+"/teams");const ids=(st?.sports?.[0]?.leagues?.[0]?.teams||[]).map(x=>String(x.team.id));if(ids.length<8){t(lg,"jamoa yo'q");continue}
  const cur=await season(E+"soccer/"+lg+"/",ids,null);const y=cur.length?new Date(cur[0].date).getUTCFullYear():new Date().getUTCFullYear();
  const prev=await season(E+"soccer/"+lg+"/",ids,y-1);let n=0;
  [[prev,0],[cur,1]].forEach(([list,fold])=>{n+=walk(list.filter(g=>!g.pen),5,7,(b,ids)=>A.fitRatings(b,ids,null),(g,R)=>{const h=R.teams[g.hid],a=R.teams[g.aid];if(!h||!a||h[2]<4||a[2]<4)return false;
    const hh=Math.sqrt(R.H),lh=A.clamp(R.gam*hh*h[0]*a[1],0.2,4.5),la=A.clamp(R.gam/hh*a[0]*h[1],0.15,4);
    const r={lambdaHome:lh,lambdaAway:la,home:{short:"H",name:"H"},away:{short:"A",name:"A"},nStats:0};
    record("soccer",fold,A.buildRaw(r),{hs:g.hs,as:g.as,hth:null,hta:null,st:{}},{t0:lh+la,m0:lh-la,at:g.hs+g.as,am:g.hs-g.as},lg);return true})});
  t(lg,`${prev.length}+${cur.length} o'yin, ${n} tasi sinaldi`)}
/* NBA va NHL */
for(const [s,path] of [["nba","basketball/nba"],["nhl","hockey/nhl"]]){if(left()<4*60e3)break;
  const tm=await j(E+path+"/teams");const ids=(tm?.sports?.[0]?.leagues?.[0]?.teams||[]).map(x=>String(x.team.id));if(ids.length<20)continue;
  const cur=await season(E+path+"/",ids,null);const y=+(cur.length?new Date(cur.at(-1).date).getUTCFullYear():new Date().getUTCFullYear());
  const prevY=new Date(cur[0]?.date||Date.now()).getUTCMonth()>=8?new Date(cur[0].date).getUTCFullYear():y-1;
  const prev=await season(E+path+"/",ids,prevY);let n=0;
  [[prev,0],[cur,1]].forEach(([list,fold])=>{n+=walk(list,8,5,(b,ids)=>{if(s==="nba")return A.fitNBA(b,ids);
      const reg=b.map(m=>{if(!m.ot)return m;const x=Object.assign({},m);if(x.hs>x.as)x.hs--;else x.as--;return x});return A.fitRatings(reg,ids,null)},(g,R)=>{
      const h=R.teams[g.hid],a=R.teams[g.aid];if(!h||!a||h[2]<6||a[2]<6)return false;let r,mean;
      if(s==="nba"){const muH=R.L+R.h+h[0]+a[1],muA=R.L-R.h+a[0]+h[1];r={sport:"nba",muH,muA,sdM:R.sdM,sdT:R.sdT,home:{short:"H",name:"H"},away:{short:"A",name:"A"}};mean={t0:muH+muA,m0:muH-muA,at:g.hs+g.as,am:g.hs-g.as}}
      else{const hh=Math.sqrt(R.H),lh=R.gam*hh*h[0]*a[1],la=R.gam/hh*a[0]*h[1];r={sport:"nhl",lambdaHome:lh,lambdaAway:la,otH:0.52,home:{short:"H",name:"H"},away:{short:"A",name:"A"}};
        const rh=g.ot?(g.hs>g.as?g.hs-1:g.hs):g.hs,ra=g.ot?(g.as>g.hs?g.as-1:g.as):g.as;mean={t0:lh+la,m0:lh-la,at:rh+ra,am:rh-ra}}
      record(s,fold,A.buildUS(r),{hs:g.hs,as:g.as,q:[]},mean,s);return true})});
  t(s,`${prev.length}+${cur.length} o'yin, ${n} tasi sinaldi`)}
/* kalibrlash sifati: bir mavsum jadvali bilan ikkinchisini tekshirish (adolatli baho) */
function calWith(B,C,p){const cc=C?(C.sy-C.sp)/(C.n+40):0;const i=BIN(p);let n=0,d=0;[[i-1,0.5],[i,1],[i+1,0.5]].forEach(([k,w])=>{const b=B[k];if(b){n+=w*b[0];d+=w*(b[1]-b[2])}});return Math.max(0.02,Math.min(0.985,p+(d+15*cc)/(n+15)))}
const brain={v:1,built:new Date().toISOString(),sports:{},note:"walk-forward backtest, ilova modeli"};
for(const [s,X] of Object.entries(S)){
  const fold=f=>{const B={},C={};X.rows.filter(r=>r[0]===f).forEach(([_,k,p,y])=>{const b=(B[k]=B[k]||[]),i=BIN(p);b[i]=b[i]||[0,0,0];b[i][0]++;b[i][1]+=y;b[i][2]+=p;const c=(C[k]=C[k]||{n:0,sy:0,sp:0});c.n++;c.sy+=y;c.sp+=p});return {B,C}};
  const F=[fold(0),fold(1)];let br=0,bc=0,n=0;X.rows.forEach(([f,k,p,y])=>{const o=F[1-f];br+=(p-y)**2;bc+=(calWith(o.B[k]||[],o.C[k],p)-y)**2;n++});
  const cal={};for(const [k,B] of Object.entries(X.cal)){const arr=[];for(let i=0;i<16;i++){const b=B[i];arr.push(b?[b[0],+b[1].toFixed(2),+b[2].toFixed(2)]:[0,0,0])}cal[k]=arr}
  const catRep={};for(const k of Object.keys(X.cal)){let nn=0,sy=0,sp=0,b0=0;X.rows.forEach(r=>{if(r[1]!==k)return;nn++;sy+=r[3];sp+=r[2];b0+=(r[2]-r[3])**2});catRep[k]={n:nn,hit:+(sy/nn).toFixed(4),exp:+(sp/nn).toFixed(4),brier:+(b0/nn).toFixed(4)}}
  brain.sports[s]={games:X.games,leagues:X.lg,cal,bias:{n:X.bias.n,st:+X.bias.st.toFixed(1),sm:+X.bias.sm.toFixed(1)},
    top:{n:X.top.n,hit:+(X.top.hit/Math.max(1,X.top.n)).toFixed(4),exp:+(X.top.exp/Math.max(1,X.top.n)).toFixed(4)},
    brier:{raw:+(br/Math.max(1,n)).toFixed(5),cal:+(bc/Math.max(1,n)).toFixed(5),n},cats:catRep};
  console.log(s,JSON.stringify({games:X.games,top:brain.sports[s].top,brier:brain.sports[s].brier,bias:brain.sports[s].bias}))}
const total=Object.values(brain.sports).reduce((a,x)=>a+x.games,0);
if(total<300){console.log("Juda kam o'yin — miya saqlanmadi",total);process.exit(0)}
fs.writeFileSync("build-assets/brain.json",JSON.stringify(brain));
fs.writeFileSync("build-assets/data/brain.js","window.AI_BRAIN="+JSON.stringify(brain).replace(/</g,"\\u003c")+";");
console.log("MIYA tayyor:",total,"o'yin,",(fs.statSync("build-assets/brain.json").size/1024).toFixed(0),"KB, vaqt",Math.round((Date.now()-T0)/1000),"s");
