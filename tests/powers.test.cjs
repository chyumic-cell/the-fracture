'use strict';
// Powers: nothing is usable from the start. Every power (patron, signature and building powers) must be
// researched; each civilization has its own signature power with a long recharge and a resource cost.
const assert=require('node:assert/strict'),D=require('../src/data.js'),{Game}=require('../src/simulation.js');
let checks=0;const test=(name,fn)=>{fn();checks++;console.log('PASS '+name);};
function arena(fid){const g=new Game({size:64,seed:9,factions:[fid,'humans']});g.players.forEach(p=>{p.ai=false;});g.entities=g.entities.filter(e=>e.kind!=='unit');g.map.forEach(t=>{t.water=false;t.height=0;});g.rebuildNav();g.players.forEach(p=>{p.explored.fill(1);p.visible.fill(1);});return g;}
const rifle=()=>D.factions.humans.units.find(u=>u.name==='Rifleman').id;
test('Every power in the game requires a research of its own',()=>{
 for(const f of Object.values(D.factions))for(const b of f.buildings)for(const p of b.powers||[]){const r=D.research[p.requires];assert(r,f.id+' '+p.name+' has no research');assert.equal(r.kind,'power',p.name);assert(f.research.includes(r),p.name+' research belongs to '+f.id);
  if(p.patron)assert(r.requires.some(x=>D.research[x]?.kind==='patron'),p.name+' needs its patron first');}});
test('No power is available at the start of a match',()=>{
 for(const fid of Object.keys(D.factions)){const g=new Game({size:64,seed:2,factions:[fid,'humans']});for(const b of g.entities.filter(e=>e.kind==='building'&&e.owner===0))assert.equal(g.powerInfo(b).length,0,fid+' '+g.def(b).name+' offers a power before research');}});
test('Each civilization has its own researched signature power, and each one works',()=>{
 const names=new Set();for(const fid of Object.keys(D.factions)){const r=D.research[fid+'_signature'];assert(r,fid+' signature');names.add(r.name);
  const g=arena(fid),host=g.spawnBuilding(r.building,0,20,20,true),p=g.players[0];p.stock=[5000,5000,5000,5000];
  assert(!g.powerInfo(host).some(x=>x.key==='signature'),'hidden before research');p.tech.push(r.id);assert(g.powerInfo(host).some(x=>x.key==='signature'));
  for(let k=0;k<6;k++){g.spawnUnit(rifle(),1,40+k*.3,40);const own=D.factions[fid].units.find(u=>!u.worker&&u.damage>0);const m=g.spawnUnit(own.id,0,39+k*.3,39);m.hitAt=g.time;}
  for(const b of g.entities.filter(e=>e.kind==='building'&&e.owner===0&&g.def(e).armed))b.hp=b.hp;
  const before=JSON.stringify([g.entities.map(e=>[e.id,Math.round(e.hp)]),p.stock,p.buffUntil,p.gridUntil,p.rushUntil,p.revealUntil,(g.tempFields||[]).length,(g.civTimers||[]).length]);
  const res=g.usePower(host.id,'signature',{x:40,y:40});assert(res.ok,fid+': '+res.reason);for(let i=0;i<30;i++)g.tick(.2);
  assert.notEqual(JSON.stringify([g.entities.map(e=>[e.id,Math.round(e.hp)]),p.stock,p.buffUntil,p.gridUntil,p.rushUntil,p.revealUntil,(g.tempFields||[]).length,(g.civTimers||[]).length]),before,fid+' signature changed nothing');
  const again=g.usePower(host.id,'signature',{x:40,y:40});assert(!again.ok&&/Recharging/.test(again.reason),fid+' recharges');}
 assert.equal(names.size,12,'twelve different signature powers');});
test('The ballistic missile shows a warning marker and lands after a delay',()=>{
 const g=arena('humans'),r=D.research.humans_signature,host=g.spawnBuilding(r.building,0,20,20,true);g.players[0].tech.push(r.id);g.players[0].stock=[999,999,999,999];
 const foe=g.spawnUnit(D.factions.machines.units.find(u=>u.damage>0&&!u.worker).id,1,40,40);const hp=foe.hp;
 assert(g.usePower(host.id,'signature',{x:40,y:40}).ok);assert(g.effects.some(e=>e.kind==='target'),'target marker');while(g.time<2)g.tick(.15);assert.equal(foe.hp,hp,'not yet');
 while(g.time<5.5)g.tick(.15);assert(foe.hp<hp,'impact: '+JSON.stringify({hp:foe.hp,was:hp,t:g.time,timers:g.civTimers,winner:g.winner,ent:!!g.entity(foe.id)}));});
test('Call Lightning strikes several bolts over time',()=>{
 const g=arena('wizards'),r=D.research.wizards_signature,host=g.spawnBuilding(r.building,0,20,20,true);g.players[0].tech.push(r.id);g.players[0].stock=[999,999,999,999];
 assert(g.usePower(host.id,'signature',{x:40,y:40}).ok);let bolts=0;for(let i=0;i<20;i++){g.tick(.2);bolts+=g.effects.filter(e=>e.kind==='bolt'&&e.time>e.max-.21).length;}assert(bolts>=5,'bolts seen: '+bolts);});
console.log('TOTAL '+checks+' power checks passed');
