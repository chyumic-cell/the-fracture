'use strict';
// Market rules: prices move without hard caps, a player keeps at most ten market merchants,
// and trade pays on straight-line distance, growing faster than the distance itself.
const assert=require('node:assert/strict'),{Game}=require('../src/simulation.js');
let count=0;function test(name,fn){fn();count++;console.log('PASS '+name);}
const game=()=>new Game({size:64,seed:3,factions:['humans','humans']});

test('Trade income uses straight-line distance and far routes earn more per minute',()=>{
 const g=game(),o={x:0,y:0},income=d=>g.tradeIncome(o,{x:d,y:0});
 assert.equal(income(20),30);assert.equal(g.tradeIncome({x:0,y:0},{x:12,y:16}),income(20),'only the straight-line distance counts');
 for(const [near,far] of [[10,20],[20,40],[15,60]]){assert(income(far)/far>income(near)/near*1.3,'credits per tile travelled rise with distance');assert(income(far)>income(near)*(far/near),'more than proportional to distance');}
});

test('At most ten market merchants per player, counting those in training',()=>{
 const g=game(),m=g.spawnBuilding('humans_market',0,20,20,true),p=g.players[0];p.stock=[9999,9999,9999,9999];
 const results=[];for(let i=0;i<12;i++)results.push(g.queue(m.id,'humans_merchant').ok);
 assert.deepEqual(results,[...Array(10).fill(true),false,false]);assert.equal(g.merchantCount(0),10);assert.equal(g.merchantCount(1),0);
});

test('Market prices are not capped in either direction',()=>{
 const g=game(),p=g.players[0];g.spawnBuilding('humans_market',0,20,20,true);p.tradeCredits=1e7;p.stock=[0,99999,0,0];
 for(let i=0;i<40;i++)assert(g.exchange(0,3).ok);assert(g.buyPrice(3)>g.basePrice(3)*4,'buying keeps raising the price past the old ceiling');
 const before=g.sellPrice(1);for(let i=0;i<40;i++)assert(g.sellResource(0,1).ok);assert(g.marketPrices()[1]<g.basePrice(1)*.35,'selling keeps lowering the price past the old floor');assert(g.sellPrice(1)>=1&&g.sellPrice(1)<before);
});
console.log('TOTAL '+count+' market-trade groups passed');

test('Merchant cap combines living land and sea units with queues at different ports',()=>{
 const g=game(),D=require('../src/data'),p=g.players[0];p.stock=[99999,99999,99999,99999];p.tech=Object.keys(D.research);
 const m=g.spawnBuilding('humans_market',0,20,20,true),dock=g.spawnBuilding('humans_dock',0,30,30,true),ship=D.factions.humans.units.find(d=>d.navalRole==='merchant');assert(ship);
 for(let i=0;i<6;i++)g.spawnUnit('humans_merchant',0,20+i,22);
 for(let i=0;i<2;i++)g.spawnUnit(ship.id,0,30+i,32);
 assert(g.queue(m.id,'humans_merchant').ok);assert(g.queue(dock.id,ship.id).ok);assert.equal(g.merchantCount(0),10);
 assert(!g.queue(m.id,'humans_merchant').ok);assert(!g.queue(dock.id,ship.id).ok);
 g.entities.find(e=>e.type==='humans_merchant'&&e.kind==='unit').hp=0;assert.equal(g.merchantCount(0),9);assert(g.queue(dock.id,ship.id).ok);assert.equal(g.merchantCount(0),10);
});
