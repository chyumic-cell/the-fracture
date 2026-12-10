'use strict';
// After construction: a finished collector puts its builders to work on the deposit beneath it; any other
// finished building sends them on to the nearest unfinished site, however far away.
const assert=require('node:assert/strict'),D=require('../src/data.js'),{Game}=require('../src/simulation.js');
const g=new Game({size:64,seed:8,factions:['humans','insects'],resourceAmount:2});g.players.forEach(p=>{p.ai=false;p.explored.fill(1);p.visible.fill(1);p.knownNav?.set?.(g.nav);});g.players[0].stock=[9999,9999,9999,9999];
const w=g.entities.find(e=>e.owner===0&&e.kind==='unit'&&g.def(e).worker);
const node=g.entities.filter(e=>e.kind==='resource'&&e.resource===0&&e.amount>0).sort((a,b)=>Math.hypot(a.x-w.x,a.y-w.y)-Math.hypot(b.x-w.x,b.y-w.y))[0];
const col=g.spawnBuilding('humans_orewell',0,node.x,node.y,true);col.progress=.98;col.hp=col.maxHp*.9;w.order={kind:'build',target:col.id};w.x=col.x+1.6;w.y=col.y;
for(let i=0;i<200&&w.order?.kind!=='gather';i++)g.tick(.15);assert.equal(w.order?.kind,'gather','builder starts mining the collector it built');assert.equal(w.order.target,node.id);
const w2=g.entities.filter(e=>e.owner===0&&e.kind==='unit'&&g.def(e).worker&&e!==w)[0];const house=D.factions.humans.buildings.find(b=>b.kind==='house');
const a=g.spawnBuilding(house.id,0,w2.x+3,w2.y,true);a.progress=.99;const far=g.spawnBuilding(house.id,0,Math.min(60,w2.x+25),Math.min(60,w2.y+20),true);far.progress=.1;far.hp=far.maxHp*.1;
for(const p of g.players){p.visible.fill(0);}w2.order={kind:'build',target:a.id};w2.x=a.x+1.6;w2.y=a.y;
for(let i=0;i<200&&a.progress<1;i++)g.tick(.15);g.tick(.15);g.tick(.15);assert.equal(w2.order?.target,far.id,'builder walks on to the next unfinished site, even far away');
console.log('PASS builders mine their new collector and walk on to the next site');
