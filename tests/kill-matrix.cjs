// Who killed whom, judged against the counter system. Reads qualitative-round analysis files.
//   node tests/kill-matrix.cjs docs/qualitative/round-12 [more dirs] [--civ wizards] [--pairs 30]
// Every kill of a unit is scored with the game's own damage multiplier (src/combat.js) for that killer and victim:
//   counter   multiplier >= 1.15  the killer is built to beat this target, so a lopsided result is intended
//   even      0.85 - 1.15
//   against   multiplier <  0.85  the killer is at a disadvantage and still won
// A unit that wins mostly through its counters is doing its job. A unit that keeps winning "against" fights
// (or keeps dying to attackers it should beat) points at numbers that are off, not at the counter design.
// Values are resource prices (Ore 1, Oil and Aetherite 1.5, Rift 3) per body; brood units count per hatchling.
'use strict';
const fs=require('fs'),path=require('path');
const D=require('../src/data.js'),C=require('../src/combat.js');
const args=process.argv.slice(2),flag=(n,d)=>{const i=args.indexOf(n);return i<0?d:args[i+1];};
const civFilter=flag('--civ',null),pairLimit=+flag('--pairs',25);
const dirs=args.filter((a,i)=>!a.startsWith('--')&&!['--civ','--pairs'].includes(args[i-1]));
const price=d=>d?((d.cost[0]||0)+1.5*(d.cost[1]||0)+1.5*(d.cost[2]||0)+3*(d.cost[3]||0))/(d.brood||1):0;
const cls=m=>m>=1.15?'counter':m<.85?'against':'even';
const byKiller={},byVictim={},pairs={};let total=0,known=0;
const bucket=(o,k)=>o[k]||(o[k]={counter:[0,0],even:[0,0],against:[0,0],civ:''});
for(const dir of dirs)for(const file of fs.readdirSync(dir).filter(f=>f.endsWith('.analysis.json'))){
 const a=JSON.parse(fs.readFileSync(path.join(dir,file),'utf8')),types=new Map(Object.entries(a.trackTypes||{}).map(([k,v])=>[+k,v]));
 for(const e of a.events){if(e.id!=null&&(e.unitType||e.buildingType))types.set(e.id,e.unitType||e.buildingType);}
 for(const e of a.events){if(e.type!=='loss'||!e.unitType||!D.units[e.unitType])continue;const victim=D.units[e.unitType];if(victim.worker)continue;total++;
  const kt=types.get(e.source),killer=kt&&(D.units[kt]||D.buildings[kt]);if(!killer)continue;known++;
  const m=C.multiplier(killer,victim),c=cls(m),value=price(victim),kName=killer.name+(D.buildings[kt]?' (building)':''),vName=victim.name;
  const kc=kt.split('_')[0],vc=e.unitType.split('_')[0];if(civFilter&&kc!==civFilter&&vc!==civFilter)continue;
  const K=bucket(byKiller,kName);K.civ=kc;K[c][0]++;K[c][1]+=value;
  const V=bucket(byVictim,vName);V.civ=vc;V[c][0]++;V[c][1]+=value;
  const pk=kName+' > '+vName,P=pairs[pk]||(pairs[pk]={n:0,value:0,m,kc,vc});P.n++;P.value+=value;}
}
const fmt=b=>['counter','even','against'].map(k=>String(b[k][0]).padStart(4)).join(' ');
console.log(`Unit kills with a known killer: ${known} of ${total} (starting units and some building kills are not traceable)\n`);
console.log('KILLERS: kills by matchup   counter even against   share won against the odds');
for(const [n,b]of Object.entries(byKiller).map(([n,b])=>[n,b]).filter(([,b])=>b.counter[0]+b.even[0]+b.against[0]>=6).sort((x,y)=>(y[1].against[0]+y[1].even[0])-(x[1].against[0]+x[1].even[0]))){
 const all=b.counter[0]+b.even[0]+b.against[0];console.log(`  ${(n+' ('+b.civ+')').padEnd(44)} ${fmt(b)}   ${Math.round(b.against[0]/all*100)}% against, ${Math.round(b.counter[0]/all*100)}% counter`);}
console.log('\nVICTIMS: deaths by the attacker\'s matchup   counter even against   share lost to attackers it should beat');
for(const [n,b]of Object.entries(byVictim).filter(([,b])=>b.counter[0]+b.even[0]+b.against[0]>=6).sort((x,y)=>y[1].against[0]-x[1].against[0])){
 const all=b.counter[0]+b.even[0]+b.against[0];console.log(`  ${(n+' ('+b.civ+')').padEnd(44)} ${fmt(b)}   ${Math.round(b.against[0]/all*100)}% to disadvantaged attackers`);}
console.log(`\nTOP PAIRS (killer > victim, multiplier, matchup)`);
for(const [k,P]of Object.entries(pairs).sort((a,b)=>b[1].value-a[1].value).slice(0,pairLimit))console.log(`  ${k.padEnd(60)} x${P.n.toString().padEnd(4)} value ${Math.round(P.value).toString().padStart(5)}  mult ${P.m.toFixed(2)} ${cls(P.m)}`);
