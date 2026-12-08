'use strict';
const assert=require('node:assert/strict'),D=require('../src/data.js'),{Game}=require('../src/simulation.js');
for(const layout of ['labyrinth','narrows','rivers','small-islands','mountain-passes'])for(const size of [100,200,300,400,500,600,700]){
 const g=new Game({layout,size,seed:42,factions:['humans','machines']});g.entities=g.entities.filter(e=>e.kind!=='unit');g.rebuildNav();const p=g.players[0];p.explored.fill(1);p.visible.fill(1);p.stock=[1e9,1e9,1e9,1e9];p.tech=D.factions.humans.research.map(r=>r.id);
 const nodes=g.entities.filter(e=>e.kind==='resource');assert(nodes.length,layout+size);
 for(const n of nodes){const d=D.factions.humans.buildings.find(d=>d.kind==='extractor'&&d.resource===D.resources[n.resource]);assert.equal(g.placement(d.id,0,n.x,n.y,true),null,layout+' '+size+' '+JSON.stringify(n));const b=g.spawnBuilding(d.id,0,n.x,n.y,true);assert.equal(g.collectorDeposit(b)?.id,n.id);g.navVersion++;}
 console.log('PASS collector sites '+layout+' '+size+' ('+nodes.length+' deposits)');
}
const g=new Game({size:100,seed:42});const n=g.entities.find(e=>e.kind==='resource'),d=D.factions.humans.buildings.find(d=>d.kind==='extractor'&&d.resource===D.resources[n.resource]),b=g.spawnBuilding(d.id,0,n.x,n.y,true);n.amount=0;assert.equal(g.collectorDeposit(b).amount,0);const restored=Game.restore(g.serialize());assert.equal(restored.collectorDeposit(restored.entity(b.id)).amount,0);console.log('PASS exhausted deposit association and save/load');
