const assert=require('node:assert/strict'),D=require('../src/data.js'),{Game,dist}=require('../src/simulation.js');
// Every deposit is mined through its own collector: workers stand at the collector's edge, never
// inside its footprint, and within tool reach of that working edge.
let samples=0;
for(const seed of [42,48122,213301])for(let resource=0;resource<4;resource++){
 const g=new Game({factions:['humans','insects'],size:64,seed});g.players.forEach(p=>p.ai=false);
 const h=g.starts[0],workers=g.entities.filter(e=>e.owner===0&&e.kind==='unit'),t=g.entities.filter(e=>e.kind==='resource'&&e.resource===resource).sort((a,b)=>dist(a,h)-dist(b,h))[0];
 const d=D.factions.humans.buildings.find(b=>b.kind==='extractor'&&b.resource===D.resources[resource]),site=g.collectorSite(d.id,0,t.x,t.y,true);assert(site&&!g.placement(d.id,0,site.x,site.y,true),`No room for the ${d.name} on its deposit: seed ${seed}`);
 const c=g.spawnBuilding(d.id,0,site.x,site.y,true);g.rebuildNav();g.updateVision();
 g.order(workers.map(u=>u.id),{kind:'gather',target:t.id});let worked=new Set();
 for(let i=0;i<1000;i++){g.tick(.1);for(const u of workers)if(u.action==='gather'||u.action==='gatherOil'){const deposit=g.entity(u.order.target);assert.equal(deposit.id,t.id);assert(dist(u,deposit)<g.nodeReach(deposit)+.05,'Worker gathers outside tool reach');assert(Math.max(Math.abs(u.x-c.x),Math.abs(u.y-c.y))>c.size*.5,'Worker stands inside the collector');worked.add(u.id);samples++;}}
 assert(worked.size>=Game.NODE_WORKERS,`Crowded deposit failed: seed ${seed}, resource ${resource}, workers ${worked.size}`);assert(g.players[0].gathered[resource]>24,`No deliveries for ${seed} / ${resource}`);
}
console.log('PASS 12 crowded-deposit scenarios: workers at the collector edge, all four resources, deliveries; '+samples+' working samples');
