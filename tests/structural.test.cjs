'use strict';
// Structural civilization rules: Dragon hoard population, Primate tribe size, Myth Offerings creatures, Elder race
// workers, Reptilian armed structures.
const assert=require('node:assert/strict'),D=require('../src/data.js'),{Game}=require('../src/simulation.js');
const game=f=>{const g=new Game({size:48,seed:3,factions:[f,'humans']});g.players.forEach(p=>{p.ai=false;p.explored.fill(1);p.visible.fill(1);});return g;};
{const g=game('dragons'),p=g.players[0];assert(!D.factions.dragons.buildings.some(b=>b.kind==='house'),'dragons have no houses');const c0=g.capacity(0);p.stock[0]+=600;assert.equal(g.capacity(0),c0+20,'600 Ore in the hoard houses 20 more');p.stock[0]=0;assert(g.capacity(0)<c0,'spending the hoard shrinks the population');}
{const g=game('primates'),p=g.players[0];assert(!D.factions.primates.buildings.some(b=>b.kind==='house'),'primates have no houses');const c0=g.capacity(0);g.spawnBuilding(D.factions.primates.buildings.find(b=>b.kind==='inf').id,0,20,20,true);assert.equal(g.capacity(0),c0+8,'a war hall adds 8');p.renownEarned=10;assert.equal(g.capacity(0),c0+18,'Renown earned adds one each');}
{const g=game('myth'),p=g.players[0];const u=D.factions.myth.units.find(x=>x.name==='Sacred Minotaur');assert(u&&u.special>0&&u.modelOf,'Offerings creature with a borrowed model');const host=g.spawnBuilding(u.building,0,20,20,true);p.stock=[999,999,999,999];p.special=0;assert(!g.queue(host.id,u.id).ok,'needs Offerings');p.special=50;assert(g.queue(host.id,u.id).ok,'paid with Offerings');assert.equal(p.special,50-u.special);}
{const g=game('elders');const m=D.factions.elders.units.find(x=>x.name==='Dwarf Miner');assert(m?.workBonus&&m.worker,'race worker');const w=g.spawnUnit(m.id,0,20,20),gob=g.spawnUnit(D.factions.elders.units.find(x=>x.name==='Goblin Worker').id,0,21,20);
 const node=g.entities.find(e=>e.kind==='resource'&&e.resource===0)||{resource:0};assert(g.civilEconomy(w,node).rate>g.civilEconomy(gob,node).rate,'dwarves mine Ore faster');}
assert(D.factions.reptilians.buildings.filter(b=>!['defense','hq','wall','trap','deepMine'].includes(b.kind)).every(b=>b.armed),'every Reptilian structure is armed');
console.log('PASS structural civilization rules');
