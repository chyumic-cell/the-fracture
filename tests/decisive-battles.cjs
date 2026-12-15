'use strict';
// Decisive battles across many analysed games: lopsided (exchange >= 3) and large (value >= 1200). Each gets cause
// tags from the record, so tactics worth keeping can be told from wins handed over by the loser's faults:
//   econ-raid      most of the loser's losses were workers/buildings
//   army-away      ...while the loser's army stood far off (fighting elsewhere: a legitimate diversion)
//   army-idle      ...while the loser's army stood near home but did not come (a fault to fix)
//   unanswerable   most loser losses came from units the loser could not target (air/naval) - no answer built
//   outnumbered    winner committed at least twice the armed units
//   piecemeal      loser arrived in 3+ waves, winner in at most 2
//   towers         winner fought beside its own towers/HQ
//   high-ground    winner stood at least 1 level higher
//   outranged      winner's killers had at least 2 more range than the loser's units
//   no-response    loser killed nothing at all
//   node tests/decisive-battles.cjs <dir-or-file>... [--examples 3]
const fs=require('fs'),path=require('path'),D=require('../src/data.js');
const files=[];for(const p of process.argv.slice(2).filter(a=>!a.startsWith('--')&&!/^\d+$/.test(a))){if(fs.statSync(p).isDirectory()){for(const f of fs.readdirSync(p))if(/analysis\.json$/.test(f))files.push(path.join(p,f));}else files.push(p);}
const exN=Number(process.argv[process.argv.indexOf('--examples')+1])||3;
const val=t=>{const d=D.units[t]||D.buildings[t];return d?.cost?d.cost.reduce((s,v,i)=>s+v*[1,1.5,1.5,3][i],0):0;};
const armed=t=>{const d=D.units[t];return d&&d.damage>0&&!d.worker&&!d.transport;},econ=t=>!!D.buildings[t]||!!D.units[t]?.worker;
const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y),tags={},examples={},rows=[];
for(const file of files){let a;try{a=JSON.parse(fs.readFileSync(file,'utf8'));}catch(e){continue;}
 const cfg=a.currentConfiguration||{},fac=cfg.factions||[],n=a.initial?.terrain?.size||cfg.size,cells=a.initial?.terrainCells||[],starts=a.initial?.starts||[];
 if((a.initial?.players||[]).some(p=>p.ai===false))continue; // AI-only games
 const h=(x,y)=>cells[Math.floor(y)*n+Math.floor(x)]?.[0]||0,track=a.track||[],types=a.trackTypes||{},losses=(a.events||[]).filter(e=>e.type==='loss'),t0=(a.events||[])[0]?.at||0;
 for(const b of a.battles||[]){if(b.value<1200||b.start<t0||b.players.length<2)continue;const c={x:b.x,y:b.y},R=14;
  const L=losses.filter(e=>e.at>=b.start-5&&e.at<=b.end+5&&dist(e,c)<=R);const side={};
  for(const o of b.players){const lost=L.filter(e=>e.owner===o),kills=L.filter(e=>e.attacker===o);side[o]={lv:lost.reduce((s,e)=>s+val(e.unitType),0),kv:kills.reduce((s,e)=>s+val(e.unitType),0),lost,kills};}
  const order=b.players.slice().sort((x,y)=>(side[y].kv-side[y].lv)-(side[x].kv-side[x].lv)),W=order[0],Lo=order.at(-1),w=side[W],l=side[Lo];
  if(!l.lv||w.kv<l.lv*.5||(w.lv?w.kv/w.lv:99)<3)continue;
  const frames=track.filter(f=>f.t>=b.start-20&&f.t<=b.end),info=o=>{const first={},all=[];let pre=null;for(const f of frames){if(!pre)pre=f;for(const [ow,id,x,y,emb]of f.u){if(ow!==o||emb||!armed(types[id]))continue;if(f===pre)all.push({x,y});if(first[id]==null&&dist({x,y},c)<=R)first[id]=f.t;}}
   const arr=Object.values(first).sort((x,y)=>x-y);let waves=0,last=-99;for(const t of arr){if(t-last>20)waves++;last=t;}const cen=all.length?{x:all.reduce((s,q)=>s+q.x,0)/all.length,y:all.reduce((s,q)=>s+q.y,0)/all.length}:null;
   const hs=[];for(const f of frames.slice(0,6))for(const [ow,id,x,y]of f.u)if(ow===o&&first[id]!=null)hs.push(h(x,y));return {n:arr.length,total:all.length,waves,cen,h:hs.length?hs.reduce((s,v)=>s+v,0)/hs.length:null};};
  const iw=info(W),il=info(Lo),T=[];
  const econShare=l.lost.filter(e=>econ(e.unitType)).reduce((s,e)=>s+val(e.unitType),0)/l.lv;
  if(econShare>.7){T.push('econ-raid');if(il.total>=6&&il.n<=2){const home=starts[Lo];if(il.cen&&home&&dist(il.cen,home)<30&&dist(c,home)<30)T.push('army-idle');else T.push('army-away');}}
  const srcType=e=>types[e.source],unans=l.lost.filter(e=>{const k=D.units[srcType(e)];return k&&(k.air||k.naval)&&!b.players.some(()=>false);}).length;
  if(l.lost.length&&unans/l.lost.length>.6&&!l.kills.some(e=>{const d=D.units[e.unitType];return d&&(d.air||d.naval);}))T.push('unanswerable');
  if(iw.n>=Math.max(4,il.n*2))T.push('outnumbered');
  if(il.waves>=3&&iw.waves<=2)T.push('piecemeal');
  const snap=(a.snapshots||[]).filter(s=>s.at<=b.start+1).at(-1);if(snap?.players?.[W]?.buildings?.some(x=>['defense','hq'].includes(D.buildings[x.type]?.kind)&&dist(x,c)<=R+4))T.push('towers');
  if(iw.h!=null&&il.h!=null&&iw.h-il.h>=1)T.push('high-ground');
  const rng=arr=>{const r=arr.map(t=>D.units[t]?.range).filter(Number.isFinite);return r.length?r.reduce((s,v)=>s+v,0)/r.length:null;},kr=rng(l.lost.map(srcType)),lr=rng(l.lost.map(e=>e.unitType).filter(armed));if(kr!=null&&lr!=null&&kr-lr>=2)T.push('outranged');
  if(!l.kv)T.push('no-response');
  if(!T.length)T.push('other');
  const row={file:file.split(/[\\/]/).slice(-2).join('/'),at:Math.floor(b.start/60),x:Math.round(b.x),y:Math.round(b.y),winner:fac[W],loser:fac[Lo],value:b.value,exch:w.lv?+(w.kv/w.lv).toFixed(1):'inf',wN:iw.n+'/'+iw.total,lN:il.n+'/'+il.total,lWaves:il.waves,tags:T,lostTop:Object.entries(l.lost.reduce((m,e)=>{const k=(D.units[e.unitType]||D.buildings[e.unitType])?.name||e.unitType;m[k]=(m[k]||0)+1;return m;},{})).sort((x,y)=>y[1]-x[1]).slice(0,3).map(([k,v])=>k+' '+v).join(', ')};
  rows.push(row);for(const t of T){tags[t]=(tags[t]||0)+1;(examples[t]||=[]).push(row);}}}
console.log(`${files.length} files, ${rows.length} decisive AI-v-AI battles (value >= 1200, exchange >= 3)`);
console.log('cause tags:',Object.entries(tags).sort((x,y)=>y[1]-x[1]).map(([k,v])=>k+' '+v).join(', '));
const byWin={},byLose={};for(const r of rows){byWin[r.winner]=(byWin[r.winner]||0)+1;byLose[r.loser]=(byLose[r.loser]||0)+1;}
console.log('decisive wins by civ:',JSON.stringify(byWin));console.log('decisive losses by civ:',JSON.stringify(byLose));
for(const [t,list]of Object.entries(examples).sort((x,y)=>y[1].length-x[1].length)){console.log(`\n-- ${t} (${list.length})`);for(const r of list.sort((x,y)=>y.value-x.value).slice(0,exN))console.log(`  ${r.file} ${r.at}m (${r.x},${r.y}) ${r.winner} beat ${r.loser} value ${r.value} exch ${r.exch} committed W ${r.wN} L ${r.lN} waves ${r.lWaves} [${r.tags.join(' ')}] lost: ${r.lostTop}`);}
