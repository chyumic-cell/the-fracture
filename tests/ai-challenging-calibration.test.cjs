'use strict';
const assert=require('node:assert/strict'),D=require('../src/data'),A=require('../src/ai'),C=require('../src/ai-combat'),{Game}=require('../src/simulation');
function arena(){const g=new Game({size:64,seed:17,factions:['humans','humans'],difficulty:'challenging'});g.players.forEach(p=>p.ai=false);g.entities=[];g.map.forEach(t=>Object.assign(t,{water:false,height:0}));g.players[0].home={x:8,y:8};g.players[1].home={x:52,y:52};g.spawnBuilding('humans_b0',0,8,8,true);g.spawnBuilding('humans_b0',1,52,52,true);g.rebuildNav();for(const p of g.players){p.explored.fill(1);p.knownNav.set(g.nav);p.knownTiles.set(g.map.map(t=>(t.water?128:0)|t.height));}g.updateVision();return g;}
{
 const g=arena(),p=g.players[0];for(let i=0;i<10;i++)g.spawnUnit('humans_u2',0,15+i*.2,15);
 g.spawnBuilding('humans_b2',1,48,52,true);g.time=100;
 const ctx=A.context(g,p);ctx.targets=g.entities.filter(e=>e.owner===1).map(e=>({...e,seenAt:0}));ctx.knownEnemies=[];ctx.enemy=[];
 C.step(g,p,ctx);assert(!p.operation,'Recon should get time to refresh');assert.equal(Object.keys(p.aiState.reconWaits).length,2,'Each target needs its own deadline');
 const saved=Game.restore(g.serialize());assert.deepEqual(saved.players[0].aiState.reconWaits,p.aiState.reconWaits);
 g.time=131;C.step(g,p,ctx);assert(p.operation,'A failed scout must not renew the wait forever');
 assert.equal(p.operation.phase,'assemble');assert.equal(p.operation.target.id,ctx.targets[0].id);
}
console.log('PASS bounded reconnaissance across multiple stale targets, cautious assembly and save persistence');
{
 const g=arena(),p=g.players[0];for(let y=0;y<g.n;y++)for(let x=29;x<35;x++)g.tile(x,y).water=true;
 const stranded=g.spawnUnit('humans_u2',0,4,61),landed=[];for(let i=0;i<12;i++)landed.push(g.spawnUnit('humans_u2',0,40+i*.15,40));
 g.rebuildNav();p.explored.fill(1);p.knownNav.set(g.nav);p.knownTiles.set(g.map.map(t=>(t.water?128:0)|t.height));g.time=300;
 const ctx=A.context(g,p);ctx.enemy=[];ctx.knownEnemies=[];ctx.targets=g.entities.filter(e=>e.owner===1&&e.kind==='building').map(e=>({...e,seenAt:g.time}));
 C.step(g,p,ctx);assert(p.operation,'The landed army should attack without waiting for the disconnected detachment');
 assert(!p.operation.ids.includes(stranded.id));assert(p.operation.ids.every(id=>landed.some(u=>u.id===id)));
}
console.log('PASS attack strength uses troops on reachable ground rather than a stranded global army');
for(const id of ['standard','veteran','expert','master','nightmare','apocalypse','gentle','relaxed','easy'])assert.equal(A.configFor(id).boundedRecon,undefined,id+' was retuned outside the requested pair');
console.log('PASS this calibration changes only Challenging');
{
 const E=require('../src/ai-economy');
 for(const f of Object.values(D.factions)){
  const g=arena(),p=g.players[0];p.faction=f.id;p.knowledge={};g.entities=g.entities.filter(e=>e.owner!==0);p.tech.push(f.id+'_economy',f.id+'_advanced',f.id+'_deep_extraction');
  g.spawnBuilding(f.id+'_b0',0,8,8,true);g.spawnUnit(f.units.find(u=>u.worker).id,0,12,12);
  const up=D.extensions[f.id+'_deepen_ore'],collector=g.spawnBuilding(up.building,0,15,15,true);
  const deposit=g.add({kind:'resource',resource:0,x:15,y:15,hp:1,amount:0,maxAmount:100,size:.85});
  p.knowledge[deposit.id]={...deposit};g.time=150;g.rebuildNav();p.explored.fill(1);p.knownNav.set(g.nav);p.knownTiles.fill(0);g.updateVision();
  p.stock=[...up.cost];let ctx=A.context(g,p),plan=E.sustainability(g,p,ctx);
  assert(plan.ids.includes(up.id),f.id+' reserves the actual upgrade');assert.deepEqual(plan.cost,up.cost,f.id+' does not reserve already owned prerequisites');
  assert(E.protectedSpend(p,up),f.id+' may spend its reserve on the upgrade');
  E.step(g,p,ctx);assert(collector.queue.some(q=>q.type===up.id),f.id+' economy actually queues its reserved upgrade');assert.deepEqual(p.stock,[0,0,0,0],'normal upgrade price is paid');
  ctx=A.context(g,p);plan=E.sustainability(g,p,ctx);assert(!plan.ids.includes(up.id),'paid upgrade is not reserved twice');
 }
}
console.log('PASS all twelve civilizations can spend the renewable reserve on a normally priced collector upgrade');
{
 const E=require('../src/ai-economy'),g=arena(),p=g.players[0];g.time=200;p.stock=[250,0,0,0];p.knowledge={};
 g.spawnUnit('humans_u0',0,12,12);g.spawnBuilding('humans_b2',0,10,16,true);g.spawnBuilding('humans_market',0,15,16,true);
 const spent=g.add({kind:'resource',resource:0,x:10,y:11,hp:1,amount:0,size:.85});p.knowledge[spent.id]={...spent};g.rebuildNav();p.explored.fill(1);p.knownNav.set(g.nav);g.updateVision();
 const before=[...p.stock],plan=E.sustainability(g,p,A.context(g,p));assert(plan.tradeFirst,'Select trade when the drilling chain has no financing');
 assert.deepEqual(plan.cost,[250,0,0,0],'Reserve the second market and first merchant, not both trade and unfundable drilling');
 assert(!plan.ids.includes('humans_deep_ore'));assert.deepEqual(p.stock,before,'Replanning never grants resources');
}
console.log('PASS a selected trade recovery plan does not also reserve an unaffordable drilling chain');
{
 const E=require('../src/ai-economy'),workers=Array.from({length:20},(_,i)=>({id:i,kind:'unit',type:'humans_u0',seenAt:200})),enemy={id:30,kind:'unit',type:'humans_u2',seenAt:200};
 for(const u of D.factions.humans.units.filter(u=>u.damage>0))assert.equal(E.counterDemand(u,[enemy,...workers],[],200,true,true),E.counterDemand(u,[enemy],[],200,true,true),'Armed workers do not distort the military counter mix');
 for(const u of D.factions.humans.units.filter(u=>u.damage>0))assert.equal(E.counterDemand(u,workers,[],200,true,true),0,'An exposed economy is not an observed army');
}
console.log('PASS military counter production distinguishes workers from enemy combat formations');
{
 const g=arena(),p=g.players[0];g.entities=g.entities.filter(e=>e.owner!==1);g.spawnBuilding('humans_b2',1,52,52,true);g.time=900;p.stock=[0,0,0,0];g.spawnUnit('humans_u2',0,40,40);g.spawnUnit('humans_u2',0,41,40);g.rebuildNav();p.visible.fill(1);
 const ctx=A.context(g,p);ctx.enemy=[];ctx.knownEnemies=[];ctx.targets=g.entities.filter(e=>e.owner===1&&e.kind==='building').map(e=>({...e,seenAt:g.time}));
 C.step(g,p,ctx);assert(p.operation,'A small surviving force may exploit a scouted undefended position rather than wait for unaffordable reinforcements');
}
console.log('PASS surviving troops exploit a visibly undefended position without granting replacements');
{
 const g=arena(),p=g.players[0];g.time=900;p.stock=[0,0,0,0];const troops=[g.spawnUnit('humans_u2',0,12,12),g.spawnUnit('humans_u2',0,13,12)];g.rebuildNav();p.visible.fill(0);
 const ctx=A.context(g,p);ctx.targets=[];A.competences.huntSweep(g,p,ctx,A.configFor('challenging'));
 assert(troops.every(u=>u.order?.kind==='attackMove'),'Survivors search discovered routes instead of waiting forever for a six-unit army');
 assert.deepEqual(p.stock,[0,0,0,0]);
}
console.log('PASS an unfunded small army can search for the remaining enemy');
{
 const E=require('../src/ai-economy'),g=arena(),p=g.players[0];p.knowledge={};p.stock=[376,270,658,250];p.gathered=[2400,600,1000,600];p.tech=['humans_economy'];g.time=1800;
 g.spawnUnit('humans_u0',0,5,5);g.spawnUnit('humans_u0',0,5,6);
 const spent=g.add({kind:'resource',resource:0,x:12,y:14,hp:1,amount:0,maxAmount:100,size:.85});p.knowledge[spent.id]={...spent};
 g.spawnBuilding('humans_b3',0,5,14,true);g.spawnUnit('humans_u2',1,18,10);g.spawnUnit('humans_u2',1,18,11);
 g.rebuildNav();p.explored.fill(1);p.knownNav.set(g.nav);g.updateVision();p.visible.fill(1);
 const ctx=A.context(g,p);E.step(g,p,ctx);const inf=D.factions.humans.buildings.find(b=>b.kind==='inf');
 assert(g.entities.some(e=>e.owner===0&&e.type===inf.id),'rebuild the lost infantry factory before saving for the entire drilling chain');
 assert.equal(p.stock[0],376-inf.cost[0],'emergency construction still costs its normal price');
}
console.log('PASS visible attackers trigger paid replacement of a lost barracks instead of an impossible savings hold');
{
 const E=require('../src/ai-economy'),g=arena(),p=g.players[0];g.options.startingResources=false;p.knowledge={};p.gathered=[50,0,0,0];p.stock=[400,100,100,100];g.time=100;
 const field=g.spawnBuilding('humans_orewell',0,30,30,true);for(let i=0;i<5;i++)g.spawnUnit('humans_u0',0,30+i*.4,34);
 const ore=g.add({kind:'resource',resource:0,x:31,y:30,hp:1,amount:1000,maxAmount:1000,size:.85});p.knowledge[ore.id]={...ore};
 g.rebuildNav();p.explored.fill(1);p.knownNav.set(g.nav);g.updateVision();p.visible.fill(1);
 E.step(g,p,A.context(g,p));const guard=g.entities.find(e=>e.owner===0&&D.buildings[e.type]?.kind==='defense');
 assert(guard&&Math.hypot(guard.x-field.x,guard.y-field.y)<8,'Fortify the actual remote first income field');
 assert.equal(p.stock[0],400-D.buildings[guard.type].cost[0],'Pay the normal defensive building price');
 assert(!g.entities.some(e=>e.owner===0&&e.queue?.some(q=>D.units[q.type]?.worker)),'Protect the initial workforce before buying more workers for the same insecure field');
}
console.log('PASS no-home-resource openings buy a forward defense before expanding the workforce');
{
 const g=arena(),p=g.players[0];g.spawnBuilding('humans_orewell',0,35,35,true);
 for(let i=0;i<16;i++)g.spawnUnit('humans_u2',0,30+i*.1,30);for(let i=0;i<6;i++)g.spawnUnit('humans_u2',1,40+i*.1,35);
 g.rebuildNav();p.explored.fill(1);p.knownNav.set(g.nav);g.updateVision();p.visible.fill(1);
 let ctx=A.context(g,p);ctx.config=A.configFor('standard');C.defend(g,p,ctx);assert.equal(p.defenseIds.length,4,'Standard keeps its distant-response limit');
 ctx=A.context(g,p);ctx.config=A.configFor('challenging');C.defend(g,p,ctx);assert.equal(p.defenseIds.length,8,'Commit sufficient force against the observed threat to extraction');
}
console.log('PASS Challenging reinforces a threatened resource operation according to enemy strength');
