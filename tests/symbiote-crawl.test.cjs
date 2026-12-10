'use strict';
// Symbiote buildings uproot, crawl along a path, take root where they stop, and do not produce while moving.
const assert=require('node:assert/strict'),D=require('../src/data.js'),{Game}=require('../src/simulation.js');
const g=new Game({size:64,seed:9,factions:['symbiotes','humans']});g.players.forEach(p=>{p.ai=false;p.explored.fill(1);p.visible.fill(1);});g.map.forEach(t=>{t.water=false;t.height=0;});g.rebuildNav();g.players[0].stock=[9999,9999,9999,9999];
const prod=D.factions.symbiotes.buildings.find(b=>b.kind==='inf'),b=g.spawnBuilding(prod.id,0,30,30,true);g.rebuildNav();
assert(!g.canUproot(g.entities.find(e=>e.owner===0&&g.def(e).kind==='hq')),'the headquarters stays put');
const u=D.factions.symbiotes.units.find(x=>x.building===prod.id);g.queue(b.id,u.id);const q0=b.queue[0].remaining;
assert(g.crawlTo(b.id,40,32).ok);assert(b.crawling);for(let i=0;i<20;i++)g.tick(.25);assert.equal(b.queue[0]?.remaining,q0,'no production while crawling');
for(let i=0;i<200&&b.crawling;i++)g.tick(.25);assert(!b.crawling,'it takes root where it stops');assert(Math.hypot(b.x-40,b.y-32)<1.5,'it crawled to the destination: '+b.x.toFixed(1)+','+b.y.toFixed(1));
const h=new Game({size:48,seed:9,factions:['humans','symbiotes']});const hb=h.spawnBuilding('humans_b2',0,20,20,true);assert(!h.canUproot(hb),'other civilizations cannot uproot');
console.log('PASS Symbiote buildings uproot, crawl and take root');
