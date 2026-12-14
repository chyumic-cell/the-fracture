'use strict';
const assert=require('node:assert/strict'),{Game}=require('../src/simulation'),D=require('../src/data');
for(const [fid,seats,deep] of [['humans',3,6],['reptilians',4,8]]){
 const g=new Game({size:64,seed:42,factions:[fid,'humans']});g.entities=[];g.players.forEach(p=>p.ai=false);g.map.forEach(t=>{t.water=false;t.height=0;});const node=g.add({kind:'resource',resource:0,x:25,y:25,hp:1,amount:1000,maxAmount:1000,size:.85}),collector=g.spawnBuilding(fid+'_orewell',0,25,25,true),type=D.factions[fid].units.find(d=>d.worker).id,ws=Array.from({length:seats+1},(_,i)=>g.spawnUnit(type,0,22,22+i));g.rebuildNav();g.players[0].visible.fill(1);g.players[0].explored.fill(1);
 for(const u of ws){u.order={kind:'gather',target:node.id};Object.assign(u,g.gatherSpot(u,node));}g.gatherIndex=null;
 for(const u of ws)g.tickWorker(u,.1);assert(ws.slice(0,seats).every(u=>u.carry>0),fid+' all worksite seats productive');assert.equal(ws.at(-1).carry,0);assert.match(ws.at(-1).blockReason,new RegExp(seats+' workers'));
 g.order(ws.map(u=>u.id),{kind:'stop'});const mine=g.spawnBuilding(fid+'_deep_ore',0,40,40,true),miners=Array.from({length:deep+1},(_,i)=>g.spawnUnit(type,0,37,35+i*.5));g.rebuildNav();g.order(miners.map(u=>u.id),{kind:'extract',target:mine.id});assert.equal(miners.filter(u=>u.order?.kind==='extract').length,deep);const h=Game.restore(g.serialize());assert.equal(h.mineWorkerCapacity(0),deep);assert.equal(h.resourceWorkerCapacity(0),seats);assert.equal(h.entities.filter(u=>u.order?.kind==='extract'&&u.order.target===mine.id).length,deep);
 console.log('PASS '+fid+' '+seats+' productive gatherers and '+deep+' mine seats, overflow rejection and save/load');
}
{
 const g=new Game({size:64,seed:4,factions:['humans','wizards']});g.players.forEach(p=>p.ai=false);g.time=100;const u=g.spawnUnit('humans_u9',0,30,30);u.flight=1000;u.fx={polyUntil:110};const start=[u.x,u.y];g.tickUnit(u,.1);assert.deepEqual([u.x,u.y],start,'polymorph disables continuous flight');u.fx={hasteUntil:110,haste:.5};u.cooldown=4;g.tickUnit(u,.1);assert(Math.abs(u.cooldown-3.85)<1e-8,'haste applies through shared status code');u.fx={};const hp=u.hp;g.tempFields=[{x:u.x,y:u.y,r:10,owner:1,temp:true,burnFixed:50,until:110,name:'Regression ward',color:'#fff'}];g.time+=.1;g.tickUnit(u,.1);assert(u.hp<hp,'continuous aircraft receive hostile field damage');console.log('PASS continuous flight preserves polymorph, haste and hostile ward damage');
}

for(const [f,type] of [['wizards','wizards_b3'],['infernal','infernal_b8']]){
 const g=new Game({size:48,seed:8,factions:[f,'humans']}),p=g.players[0];g.players.forEach(p=>p.ai=false);g.map.forEach(t=>{t.water=false;t.height=0;});const b=g.spawnBuilding(type,0,25,25,true),u=g.entities.find(e=>e.owner===0&&D.units[e.type]?.worker);g.rebuildNav();Object.assign(u,g.workSpot(u,b));assert(g.assignActivity([u.id],b.id).ok);const before=p.special;u.fx={stunUntil:10};g.tickUnit(u,1);assert.equal(p.special,before,'stunned workers cannot study or worship');u.fx={};g.tickUnit(u,1);assert(p.special>before);console.log('PASS '+f+' academic/ritual labor obeys shared status effects');
}
{
 const g=new Game({size:48,seed:9,factions:['wizards','humans']}),p=g.players[0];g.players.forEach(p=>p.ai=false);p.ai=true;p.stock=[5000,5000,5000,5000];p.special=0;g.ai=()=>{};for(let i=0;i<20;i++)g.spawnUnit('wizards_u0',0,p.home.x+i*.2,p.home.y+4);let requested;g.aiBuild=(owner,d,builders)=>{requested={d,builders};return false;};g.tick(.1);assert(requested?.d.workerActivity);assert.equal(requested.builders.length,2);assert(p.activityBuildAt>g.time);console.log('PASS Wizard AI requests academy capacity when its workforce outgrows study places');
}
{
 const g=new Game({size:48,seed:9,factions:['infernal','humans']}),p=g.players[0];g.players.forEach(p=>p.ai=false);p.stock=[5000,5000,5000,5000];for(const b of D.factions.infernal.buildings)g.spawnBuilding(b.id,0,25,25,true);p.tech=Object.keys(D.research).filter(k=>k.startsWith('infernal'));for(let i=0;i<12;i++)g.spawnUnit('infernal_u2',0,25+i*.1,25);assert.equal(g.powerResourceReserve(0),30);console.log('PASS Infernal Patron spending reserves Souls for an affordable Archdemon summon');
}
