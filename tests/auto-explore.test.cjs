'use strict';
const assert=require('node:assert/strict'),{Game}=require('../src/simulation'),D=require('../src/data');
function arena(naval=false){const g=new Game({size:64,seed:42,factions:['humans','machines']});g.entities=[];g.players.forEach(p=>p.ai=false);g.map.forEach(t=>Object.assign(t,{height:0,water:naval}));g.spawnBuilding('machines_b0',1,58,58,true);g.rebuildNav();return g;}
for(const naval of [false,true]){
 const g=arena(naval),u=g.spawnUnit(naval?'humans_scout_boat':'humans_u1',0,10,10);g.updateVision();const before=g.players[0].explored.reduce((a,b)=>a+b,0);g.order([u.id],{kind:'explore'});
 for(let i=0;i<500;i++)g.tick(.1);
 assert(u.autoExplore);assert(g.players[0].explored.reduce((a,b)=>a+b,0)>before+100,'scout reveals more ground by moving');assert(Math.hypot(u.x-10,u.y-10)>5);
 const h=Game.restore(g.serialize()),saved=h.entity(u.id);assert(saved.autoExplore);for(let i=0;i<50;i++)h.tick(.1);assert(saved.autoExplore,'mode survives save/load');
 g.order([u.id],{kind:'move',x:12,y:12});assert(!u.autoExplore);g.order([u.id],{kind:'explore'});g.order([u.id],{kind:'hold'});assert(!u.autoExplore);g.order([u.id],{kind:'explore'});g.order([u.id],{kind:'stop'});assert(!u.autoExplore);
 console.log('PASS '+(naval?'naval':'land')+' scout explores physically, saves mode, and yields to manual orders');
}
{
 const g=arena(),u=g.spawnUnit('humans_u1',0,10,10),worker=g.spawnUnit('humans_u0',0,11,10);g.updateVision();g.order([u.id,worker.id],{kind:'explore'});assert(u.autoExplore);assert(!worker.autoExplore);g.players[0].explored.fill(1);g.tick(.1);assert(!u.order);assert(u.autoExplore);console.log('PASS mixed selection affects only scouts; freshly explored ground does not send the scout anywhere at once');
}
{
 const g=arena(),u=g.spawnUnit('humans_u1',0,10,10);g.updateVision();g.order([u.id],{kind:'explore'});g.tick(.1);const goal=u.autoExplore.goal;assert(goal);u.autoExplore.last={x:u.x,y:u.y};u.autoExplore.progressAt=0;g.time=30;g.tickAutoExplore(u);assert(u.autoExplore.visited[goal.key]>g.time,'stalled target is deferred');console.log('PASS blocked exploration destinations are released rather than repeated forever');
}
for(const f of Object.values(D.factions)){assert(f.units.some(u=>u.role==='scout'),'scout available for '+f.id);}
{// Once everything in reach is explored the scout keeps patrolling, and the stalest enemy outpost is revisited first.
 const g=arena(false),p=g.players[0],u=g.spawnUnit('humans_u1',0,10,10);p.explored.fill(1);const far=g.entities.find(e=>e.owner===1);p.knowledge[far.id]={...far,seenAt:0};
 g.updateVision();g.order([u.id],{kind:'explore'});g.time=400;const start={x:u.x,y:u.y};let moved=0,last={x:u.x,y:u.y},nearOutpost=false;
 for(let i=0;i<1200;i++){g.tick(.1);moved+=Math.hypot(u.x-last.x,u.y-last.y);last={x:u.x,y:u.y};if(Math.hypot(u.x-far.x,u.y-far.y)<16)nearOutpost=true;}
 assert(u.autoExplore,'still exploring');assert(moved>40,'scout keeps moving once the map is explored ('+moved.toFixed(0)+' tiles)');assert(nearOutpost,'scout rechecks the known enemy building');
 console.log('PASS explored map: scout keeps patrolling stale ground and rechecks the known enemy outpost');
}
