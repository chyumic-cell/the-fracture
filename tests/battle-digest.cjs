'use strict';
// Decisive-battle reading for a saved match analysis (a qualitative-round game or an exported match file).
// Battles are rebuilt from the per-unit loss events (same rule as the in-game record: losses within 20 s and
// 12 tiles join one fight). For the most important fights it prints, per side: the army going in (nearest
// snapshot before the fight), what it lost by unit type and value, where the fight was (whose base), the AI
// plan and attack decision at the time, and the army and bank afterwards. A battle is marked DECISIVE when
// the loser's army afterwards stays below half of what it had going in for the next five minutes.
//   node tests/battle-digest.cjs <analysis.json> [--top 4]
const fs=require('fs'),D=require('../src/data.js');
const file=process.argv[2],top=Number(process.argv[process.argv.indexOf('--top')+1])||4;
const a=JSON.parse(fs.readFileSync(file,'utf8'));
const players=(a.initial?.players||a.scores||[]).map(p=>p.id),factions=a.currentConfiguration?.factions||a.initial?.players?.map(p=>p.faction)||[];
const starts=a.initial?.starts||[];
const nm=t=>(D.units[t]||D.buildings[t])?.name||t,def=t=>D.units[t]||D.buildings[t];
const worth=t=>{const d=def(t);return d?.cost?d.cost[0]+d.cost[1]*1.5+d.cost[2]*1.5+d.cost[3]*3:0;};
const side=o=>`${D.factions[factions[o]]?.name||'player '+o} (p${o})`;
const losses=a.events.filter(e=>e.type==='loss'&&e.x!=null);
const battles=[];for(const e of losses){let b=battles.findLast(b=>e.at-b.end<=20&&Math.hypot(e.x-b.x,e.y-b.y)<12);if(!b){b={start:e.at,end:e.at,x:e.x,y:e.y,lost:{}};battles.push(b);}b.end=e.at;(b.lost[e.owner]??=[]).push(e);}
const snapAt=t=>a.snapshots.reduce((best,s)=>s.at<=t&&(!best||s.at>best.at)?s:best,null)||a.snapshots[0];
const armyOf=(s,o)=>{const p=s?.players?.[o];if(!p)return{n:0,v:0,list:{}};let n=0,v=0;const list={};for(const [t,c] of Object.entries(p.army||{})){const d=D.units[t];if(!d||d.worker||!(d.damage>0))continue;n+=c;v+=worth(t)*c;list[nm(t)]=c;}return{n,v:Math.round(v),list};};
const near=(b,o)=>starts[o]&&Math.hypot(b.x-starts[o].x,b.y-starts[o].y)<25;
const lastEvent=(o,type,t)=>a.events.filter(e=>e.type===type&&e.owner===o&&e.at<=t+5).at(-1);
for(const b of battles){b.value={};for(const [o,list] of Object.entries(b.lost))b.value[o]=Math.round(list.reduce((s,e)=>s+worth(e.unitType),0));b.total=Object.values(b.value).reduce((x,y)=>x+y,0);}
const ranked=battles.filter(b=>Object.keys(b.lost).length).sort((x,y)=>y.total-x.total).slice(0,top).sort((x,y)=>x.start-y.start);
console.log(`${file.split(/[\\/]/).pop()}: ${battles.length} fights rebuilt from ${losses.length} losses; ${a.droppedEvents?`${a.droppedEvents} early events were dropped, so early fights may be missing; `:''}top ${ranked.length} by value lost:`);
for(const b of ranked){
 const before=snapAt(b.start-1),after=snapAt(b.end+300)||a.snapshots.at(-1);
 const place=players.map(o=>near(b,o)?`at ${side(o)}'s base`:null).find(Boolean)||'in the field';
 console.log(`\n== ${Math.floor(b.start/60)}:${String(Math.round(b.start%60)).padStart(2,'0')}-${Math.floor(b.end/60)}:${String(Math.round(b.end%60)).padStart(2,'0')} at ${Math.round(b.x)},${Math.round(b.y)} ${place}; value lost ${b.total}`);
 const loser=players.reduce((w,o)=>(b.value[o]||0)>(b.value[w]||0)?o:w,players[0]);let decisive=false;
 for(const o of players){const inA=armyOf(before,o),outA=armyOf(snapAt(b.end+5),o),later=a.snapshots.filter(s=>s.at>b.end&&s.at<=b.end+300).map(s=>armyOf(s,o).n);
  const lost=b.lost[o]||[],byType={};for(const e of lost){const n=nm(e.unitType)+(D.buildings[e.unitType]?' [bldg]':'');byType[n]=(byType[n]||0)+1;}
  const snapP=before?.players?.[o],ready=lastEvent(o,'attackReadiness',b.start),op=lastEvent(o,'operationTransition',b.start),target=lastEvent(o,'targetSelection',b.start);
  console.log(` ${side(o)}: army in ${inA.n} (value ${inA.v}) ${JSON.stringify(inA.list)}`);
  console.log(`   lost ${lost.length} (value ${b.value[o]||0}): ${Object.entries(byType).map(([k,v])=>k+' x'+v).join(', ')||'nothing'}`);
  console.log(`   plan "${snapP?.plan||'?'}"${ready?`; attack decision ${ready.selected} (available ${ready.available}, minimum ${ready.minimum}${ready.opportunity?', opportunity':''})`:''}${op?`; operation -> ${op.plan||op.current||'none'}`:''}${target?.selected!=null?`; target ${target.candidates?.find(c=>c.id===target.selected)?.type||target.selected}`:''}`);
  console.log(`   army right after ${outA.n}; over next 5 min ${later.length?Math.min(...later)+'-'+Math.max(...later):'n/a'}; bank after ${(after?.players?.[o]?.stock||[]).map(Math.round).join('/')}`);
  if(o===loser&&inA.n>=6&&later.length&&Math.max(...later)<inA.n*.5)decisive=true;}
 if(a.track?.length)maneuver(b);
 if(decisive)console.log(` DECISIVE: ${side(loser)} never got back to half its army within five minutes.`);
}

// The maneuver: who took part (armed units within 15 tiles of the fight while it lasted), where they were a
// minute before, whether they came as one body or in a trickle, from one direction or split, and what the
// survivors did half a minute after the last loss (held, pushed on toward the enemy base, or fell back home).
function maneuver(b){
 const site={x:b.x,y:b.y},at=t=>a.track.reduce((best,s)=>Math.abs(s.t-t)<Math.abs(best.t-t)?s:best,a.track[0]);
 const inWindow=a.track.filter(s=>s.t>=b.start-120&&s.t<=b.end+5),R=15,d=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
 const compass=(from,to)=>{const ang=Math.atan2(to.y-from.y,to.x-from.x)*180/Math.PI;return['east','south-east','south','south-west','west','north-west','north','north-east'][((Math.round(ang/45)%8)+8)%8];};
 for(const o of players){
  const part=new Set();for(const s of inWindow)if(s.t>=b.start-5)for(const [ow,id,x,y] of s.u)if(ow===o&&d({x,y},site)<R)part.add(id);
  if(!part.size){console.log(`   maneuver ${side(o)}: no armed units took part (losses were buildings, workers or towers' victims)`);continue;}
  const first={};for(const s of inWindow)for(const [ow,id,x,y] of s.u)if(part.has(id)&&first[id]==null&&d({x,y},site)<R)first[id]=s.t-b.start;
  const times=Object.values(first),already=times.filter(t=>t<=-60).length,joined=times.filter(t=>t>-60&&t<=10).length,late=times.filter(t=>t>10).length;
  const before=at(b.start-60),pos=before.u.filter(([ow,id])=>ow===o&&part.has(id)).map(([,id,x,y,emb])=>({id,x,y,emb}));
  let approach='';if(pos.length){const far=pos.filter(p=>d(p,site)>=R);if(far.length){const ang=far.map(p=>Math.atan2(p.y-site.y,p.x-site.x)).sort((x,y)=>x-y);let gap=0,at2=0;for(let i=0;i<ang.length;i++){const g2=(i+1<ang.length?ang[i+1]:ang[0]+2*Math.PI)-ang[i];if(g2>gap){gap=g2;at2=i;}}const spread=2*Math.PI-gap;
   const cx=far.reduce((s,p)=>s+p.x,0)/far.length,cy=far.reduce((s,p)=>s+p.y,0)/far.length,mean=far.reduce((s,p)=>s+d(p,site),0)/far.length;
   approach=`a minute before, ${far.length} were on the way, about ${Math.round(mean)} tiles to the ${compass(site,{x:cx,y:cy})}${spread>Math.PI/2?` and spread over ${Math.round(spread*180/Math.PI)} degrees (separate groups or a flank)`:' as one body'}${far.some(p=>p.emb)?`, ${far.filter(p=>p.emb).length} aboard transports`:''}`;}}
  const after=at(b.end+30),surv=after.u.filter(([ow,id])=>ow===o&&part.has(id)).map(([,id,x,y])=>({x,y}));let fate='none survived';
  if(surv.length){const cx=surv.reduce((s,p)=>s+p.x,0)/surv.length,cy=surv.reduce((s,p)=>s+p.y,0)/surv.length,c={x:cx,y:cy},own=starts[o],foe=starts[players.find(q=>q!==o)];
   fate=d(c,site)<R?'held the ground':foe&&d(c,foe)<d(site,foe)-5?'pushed on toward the enemy base':own&&d(c,own)<d(site,own)-5?'fell back toward home':'moved off elsewhere';fate=`${surv.length} survived and ${fate}`;}
  console.log(`   maneuver ${side(o)}: ${part.size} took part; ${already} were already there, ${joined} arrived together at the start${late?`, ${late} trickled in after it began${late>=Math.max(3,part.size*.3)?' (PIECEMEAL)':''}`:''}${approach?'; '+approach:''}; afterwards ${fate}.`);
 }
}
