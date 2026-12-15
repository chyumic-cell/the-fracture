'use strict';
// Battle fact sheets for the qualitative review: for every recorded battle of an analysis file, who fought, what each
// side committed out of its whole army, whether it arrived together or piecemeal, the ground (height), nearby towers,
// how far each side stood from home, losses and kills by unit type, and the exchange. Facts only: the judgement (game
// expertise, evidence from other games, the great generals, then fixes) is made by the reviewer from these sheets.
//   node tests/battle-review.cjs <analysis.json> [--min 6] [--top 20]
const fs=require('fs'),D=require('../src/data.js');
const file=process.argv[2],arg=(n,f)=>{const i=process.argv.indexOf('--'+n);return i>=0?Number(process.argv[i+1]):f;};
const a=JSON.parse(fs.readFileSync(file,'utf8')),cfg=a.currentConfiguration||a.initial?.options||{},n=a.initial?.terrain?.size||cfg.size,cells=a.initial?.terrainCells||[];
const factions=cfg.factions||(a.initial?.players||[]).map(p=>p.faction),starts=a.initial?.starts||[];
const human=(a.initial?.players||[]).map(p=>p.ai===false);
const val=t=>{const d=D.units[t]||D.buildings[t];return d?.cost?d.cost.reduce((s,v,i)=>s+v*[1,1.5,1.5,3][i],0):0;};
const nm=t=>(D.units[t]||D.buildings[t])?.name||t,role=t=>D.units[t]?.role||(D.buildings[t]?'building':'?');
const height=(x,y)=>cells[Math.floor(y)*n+Math.floor(x)]?.[0]||0,dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
const losses=(a.events||[]).filter(e=>e.type==='loss'),track=a.track||[],types=a.trackTypes||{};
const firstEvent=(a.events||[])[0]?.at||0;
const snapAt=t=>{let best=null;for(const s of a.snapshots||[])if(s.at<=t+1)best=s;return best;};
const armed=t=>{const d=D.units[t];return d&&d.damage>0&&!d.worker&&!d.transport;};
const battles=(a.battles||[]).filter(b=>b.losses>=arg('min',6)).sort((x,y)=>y.value-x.value).slice(0,arg('top',20)).sort((x,y)=>x.start-y.start);
console.log(`${file.split(/[\\/]/).pop()}: ${factions.map((f,i)=>f+(human[i]?' (human)':'')).join(' v ')} | ${cfg.layout} ${n} | ${battles.length} battles shown of ${(a.battles||[]).length}`);
if(firstEvent>0)console.log(`(event log starts at minute ${Math.floor(firstEvent/60)}: losses before it are missing)`);
for(const b of battles){
 const R=14,c={x:b.x,y:b.y},inside=e=>dist(e,c)<=R;
 const L=losses.filter(e=>e.at>=b.start-5&&e.at<=b.end+5&&inside(e));
 console.log(`\n=== ${Math.floor(b.start/60)}:${String(Math.round(b.start%60)).padStart(2,'0')}-${Math.floor(b.end/60)}:${String(Math.round(b.end%60)).padStart(2,'0')} at (${Math.round(b.x)},${Math.round(b.y)}) height ${height(b.x,b.y)} | ${b.losses} lost, value ${b.value}`);
 for(const o of b.players){
  const home=starts[o],dh=home?Math.round(dist(home,c)):'?';
  const lost=L.filter(e=>e.owner===o),killed=L.filter(e=>e.attacker===o);
  const lv=lost.reduce((s,e)=>s+val(e.unitType),0),kv=killed.reduce((s,e)=>s+val(e.unitType),0);
  const byType=arr=>{const m={};for(const e of arr){const k=nm(e.unitType);m[k]=(m[k]||0)+1;}return Object.entries(m).sort((x,y)=>y[1]-x[1]).slice(0,6).map(([k,v])=>k+' '+v).join(', ');};
  // Commitment and arrival from the 5 s maneuver track: units of this side within R of the centre during the battle.
  let line='';
  if(track.length){const frames=track.filter(f=>f.t>=b.start-20&&f.t<=b.end),first={},army=new Set();
   for(const f of frames)for(const [ow,id,x,y,emb]of f.u){if(ow!==o||emb||!armed(types[id]))continue;army.add(id);if(first[id]==null&&dist({x,y},c)<=R)first[id]=f.t;}
   const arrivals=Object.values(first).sort((x,y)=>x-y),pre=frames[0]?.u.filter(u=>u[0]===o&&!u[4]&&armed(types[u[1]])).length||0;
   const spread=arrivals.length>1?Math.round(arrivals.at(-1)-arrivals[0]):0,waves=[];for(const t of arrivals){if(!waves.length||t-waves.at(-1).t>20)waves.push({t,n:0});waves.at(-1).n++;waves.at(-1).t=t;}
   const hs=[];for(const f of frames.slice(0,6))for(const [ow,id,x,y]of f.u)if(ow===o&&first[id]!=null)hs.push(height(x,y));
   line=` | committed ${arrivals.length}/${pre} armed (${pre?Math.round(arrivals.length/pre*100):0}%), arrived over ${spread}s in ${waves.length} wave(s) [${waves.map(w=>w.n).join('+')}], avg height ${hs.length?(hs.reduce((s,v)=>s+v,0)/hs.length).toFixed(1):'?'}`;}
  const snap=snapAt(b.start),towers=snap?.players?.[o]?.buildings?.filter(x=>['defense','hq'].includes(D.buildings[x.type]?.kind)&&dist(x,c)<=R+6).length??'?';
  console.log(` ${factions[o]}${human[o]?' (human)':''}: ${dh} tiles from home, towers/HQ near ${towers}${line}`);
  console.log(`   lost ${lost.length} (value ${Math.round(lv)}): ${byType(lost)||'-'}`);
  console.log(`   killed ${killed.length} (value ${Math.round(kv)}): ${byType(killed)||'-'}  -> exchange ${lv?(kv/lv).toFixed(2):kv?'inf':'-'}`);
  const killers={};for(const e of lost){const src=e.source;const t=src!=null&&types[src]?nm(types[src]):null;if(t)killers[t]=(killers[t]||0)+1;}
  if(Object.keys(killers).length)console.log(`   killed by: ${Object.entries(killers).sort((x,y)=>y[1]-x[1]).slice(0,5).map(([k,v])=>k+' '+v).join(', ')}`);
 }
}
