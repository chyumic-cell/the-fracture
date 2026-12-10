'use strict';
// Infernal Empire: buildings are summoned with no worker, within reach of a demon or an Infernal building, and form
// on their own; with every building lost a surviving demon can still summon. Other civilizations still need builders.
const assert=require('node:assert/strict'),D=require('../src/data.js'),{Game}=require('../src/simulation.js');
const g=new Game({size:64,seed:7,factions:['infernal','humans']});g.players.forEach(p=>{p.ai=false;p.explored.fill(1);p.visible.fill(1);});g.players[0].stock=[9999,9999,9999,9999];
const hq=g.entities.find(e=>e.owner===0&&g.def(e).kind==='hq'),house=D.factions.infernal.buildings.find(b=>b.kind==='house');
let r=g.build(house.id,0,hq.x+5,hq.y+2,[]);assert(r.ok,'summoned with no worker: '+r.reason);assert(r.building.summoning);
assert(!g.entities.some(u=>u.owner===0&&u.order?.kind==='build'),'no worker is sent to build it');
for(let i=0;i<400&&r.building.progress<1;i++)g.tick(.25);assert.equal(r.building.progress,1,'it forms on its own');assert(!r.building.summoning);
assert(!g.build(house.id,0,Math.min(60,hq.x+30),Math.min(60,hq.y+30),[]).ok,'too far from any demon or building');
for(const e of g.entities)if(e.owner===0&&e.kind==='building')e.hp=0;g.tick(.1);const imp=g.entities.find(e=>e.owner===0&&e.kind==='unit');
const r2=g.build(D.factions.infernal.buildings.find(b=>b.kind==='hq').id,0,imp.x+3,imp.y,[]);assert(r2.ok,'a surviving demon can still summon: '+r2.reason);
const h=new Game({size:64,seed:7,factions:['humans','infernal']});h.players[0].stock=[9999,9999,9999,9999];h.players.forEach(p=>{p.explored.fill(1);p.visible.fill(1);});const hh=h.entities.find(e=>e.owner===0&&h.def(e).kind==='hq');
assert(!h.build(D.factions.humans.buildings.find(b=>b.kind==='house').id,0,hh.x+5,hh.y+2,[]).ok,'other civilizations still need a builder');
console.log('PASS Infernal buildings are summoned without workers');
