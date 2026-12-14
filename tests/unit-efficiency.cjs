'use strict';
// Unit efficiency from qualitative-round analysis files: value killed vs value lost, per civilization and per unit
// type, counting field fights only (losses more than 25 tiles from every starting base, killed by a unit, not a
// tower). Separates "the units lose even trades" from "the AI made a bad choice" (which shows up elsewhere: never
// attacking, never finding the enemy, feeding troops in piecemeal).
//   node tests/unit-efficiency.cjs docs/qualitative/round-10 [docs/qualitative/round-11 ...]
const fs=require('fs'),path=require('path'),D=require('../src/data.js');
// Full cost of one unit, not only its price: resources (rarer ones weigh more), production time (a production
// building tied up: 2.5 value per second), population room (12 per slot), and a share of the tech it needs (its
// building and that building's prerequisites, doctrines, research and extensions, spread over 25 units). A brood order
// that hatches several units is split between them, so 30 cheap hatchlings and 10 Riflemen of the same total compare
// as equals. Draconian and dragon raising is the long production time of the bigger breeds.
const price=c=>c?c[0]+c[1]*1.5+c[2]*1.5+c[3]*3:0;
const techCost=(ids,seen=new Set())=>{let v=0;for(const id of ids||[]){if(!id||seen.has(id))continue;seen.add(id);const d=D.buildings[id]||D.research[id]||D.extensions?.[id];if(!d)continue;v+=price(d.cost)+(d.time||0)*2.5+techCost(d.requires,seen)+(d.building&&!D.buildings[id]?techCost([d.building],seen):0);}return v;};
const fullCache={};
const worth=t=>{if(fullCache[t]!=null)return fullCache[t];const u=D.units[t];if(!u)return price(D.buildings[t]?.cost);if(process.argv.includes('--plain'))return fullCache[t]=price(u.cost)/(u.brood||1);
 const brood=u.brood||1,tech=techCost([u.building,...(u.requires||[]),u.research,u.extension].filter(Boolean))/25;
 return fullCache[t]=(price(u.cost)+(u.time||0)*2.5)/brood+(u.pop||1)*12+tech/brood;};
const civ={},unit={};const bump=(m,k,f)=>{m[k]=m[k]||{killed:0,lost:0,kills:0,deaths:0,games:new Set()};f(m[k]);};
for(const dir of process.argv.slice(2).filter(a=>!a.startsWith('--')))for(const file of fs.readdirSync(dir).filter(f=>f.endsWith('.analysis.json'))){
 const a=JSON.parse(fs.readFileSync(path.join(dir,file),'utf8')),ev=a.events,factions=(a.currentConfiguration||a.initial.options).factions,tag=dir+file;
 const types={};for(const e of ev)if(e.type==='unitCreated'||e.type==='buildingStarted')types[e.id]=e.unitType;
 for(const [id,t] of Object.entries(a.trackTypes||{}))types[id]??=t;
 const homes={};for(const p of a.snapshots?.[0]?.players||[])if(p.buildings?.[0])homes[p.id]={x:p.buildings[0].x,y:p.buildings[0].y};for(const e of ev)if(e.type==='targetSelection')homes[e.owner]??=e.anchor;
 for(const e of ev){if(e.type!=='loss'||e.attacker==null||!D.units[e.unitType])continue;
  if(Object.values(homes).some(h=>Math.hypot(e.x-h.x,e.y-h.y)<25))continue;
  const kt=types[e.source];if(!kt||!D.units[kt])continue;// tower, trap or unknown killer
  if(D.units[e.unitType].worker)continue;
  const v=worth(e.unitType),win=factions[e.attacker],lose=factions[e.owner];if(!win||!lose)continue;
  bump(civ,win,s=>{s.killed+=v;s.kills++;s.games.add(tag);});bump(civ,lose,s=>{s.lost+=v;s.deaths++;s.games.add(tag);});
  bump(unit,kt,s=>{s.killed+=v;s.kills++;});bump(unit,e.unitType,s=>{s.lost+=v;s.deaths++;});}
}
const ratio=s=>s.lost?s.killed/s.lost:s.killed?99:0;
console.log('Civilization  field exchange (value killed / value lost), kills, deaths, games');
for(const [k,s] of Object.entries(civ).sort((a,b)=>ratio(b[1])-ratio(a[1])))console.log(' ',k.padEnd(11),ratio(s).toFixed(2).padStart(5),String(s.kills).padStart(5),String(s.deaths).padStart(5),s.games.size);
if(process.argv.includes('--costs'))for(const k of Object.keys(unit).sort())console.log('  full cost',D.units[k].name.padEnd(28),Math.round(worth(k)),'(price',Math.round(price(D.units[k].cost)/(D.units[k].brood||1))+')');
console.log('\nUnit types with at least 8 deaths or kills, worst exchange first');
for(const [k,s] of Object.entries(unit).filter(([,s])=>s.kills+s.deaths>=8).sort((a,b)=>ratio(a[1])-ratio(b[1])))console.log(' ',(D.units[k].name+' ('+k.split('_')[0]+', '+D.units[k].role+')').padEnd(46),ratio(s).toFixed(2).padStart(5),'killed',String(s.kills).padStart(4),'died',String(s.deaths).padStart(4));
