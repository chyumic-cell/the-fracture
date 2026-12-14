'use strict';
// Broods: Insects and Symbiotes hatch some soldiers several at a time (2, 3 or 5). Each body has 1/n of
// the health, damage and population; one order costs the same as one soldier elsewhere. Population is
// pooled across every brood type and rounded up.
const assert=require('node:assert/strict'),D=require('../src/data.js'),{Game}=require('../src/simulation.js');
let checks=0;const test=(name,fn)=>{fn();checks++;console.log('PASS '+name);};
function arena(fid){const g=new Game({size:48,seed:3,factions:[fid,'humans']});g.players.forEach(p=>{p.ai=false;});g.entities=g.entities.filter(e=>e.kind!=='unit');g.map.forEach(t=>{t.water=false;t.height=0;});g.rebuildNav();g.players.forEach(p=>{p.explored.fill(1);p.visible.fill(1);});return g;}
const BROODS={insects:{'Soldier Ant':5,'Acid Spitter':3,'Warrior Lancer':2},symbiotes:{'Talon':2,'Spore Dart':3,'Listener':2}};
const unit=(f,n)=>D.factions[f].units.find(x=>x.name===n);
function hatch(g,f,n){const u=unit(f,n),b=g.entities.find(e=>e.type===u.building&&e.owner===0)||g.spawnBuilding(u.building,0,20,20,true);g.players[0].stock=[9999,9999,9999,9999];
 for(const r of u.requires||[])if(D.buildings[r]&&!g.entities.some(e=>e.type===r))g.spawnBuilding(r,0,30,30,true);if(u.research&&!g.players[0].tech.includes(u.research))g.players[0].tech.push(u.research);
 const r=g.queue(b.id,u.id);assert(r.ok,n+': '+r.reason);for(let i=0;i<600&&b.queue.length;i++)g.tick(.25);return g.entities.filter(e=>e.type===u.id&&e.owner===0&&e.hp>0);}
test('Exactly these soldiers hatch in broods, of varied sizes',()=>{
 const found=Object.values(D.units).filter(u=>u.brood>1).map(u=>u.faction+':'+u.name+':'+u.brood).sort();
 assert.deepEqual(found,Object.entries(BROODS).flatMap(([f,ns])=>Object.entries(ns).map(([n,k])=>f+':'+n+':'+k)).sort());
 for(const [f,ns] of Object.entries(BROODS))for(const [n,k] of Object.entries(ns)){const u=unit(f,n);assert(Math.abs(u.pop*k-(u.pop*k|0||1))<1e-9||Math.abs(u.pop*k-Math.round(u.pop*k))<1e-9);assert(u.hp<=120,n+' bodies must be fragile');}});
test('One order hatches the whole brood; a queued brood reserves its population',()=>{
 for(const [f,ns] of Object.entries(BROODS))for(const [n,k] of Object.entries(ns)){const g=arena(f),pop=g.population(0),born=hatch(g,f,n),per=Math.round(unit(f,n).pop*k);
  assert.equal(born.length,k,n+' hatched '+born.length);assert.equal(g.population(0),pop+per,n+' brood counts as '+per+' population');}});
test('Population is pooled across brood types and rounded up',()=>{
 const lancer=unit('insects','Warrior Lancer');assert(Math.abs(lancer.pop*2-2)<1e-9,'a 2-population soldier stays 2 population per brood');
 const g=arena('insects'),pop=g.population(0),ants=hatch(g,'insects','Soldier Ant'),spit=hatch(g,'insects','Acid Spitter');assert.equal(g.population(0),pop+2);
 ants[0].hp=0;g.tick(.1);assert.equal(g.population(0),pop+2,'one fallen body frees no room');
 spit[0].hp=0;spit[1].hp=0;ants[1].hp=0;ants[2].hp=0;g.tick(.1);assert.equal(g.population(0),pop+1,'3/5 of ants and 2/3 of spitters fallen free one population');});
test('Small blows still pierce armor, and kills of small bodies pay a fraction',()=>{
 const g=arena('insects'),ant=g.spawnUnit('insects_u2',0,20,20),tank=g.spawnUnit(D.factions.humans.units.find(u=>u.armor>=3).id,1,21,20);const hp=tank.hp;g.damage(tank,6,ant);assert(hp-tank.hp>3,'armor counted as one creature: '+(hp-tank.hp));
 const r=arena('reptilians'),rep=r.spawnUnit(D.factions.reptilians.units.find(u=>!u.worker&&u.damage>0).id,0,20,20),bug=r.spawnUnit('insects_u2',1,21,20);r.players[0].special=0;r.damage(bug,9999,rep);assert(r.players[0].special>0&&r.players[0].special<.5,'a fifth of a Captive: '+r.players[0].special);});
console.log('TOTAL '+checks+' brood checks passed');
