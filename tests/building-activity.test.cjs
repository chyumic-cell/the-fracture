'use strict';
const assert=require('node:assert/strict'),{Game}=require('../src/simulation'),D=require('../src/data');
function arena(f){const g=new Game({size:64,seed:42,factions:[f,'humans']});g.entities=[];g.players.forEach(p=>p.ai=false);g.map.forEach(t=>{t.water=false;t.height=0;});g.rebuildNav();return g;}
function workerAt(g,b,x=0){const u=g.spawnUnit('insects_u0',0,23+x,26);u.order={kind:'build',target:b.id};Object.assign(u,g.workSpot(u,b));return u;}
{
 const g=arena('insects'),d=D.factions.insects.buildings.find(b=>b.kind==='inf'),b=g.spawnBuilding(d.id,0,25,25,false),host=workerAt(g,b),helper=workerAt(g,b,1);
 assert.equal(b.morphStarted,undefined,'no cocoon before worker arrives');g.tickWorker(host,.1);assert.equal(b.morphBuilder,host.id);assert.equal(host.morphBuilding,b.id);assert.equal(helper.morphBuilding,undefined);
 const h=Game.restore(g.serialize()),saved=h.entity(b.id);assert.equal(saved.morphBuilder,host.id);assert.equal(h.entity(host.id).morphBuilding,b.id);
 b.progress=.999;Object.assign(helper,g.workSpot(helper,b));g.tickWorker(helper,1);assert.equal(b.progress,1);assert.equal(host.hp,0,'helper finishing consumes the designated host');assert(helper.hp>0,'helper survives');assert.equal(b.morphConsumed,host.id);g.tickWorker(helper,1);assert(helper.hp>0,'no second consumption');console.log('PASS arrival-gated single host, helper completion, save continuity and exactly one consumed worker');
}
{
 const g=arena('insects'),d=D.factions.insects.buildings.find(b=>b.kind==='inf'),b=g.spawnBuilding(d.id,0,25,25,false),host=workerAt(g,b);g.tickWorker(host,.1);host.hp=0;const replacement=workerAt(g,b,1);g.tickWorker(replacement,.1);assert.equal(b.morphBuilder,replacement.id);b.hp=0;g.tickUnit(replacement,.1);assert.equal(replacement.morphBuilding,undefined);assert(replacement.hp>0);console.log('PASS killed host replacement and destroyed-foundation release');
}
for(const kind of ['extractor','deepMine']){
 const g=arena('machines'),d=D.factions.machines.buildings.find(b=>b.kind===kind&&b.resource==='ore'),b=g.spawnBuilding(d.id,0,25,25,true),node=g.add({kind:'resource',resource:0,x:25,y:25,hp:1,amount:100,maxAmount:100,size:.85});g.tick(.1);const slow=b.extractionPhase;assert.equal(b.extractionPower,.5);assert(b.extractionActive);g.spawnBuilding('machines_b1',0,30,25,true);g.tick(.1);assert.equal(b.extractionPower,1);assert(Math.abs(b.extractionPhase-slow-slow*2)<1e-9);const restored=Game.restore(g.serialize());assert.equal(restored.entity(b.id).extractionPhase,b.extractionPhase);
 if(kind==='extractor'){node.amount=0;node.exhausted=true;const phase=b.extractionPhase;g.tick(.1);assert.equal(b.extractionActive,false);assert.equal(b.extractionPhase,phase);}else{node.amount=0;const phase=b.extractionPhase;g.tick(.1);assert(b.extractionPhase>phase,'deep extraction remains renewable');}
 console.log('PASS '+kind+' active phase, half-speed unpowered, full-speed powered, depletion behavior and saves');
}

{const g=arena('insects'),d=D.factions.insects.buildings.find(b=>b.kind==='inf'),b=g.spawnBuilding(d.id,0,25,25,false),host=workerAt(g,b);g.tickWorker(host,.1);assert(g.cancelConstruction(b.id));g.tickUnit(host,.1);assert(host.hp>0);assert.equal(host.morphBuilding,undefined);assert.equal(b.morphConsumed,undefined);console.log('PASS cancelled cocoon releases its living host without consuming it');}
