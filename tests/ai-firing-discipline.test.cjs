'use strict';
const assert=require('node:assert/strict'),D=require('../src/data'),A=require('../src/ai'),C=require('../src/ai-combat'),{Game}=require('../src/simulation');
function arena(difficulty='apocalypse'){
 const g=new Game({size:64,seed:17,factions:['humans','humans'],difficulty});
 g.players.forEach(p=>p.ai=false);g.entities=[];g.map.forEach(t=>Object.assign(t,{water:false,height:0}));
 g.players.forEach((p,i)=>{p.home={x:i?58:5,y:i?58:5};p.knowledge={};p.visible.fill(0);p.explored.fill(0);});
 g.spawnBuilding('humans_b0',0,5,5,true);g.spawnBuilding('humans_b0',1,58,58,true);g.rebuildNav();return g;
}
const unit=(g,name,owner,x,y)=>g.spawnUnit(Object.values(D.units).find(d=>d.name===name).id,owner,x,y);
function context(g){g.updateVision();return A.context(g,g.players[0]);}
for(const tier of A.levels.filter(c=>c.level>=5)){
 const g=arena(tier.id),u=unit(g,'Rifleman',0,30,30),near=unit(g,'Rifleman',1,33,30),far=unit(g,'Self-Propelled Artillery',1,37,30),ctx=context(g);
 assert.deepEqual(C.firingCandidates(g,ctx,u,[far,near],new Map()).map(e=>e.id),[near.id]);
 C.micro(g,g.players[0],ctx);assert.equal(u.order.target,near.id,tier.id+' should shoot instead of chasing');
 assert.deepEqual(tier.economyRates,{gather:1,production:1});
}
console.log('PASS all tiers above Standard fire at reachable targets without bonuses');
{
 const g=arena('veteran'),u=unit(g,'Rifleman',0,30,30),a=unit(g,'Rifleman',1,33,30),b=unit(g,'Rifleman',1,33,31),ctx=context(g);
 assert.deepEqual(C.firingCandidates(g,ctx,u,[a,b],new Map([[a.id,a.hp]])).map(e=>e.id),[b.id]);
 // When all targets have incoming lethal fire, keep legal targets rather than freezing.
 assert.equal(C.firingCandidates(g,ctx,u,[a,b],new Map([[a.id,a.hp],[b.id,b.hp]])).length,2);
}
console.log('PASS volley allocation avoids saturated targets and never leaves an empty fallback');
{
 const g=arena('standard'),u=unit(g,'Rifleman',0,30,30),a=unit(g,'Rifleman',1,33,30),b=unit(g,'Rifleman',1,37,30),ctx=context(g);
 assert.deepEqual(C.firingCandidates(g,ctx,u,[a,b],new Map([[a.id,a.hp]])),[a,b]);
 assert.equal(ctx.config.firingDiscipline,undefined);
}
console.log('PASS Standard retains its existing target selection');
{
 const g=arena('expert'),u=unit(g,'Rifleman',0,30,30),target=unit(g,'Rifleman',1,37,30);
 for(let i=0;i<6;i++)unit(g,'Main Battle Tank',1,36,30+i*.3);
 const ctx=context(g);assert.equal(C.safePursuit(g,g.players[0],ctx,u,target),false);
 target.x=32;assert.equal(C.safePursuit(g,g.players[0],ctx,u,target),true,'Never suppress an in-range shot');
}
console.log('PASS Expert avoids unsupported pursuit but still fires when already in range');
{
 const a=arena(),b=arena();for(const g of [a,b]){unit(g,'Rifleman',0,30,30);unit(g,'Rifleman',1,33,30);}
 unit(b,'Main Battle Tank',1,52,50);
 for(const g of[a,b])C.micro(g,g.players[0],context(g));
 assert.deepEqual(a.entities.find(e=>e.kind==='unit'&&e.owner===0).order,b.entities.find(e=>e.kind==='unit'&&e.owner===0).order);
}
console.log('PASS unseen enemies do not change tactical decisions');
{
 const g=arena('master'),u=unit(g,'Rifleman',0,30,30),enemy=unit(g,'Rifleman',1,33,30);u.cooldown=1.5;
 C.micro(g,g.players[0],context(g));assert.equal(u.order.kind,'move');
 assert(Math.hypot(u.order.x-enemy.x,u.order.y-enemy.y)>3);
 assert(Math.hypot(u.order.x-enemy.x,u.order.y-enemy.y)<=g.attackReach(u,enemy));
 assert(Math.hypot(u.order.x-u.x,u.order.y-u.y)/D.units[u.type].speed+.2<u.cooldown);
}
console.log('PASS Master uses reload time to gain distance without losing the next shot');
{
 const g=arena(),u=unit(g,'Rifleman',0,30,30),melee=Object.values(D.units).find(d=>d.damage>0&&!d.worker&&!d.air&&d.range<2),enemy=g.spawnUnit(melee.id,1,36,30);u.cooldown=.5;
 const ctx=context(g);ctx.config={...ctx.config,localEngagement:false};
 C.micro(g,g.players[0],ctx);assert.equal(u.order.kind,'hold');assert(u.aiPursuitHeld);
 ctx.enemy=[];g.time=5;C.micro(g,g.players[0],ctx);assert.equal(u.order.kind,'attackMove','A lost contact must resume the march, not leave a permanent hold');
}
console.log('PASS an unsupported ranged advance waits for a screen and resumes when contact is lost');
