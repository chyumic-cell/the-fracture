'use strict';
// Reads a qualitative round directory and prints one play-by-play digest per game: every two minutes each
// side's bank, population, army by role, new buildings, research count and current plan, then the biggest
// battles and the harness's behaviour measures (stalls, idle factories, banked money, deaths by place).
//   node tests/qualitative-digest.cjs docs/qualitative/round-01 [--every 120]
const fs=require('fs'),path=require('path'),D=require('../src/data.js');
const dir=process.argv[2],every=Number(process.argv[process.argv.indexOf('--every')+1])||120;
const nm=t=>(D.units[t]||D.buildings[t]||D.research[t])?.name||t,role=t=>D.units[t]?.role||'other';
for(const file of fs.readdirSync(dir).filter(f=>/^game-\d+\.analysis\.json$/.test(f)).sort((a,b)=>parseInt(a.slice(5))-parseInt(b.slice(5)))){
 const a=JSON.parse(fs.readFileSync(path.join(dir,file),'utf8')),spec=a.currentConfiguration,res=JSON.parse(fs.readFileSync(path.join(dir,file.replace('analysis','result')),'utf8'));
 console.log(`\n######## ${file}: ${spec.factions.map(f=>D.factions[f].name).join(' v ')} | ${spec.layout} ${spec.size} res x${spec.resourceAmount} deposits ${spec.startingResources?'on':'off'} settlements ${spec.settlements?'on':'off'} placement ${spec.resourcePlacement}`);
 console.log(`result: ${res.winner==null?'time limit':D.factions[res.factions[res.winner]].name+' wins'} at ${Math.round(res.seconds/60)} min, values ${res.values}${res.early?' (early stop)':''}`);
 for(const o of spec.factions.map((_,i)=>i)){const prev={};let last=-1e9;console.log(`--- ${D.factions[spec.factions[o]].name} (player ${o})`);
  for(const s of a.snapshots){if(s.at-last<every&&s!==a.snapshots.at(-1))continue;last=s.at;const p=s.players[o];if(!p)continue;
   const bt={};for(const b of p.buildings)bt[nm(b.type)]=(bt[nm(b.type)]||0)+1;const added=Object.entries(bt).filter(([k,v])=>v>(prev[k]||0)).map(([k,v])=>`${k}+${v-(prev[k]||0)}`);for(const k of Object.keys(prev))delete prev[k];Object.assign(prev,bt);
   const ar={};for(const [t,n] of Object.entries(p.army||{}))ar[role(t)]=(ar[role(t)]||0)+n;
   console.log(`${String(Math.round(s.at/60)).padStart(3)}m bank ${p.stock.map(Math.round).join('/')} pop ${Math.round(p.population)}/${Math.round(p.capacity)} ${Object.entries(ar).map(([k,v])=>k+':'+v).join(' ')} | tech ${p.tech.length} | ${(p.plan||'').slice(0,60)}${added.length?' | +'+added.join(', '):''}${p.defeatedAt!=null?' | DEFEATED':''}`);}
  const pl=res.play?.[o];if(pl)console.log(`measures: peakArmy ${pl.peakArmy} research ${pl.research} powers ${pl.powers} stalls ${pl.stalls} (${pl.stallTime}s) workerIdle ${pl.workerIdlePct}% armyIdle ${pl.armyIdlePct}% bankAvg ${pl.bankAvg} cappedTime ${pl.cappedTime}s idleFactory ${pl.idleFactoryTime}s walls ${pl.walls} towers ${pl.towers} markets ${pl.markets} deaths ${JSON.stringify(pl.deaths)} kills ${pl.kills} milestones ${JSON.stringify(pl.milestones)}`);}
 const big=(a.battles||[]).sort((x,y)=>y.value-x.value).slice(0,5);if(big.length)console.log('biggest battles: '+big.map(b=>`${Math.round(b.start/60)}m ${b.losses} lost @${Math.round(b.x)},${Math.round(b.y)}`).join('; '));
}
