'use strict';
const assert=require('node:assert/strict'),D=require('../src/data'),A=require('../src/ai'),{Game}=require('../src/simulation');
function recruit(threat,age=0,tier='veteran'){
 const g=new Game({size:64,seed:17,factions:['humans','humans'],difficulty:tier});g.players.forEach(p=>p.ai=false);g.entities=[];g.map.forEach(t=>Object.assign(t,{water:false,height:0}));
 const p=g.players[0];p.stock=[2000,1000,1000,1000];p.tech=Object.keys(D.research).filter(id=>id.startsWith('humans_'));p.home={x:5,y:5};
 g.spawnBuilding('humans_b0',0,5,5,true);g.spawnBuilding('humans_b1',0,5,12,true);const factory=g.spawnBuilding('humans_b2',0,12,5,true);g.rebuildNav();g.updateVision();g.time=200;
 const ctx=A.context(g,p);ctx.knownEnemies=threat?[{id:999,kind:'unit',type:threat,seenAt:g.time-age,x:40,y:40}]:[];
 const config={...ctx.config,workforceSpend:false};const before=[...p.stock];A.competences.spendDown(g,p,ctx,config);
 const q=factory.queue.find(q=>q.kind==='unit');assert(q,'Spare capacity should recruit');assert.deepEqual(p.stock,before.map((n,i)=>n-D.units[q.type].cost[i]));assert.equal(q.remaining,D.units[q.type].time);return q.type;
}
const air=Object.values(D.units).find(d=>d.name==='Gunship').id;
assert.equal(recruit(air),'humans_u3','Observed aircraft should get dedicated rockets, not generic gunners');
assert.equal(recruit(air,100),recruit(null),'Stale observations must not dictate new production');
assert.equal(recruit(air,0,'challenging'),recruit(null,0,'challenging'),'Earlier tier retains its existing spare-capacity choice');
console.log('PASS observed counter recruitment, stale-intelligence expiry, unchanged earlier-tier decisions, normal costs and production time');
