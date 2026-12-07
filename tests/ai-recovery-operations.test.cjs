'use strict';
const assert=require('node:assert/strict'),{Game}=require('../src/simulation'),A=require('../src/ai'),E=require('../src/ai-economy'),C=require('../src/ai-combat');
function arena(){const g=new Game({size:80,seed:42,factions:['humans','machines'],difficulty:'challenging'});g.entities=[];g.map.forEach(t=>Object.assign(t,{water:false,height:0}));g.players.forEach(p=>{p.ai=false;p.stock=[3000,3000,3000,3000];p.knowledge={};});g.players[0].home={x:12,y:20};g.spawnBuilding('humans_b0',0,12,20,true);g.spawnBuilding('machines_b0',1,70,70,true);for(let i=0;i<3;i++)g.spawnUnit('humans_u0',0,15,23+i);g.time=300;chart(g);return g;}
function chart(g){g.rebuildNav();g.updateVision();for(const p of g.players){p.visible.fill(1);p.explored.fill(1);p.knownNav.set(g.nav);p.knownTiles.set(g.map.map(t=>t.height));}g.pathCache?.clear();}
{
 const g=arena(),p=g.players[0],hq=g.entities.find(e=>e.owner===0&&g.def(e)?.kind==='hq');hq.hp=hq.maxHp*.4;
 const enemy=g.spawnUnit('machines_u2',1,10,20);chart(g);p.knowledge.supply={id:'supply',kind:'resource',resource:0,amount:5000,hp:1,x:50,y:20};p.visible[20*g.n+50]=0;
 const before=[...p.stock];E.evacuate(g,p,A.context(g,p));assert(p.aiState.evacuation,'funded threatened town sends a construction party');
 const b=g.entity(p.aiState.evacuation.building);assert(Math.hypot(b.x-hq.x,b.y-hq.y)>25);assert.deepEqual(p.stock,before.map((v,r)=>v-g.def(b).cost[r]));
 const ids=[...p.aiState.evacuation.ids];enemy.hp=0;hq.hp=0;chart(g);
 for(let i=0;i<2400&&b.progress<1;i++){g.tick(.15);if(i%60===0)E.evacuate(g,p,A.context(g,p));}
 E.evacuate(g,p,A.context(g,p));assert(b.progress>=1,'builders physically complete the replacement HQ');assert.equal(p.home.x,b.x);assert(ids.every(id=>!g.entity(id).aiLogistics));assert.equal(p.defeatedAt,undefined);
 console.log('PASS paid evacuation completes a new town after the original HQ is destroyed');
}
{
 const g=arena(),p=g.players[0],hq=g.entities.find(e=>e.owner===0&&g.def(e)?.kind==='hq');hq.hp=hq.maxHp*.4;g.spawnUnit('machines_u2',1,10,20);chart(g);p.stock=[0,0,0,0];E.evacuate(g,p,A.context(g,p));assert(!p.aiState.evacuation);assert.deepEqual(p.stock,[0,0,0,0]);console.log('PASS evacuation grants no free resources or hidden-map destinations');
}
{
 const g=arena(),p=g.players[0],u=g.spawnUnit('humans_u2',0,30,30);chart(g);p.aiState={};p.operation={ids:[u.id],initial:1,phase:'advance',changed:0,progressAt:0,bestDistance:20,rally:{x:30,y:30},target:{x:50,y:30},flank:[]};
 C.operationStep(g,p,[]);assert.equal(p.operation,null,'stationary operation expires even without collision stuck flag');assert(p.attackAt>g.time&&p.attackAt<=g.time+15);console.log('PASS stalled assault releases its troops and schedules a fresh attack');
}

