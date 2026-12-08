'use strict';
// Shared economy under collector-only gathering: non-Ore deposits are worked only at
// their own collector, and a needed Aetherite collector is planned rather than waited for.
const assert=require('node:assert/strict'),D=require('../src/data.js'),{Game}=require('../src/simulation.js'),AI=require('../src/ai.js'),Economy=require('../src/ai-economy.js');
let count=0;function test(name,fn){fn();count++;console.log('PASS '+name);}
function arena(){const g=new Game({size:48,seed:17,startPositions:'ring',factions:['humans','humans'],difficulty:'standard'});g.players.forEach(p=>p.ai=false);g.entities=[];g.map.forEach(t=>Object.assign(t,{water:false,height:0}));g.players.forEach((p,i)=>{p.home={x:i?42:5,y:i?42:5};p.knowledge={};p.visible.fill(0);p.explored.fill(0);p.knownNav.fill(0);p.knownTiles.fill(0);});g.spawnBuilding('humans_b0',0,5,5,true);g.spawnBuilding('humans_b0',1,42,42,true);g.rebuildNav();g.updateVision();return g;}
function run(g,seconds){const p=g.players[0];for(let t=0;t<seconds;t+=1){g.time+=1;Economy.step(g,p,{...AI.context(g,p),config:AI.configFor('standard')});}}

test('Workers are not sent to an Aetherite deposit that has no collector',()=>{
 const g=arena(),p=g.players[0];for(let i=0;i<4;i++)g.spawnUnit('humans_u0',0,7+i,8);g.add({kind:'resource',resource:2,x:10,y:12,hp:1,amount:900,size:.85});g.add({kind:'resource',resource:0,x:9,y:3,hp:1,amount:900,size:.85});g.rebuildNav();g.updateVision();p.stock=[40,0,0,0];
 run(g,3);const aether=g.entities.find(e=>e.kind==='resource'&&e.resource===2);
 for(const w of g.entities.filter(e=>e.owner===0&&e.kind==='unit'))assert(!(w.order?.kind==='gather'&&w.order.target===aether.id),'no gathering at an Aetherite deposit without its collector');
});

test('A savings goal short of Aetherite plans the Aetherite collector at its normal price',()=>{
 const g=arena(),p=g.players[0];for(let i=0;i<6;i++)g.spawnUnit('humans_u0',0,7+i%3,8+Math.floor(i/3));const n=g.add({kind:'resource',resource:2,x:12,y:6,hp:1,amount:900,size:.85});for(const [x,y] of [[9,3],[3,9],[2,3]])g.add({kind:'resource',resource:0,x,y,hp:1,amount:3000,size:.85});g.rebuildNav();g.updateVision();
 g.spawnBuilding('humans_b2',0,4,11,true);g.spawnBuilding('humans_b1',0,11,2,true);g.rebuildNav();g.updateVision();p.stock=[400,100,0,0];p.aiState={economy:{goal:'research:x',goalAt:0,goalCost:[100,0,100,0],failedSites:{}}};g.time=200;run(g,6);
 const collector=g.entities.find(e=>e.owner===0&&e.kind==='building'&&D.buildings[e.type].resource==='aether');
 const heading=g.entities.some(e=>e.owner===0&&e.kind==='unit'&&e.order&&Math.hypot((e.order.x??99)-n.x,(e.order.y??99)-n.y)<4);
 assert(collector||heading,'an Aetherite collector is placed or a builder is on its way');
 if(collector)assert(Math.hypot(collector.x-n.x,collector.y-n.y)<3,'collector sits on its deposit');
});
test('Nearby unserved deposits cannot inflate liquid income or suppress collector recovery',()=>{
 const g=arena(),p=g.players[0];g.time=500;p.gathered=[1800,0,0,0];p.stock=[100,100,100,100];
 g.spawnUnit('humans_u0',0,7,6);g.spawnUnit('humans_u0',0,7,7);g.spawnBuilding('humans_orewell',0,8,8,true);
 g.add({kind:'resource',resource:0,x:8,y:8,hp:1,amount:0,size:.85});const fresh=g.add({kind:'resource',resource:0,x:12,y:8,hp:1,amount:1200,size:.85});g.time++;g.rebuildNav();g.updateVision();
 const plan=Economy.sustainability(g,p,AI.context(g,p));assert(plan.remaining[0]>=1200,'charted reachable supply is known');assert.equal(plan.liquidRemaining[0],0,'nearby Ore needs its own collector');assert(plan.collectionRecovery,'fund the missing collection point');assert(plan.ids.includes('humans_orewell'));
});
console.log('TOTAL '+count+' collector-economy groups passed');
