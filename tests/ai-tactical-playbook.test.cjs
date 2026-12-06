'use strict';
const assert=require('node:assert/strict'),D=require('../src/data'),A=require('../src/ai'),C=require('../src/ai-combat'),{Game}=require('../src/simulation');
function arena(id){const g=new Game({size:64,seed:17,difficulty:id,factions:['humans','humans']});g.entities=[];g.players.forEach(p=>{p.ai=false;p.knowledge={};});g.map.forEach(t=>Object.assign(t,{water:false,height:0}));g.players[0].home={x:8,y:8};g.spawnBuilding('humans_b0',0,8,8,true);g.time=400;return g;}
function chart(g){g.rebuildNav();for(const p of g.players){p.explored.fill(1);p.knownNav.set(g.nav);p.knownTiles.set(g.map.map(t=>t.height));}g.updateVision();}
let prior={};for(const id of A.playableIds){const c=A.configFor(id);for(const [key,on]of Object.entries(prior))if(key!=='rank'&&on)assert(c.playbook[key],id+' lost '+key);prior=c.playbook;assert.equal(c.economyRates.gather,1);assert.equal(c.economyRates.production,1);}
assert.equal(A.configFor('gentle').playbook.rank,0);assert(Object.entries(A.configFor('gentle').playbook).every(([k,v])=>k==='rank'||!v));
console.log('PASS cumulative tactical books exclude Sandbox and grant no economic multipliers');
for(const id of A.playableIds){const g=arena(id),p=g.players[0],scout=D.factions.humans.units.find(u=>u.role==='scout');for(let i=0;i<6;i++)g.spawnUnit(scout.id,0,22+i*.2,20);const merchant=g.spawnUnit('humans_merchant',1,28,20);chart(g);const stock=[...p.stock];C.raid(g,p,A.context(g,p));if(id==='gentle')assert(!p.aiRaid);else{assert(p.aiRaid,id+' should raid an exposed visible merchant');assert.equal(p.aiRaid.target,merchant.id);assert(p.aiRaid.ids.length<6,'retain the rest of the force');}assert.deepEqual(p.stock,stock);}
console.log('PASS Relaxed through Hard raid exposed merchant traffic; Sandbox does not');
{
 const g=arena('challenging'),p=g.players[0];for(let i=0;i<6;i++)g.spawnUnit('humans_u1',0,20+i*.2,20);g.spawnUnit('humans_merchant',1,55,55);chart(g);C.raid(g,p,A.context(g,p));assert(!p.aiRaid,'Hidden merchants must not trigger orders');
}
for(const id of ['easy','standard','challenging']){const g=arena(id),p=g.players[0];g.spawnBuilding('humans_b7',0,30,30,true);for(let i=0;i<8;i++)g.spawnUnit('humans_u2',0,29+i*.2,32);g.spawnUnit(D.factions.humans.units.find(u=>u.role==='scout').id,0,32,31);const enemy=g.spawnUnit('humans_u2',1,42,30);chart(g);C.ambush(g,p,A.context(g,p));assert(p.aiAmbush,id+' should use tower-supported bait without requiring mines');g.time+=6;C.ambush(g,p,A.context(g,p));assert.equal(p.aiAmbush.phase,'withdraw');enemy.x=35;chart(g);C.ambush(g,p,A.context(g,p));assert.equal(p.aiAmbush,null);}
console.log('PASS Easy through Hard execute bait, withdrawal and tower-supported counterattack');
{
 const g=arena('challenging'),p=g.players[0];for(let i=0;i<16;i++)g.spawnUnit(D.factions.humans.units.find(u=>u.role==='scout').id,0,25+i*.1,25);const main=g.spawnBuilding('humans_b2',1,45,20,true),alt=g.spawnBuilding('humans_orewell',1,25,45,true);chart(g);const units=g.entities.filter(e=>e.owner===0&&e.kind==='unit');p.operation={phase:'advance',ids:units.slice(0,10).map(u=>u.id),target:{...main},initial:10,changed:g.time};const ctx=A.context(g,p);ctx.targets=[main,alt];ctx.knownEnemies=[];C.secondaryPressure(g,p,ctx);assert(p.aiSecondary,'Hard must dispatch a separate pressure force');assert.equal(p.aiSecondary.target,alt.id);assert(p.aiSecondary.ids.every(id=>!p.operation.ids.includes(id)));}
console.log('PASS Hard coordinates a separate reachable objective without stealing its main assault');

{
 const g=arena('standard'),p=g.players[0];const first=g.spawnBuilding('humans_b2',1,30,20,true),other=g.spawnBuilding('humans_b2',1,30,35,true);chart(g);p.knowledge[first.id]={...first,seenAt:g.time};p.knowledge[other.id]={...other,seenAt:g.time};let ctx=A.context(g,p);const before=A.targetList(g,p,ctx).find(t=>t.id===first.id).score;
 p.aiState.attackHistory=[{targetId:first.id,result:'retreat',time:g.time-10}];ctx=A.context(g,p);const after=A.targetList(g,p,ctx).find(t=>t.id===first.id).score;assert.equal(before-after,110);assert.equal(ctx.targets[0].id,other.id,'Prefer the alternate observed approach after a failed assault');
}
console.log('PASS Standard attrition planning avoids repeating a recently failed assault');
{
 const g=arena('challenging'),p=g.players[0],scout=D.factions.humans.units.find(u=>u.role==='scout');const soldiers=[];for(let i=0;i<20;i++)soldiers.push(g.spawnUnit(scout.id,0,20+i*.1,20));const main=g.spawnBuilding('humans_b2',1,45,20,true),alt=g.spawnBuilding('humans_orewell',1,25,45,true);chart(g);p.operation={phase:'assemble',ids:soldiers.map(u=>u.id),initial:20,target:main,changed:g.time};const ctx=A.context(g,p);ctx.targets=[{...main,score:100},{...alt,score:80}];ctx.knownEnemies=[];A.competences.decoyFeint(g,p,ctx,A.configFor('challenging'));assert(p.aiFeint);assert(p.aiFeint.ids.length>=2&&p.operation.ids.length>=16);assert(p.aiFeint.ids.every(id=>!p.operation.ids.includes(id)));
}
console.log('PASS Hard detaches a small feint while preserving its main assault');
{
 const g=arena('easy'),p=g.players[0],scout=D.factions.humans.units.find(u=>u.role==='scout');for(let i=0;i<13;i++)g.spawnUnit(scout.id,0,20+i*.1,20);const target=g.spawnBuilding('humans_b2',1,35,25,true);chart(g);p.knowledge[target.id]={...target,seenAt:g.time};const ctx=A.context(g,p);ctx.enemy=[];ctx.knownEnemies=[];C.step(g,p,ctx);assert(p.operation?.flank.length>=2,'Easy can actually flank within its existing 13-unit army cap');
}
console.log('PASS Easy flanking is feasible within its unchanged army limit');
