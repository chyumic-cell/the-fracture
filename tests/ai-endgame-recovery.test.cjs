'use strict';
const assert=require('node:assert/strict'),{Game}=require('../src/simulation'),A=require('../src/ai'),E=require('../src/ai-economy');
function arena(){const g=new Game({size:100,seed:42,difficulty:'challenging',factions:['humans','machines']});g.entities=[];g.map.forEach(t=>Object.assign(t,{water:false,height:0}));g.players.forEach(p=>{p.ai=false;p.knowledge={};});g.players[0].home={x:12,y:12};g.time=8200;return g;}
function chart(g){g.rebuildNav();g.updateVision();for(const p of g.players){p.explored.fill(1);p.knownNav.set(g.nav);p.knownTiles.fill(0);}g.pathCache?.clear();}
{
 const g=arena(),p=g.players[0],u=g.spawnUnit('humans_u2',0,30,30),foe=g.spawnUnit('humans_u0',1,37,30);chart(g);const ctx=A.context(g,p);assert(ctx.enemy.some(e=>e.id===foe.id));A.competences.huntSweep(g,p,ctx,ctx.config);assert.equal(u.order?.kind,'attackMove');assert.equal(u.order.x,foe.x,'a lone soldier pursues a seen surviving worker');
 foe.x=85;foe.y=85;u.order=null;p.aiState={};g.updateVision();const hidden=A.context(g,p);assert(!hidden.enemy.some(e=>e.id===foe.id));A.competences.huntSweep(g,p,hidden,hidden.config);assert(u.order?.x!==foe.x||u.order?.y!==foe.y,'unseen survivor is not tracked');
 console.log('PASS lone survivors are pursued only from visible intelligence');
}
{
 const g=arena(),p=g.players[0],u=g.spawnUnit('humans_u2',0,30,30);chart(g);u.order={kind:'attackMove',x:80,y:80};p.aiState={frontierPatrols:[{x:80,y:80,key:'old',ids:[u.id],last:{x:30,y:30},progressAt:8000}],scoutVisited:{}};
 const ctx=A.context(g,p);A.competences.huntSweep(g,p,ctx,ctx.config);assert(u.order?.kind==='attackMove');assert(u.order.x!==80||u.order.y!==80,'expired patrol receives a fresh search destination');assert(p.aiState.scoutVisited.old>g.time);console.log('PASS stalled patrol releases its old movement and resumes searching');
}
{
 const g=arena(),p=g.players[0];p.stock=[1000,1000,1000,1000];const w=g.spawnUnit('humans_u0',0,70,70);g.spawnBuilding('machines_b0',1,90,90,true);chart(g);const before=p.stock[0];
 for(let i=0;i<20&&!g.entities.some(e=>e.owner===0&&e.kind==='building');i++){E.step(g,p,A.context(g,p));g.time+=3;}
 const hq=g.entities.find(e=>e.owner===0&&g.def(e)?.kind==='hq');assert(hq,'escaped worker orders a replacement headquarters');assert(Math.hypot(hq.x-w.x,hq.y-w.y)<20);assert.equal(p.stock[0],before-g.def(hq).cost[0]);assert(Math.hypot(p.home.x-w.x,p.home.y-w.y)<1);console.log('PASS escaped worker rebuilds near its new position using ordinary funds');
}
{
 const g=arena(),p=g.players[0],hq=g.spawnBuilding('humans_b0',0,12,12,true);p.stock=[50,0,0,0];g.options.startingResources=false;chart(g);E.step(g,p,A.context(g,p));assert.equal(hq.queue[0]?.type,'humans_u0');assert.equal(p.stock[0],0);E.step(g,p,A.context(g,p));assert.equal(hq.queue.length,1);console.log('PASS last-worker replacement takes priority without free resources or duplicate queues');
}
{
 const g=arena(),p=g.players[0];p.stock=[1000,1000,1000,1000];g.spawnUnit('humans_u0',0,50,50);chart(g);const real=g.path;let probes=0;g.path=function(){probes++;return [];};
 E.step(g,p,A.context(g,p));const scans=JSON.stringify(p.aiState.economy.buildScans);assert(probes<=3,'construction path probes are bounded: '+probes);assert(probes>0);probes=0;g.time+=3;E.step(g,p,A.context(g,p));assert(probes<=3);assert.notEqual(JSON.stringify(p.aiState.economy.buildScans),scans,'site search resumes rather than restarting');g.path=real;console.log('PASS failed construction searches have bounded path work and resume on later updates');
}


{
 const g=arena(),p=g.players[0],u=g.spawnUnit('humans_u2',0,30,30),foe=g.spawnUnit('humans_u0',1,37,30);chart(g);p.stock=[0,0,0,0];
 for(let i=0;i<800&&g.winner===null;i++){if(i%8===0)A.step(g,p);g.tick(.15);}
 assert.equal(g.winner,0,'full AI finishes the last seen worker with its lone soldier');assert(foe.hp<=0);console.log('PASS full AI loop wins by destroying the last surviving enemy unit');
}

{const g=arena(),p=g.players[0];p.faction='machines';p.stock=[0,0,0,0];const drone=g.spawnUnit('machines_u2',0,30,30),foe=g.spawnUnit('humans_u0',1,34,30);chart(g);const ctx=A.context(g,p);assert(ctx.military.includes(drone),'stranded armed constructor remains available for combat');A.competences.huntSweep(g,p,ctx,ctx.config);assert.equal(drone.order?.kind,'attackMove');assert.equal(drone.order.x,foe.x);p.stock=[500,500,500,500];const rebuilding=A.context(g,p);assert(rebuilding.workers.includes(drone),'funded recovery reserves the constructor again');console.log('PASS workerless Machine survivor attacks while recovery is unfunded and returns to construction when affordable');}
