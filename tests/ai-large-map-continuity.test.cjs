'use strict';
const assert=require('node:assert/strict'),AI=require('../src/ai'),D=require('../src/data'),C=require('../src/ai-combat'),{Game}=require('../src/simulation');
for(const elapsed of [0,7200,14400])for(const id of AI.playableIds){
 const cfg=AI.configFor(id),u={id:1,type:'humans_u2',kind:'unit',owner:0,x:20,y:20,hp:100,maxHp:100,order:null},p={id:0,home:{x:10,y:10},aiState:{},knowledge:{}};
 const g={time:100+elapsed,n:700,def:e=>D.units[e.type],order:(ids,o)=>{u.order=o;},blocked:()=>false,visible:()=>false};
 const ctx={config:cfg,military:[u],workers:[],targets:[],knownEnemies:[],enemy:[]};
 u.aiScoutUntil=200+elapsed;u.aiScoutGoal={x:600,y:600,key:'far'};u.aiScoutStarted=1+elapsed;u.aiScoutProgressAt=60+elapsed;u.aiScoutLast={x:18,y:18};
 AI.scout(g,p,ctx);assert.equal(u.aiScoutGoal?.key,'far',id+' must retain a progressing long journey');assert.equal(u.aiScoutProgressAt,100+elapsed);assert.equal(u.order.kind,'move');
}
console.log('PASS all playable tiers retain moving scouts beyond the old 40-second limit');
for(const size of [100,200,300,400,500,600,700]){
 const p={id:0,home:{x:12,y:12},aiState:{},explored:new Uint8Array(size*size)};for(let y=10;y<30;y++)for(let x=10;x<30;x++)p.explored[y*size+x]=1;
 const u={id:1,type:'humans_u2',x:20,y:20},ctx={config:AI.configFor('relaxed'),targets:[],enemy:[],military:[u],workers:[]};let calls=0;
 let labels=0;const g={n:size,time:100,blocked:()=>false,navRegions:()=>({label:()=>++labels===1?2:1}),regionsFrom:()=>new Set([1]),path:()=>{calls++;throw Error('Frontier checks must not run A*');}};
 const q=AI.explorationGoal(g,p,u,ctx);assert(q,'Reachable frontier after blocked first choice at '+size);assert(labels>=2);assert.equal(calls,0,'Connectivity avoids path probes');
}
console.log('PASS all seven map sizes skip unreachable frontier candidates with bounded path probes');
const g=new Game({size:100,seed:42,factions:['humans','humans']});g.entities=[];g.map.forEach(t=>{t.water=false;t.height=0;});g.players.forEach(p=>p.ai=false);g.rebuildNav();
const p=g.players[0];p.home={x:10,y:10};const u=g.spawnUnit('humans_u2',0,50,50),target=g.spawnBuilding('humans_b2',1,90,90,true);g.updateVision();
for(const elapsed of [0,7200,14400])for(const id of AI.playableIds){g.options.difficulty=id;p.aiDifficulty=id;p.aiState={};p.operation={phase:'advance',ids:[u.id],initial:1,target:{id:target.id,x:90,y:90},rally:{x:10,y:10},changed:0,progressAt:490+elapsed,lastProgress:{x:45,y:45}};g.time=500+elapsed;u.order={kind:'attackMove',x:90,y:90};C.operationStep(g,p,[]);assert(p.operation,id+' must not cancel a moving army by total elapsed time');}
console.log('PASS long offensives remain active while progressing');
for(const id of AI.playableIds){
 g.time=8200;p.aiDifficulty=id;p.operation=null;p.aiState={};p.knowledge={};g.entities=[];g.spawnBuilding('humans_b0',0,10,10,true);const soldiers=[g.spawnUnit('humans_u2',0,15,15),g.spawnUnit('humans_u2',0,16,15)];g.updateVision();
 const ctx=AI.context(g,p);ctx.targets=[];const before=[...p.stock];AI.competences.huntSweep(g,p,ctx,AI.configFor(id));assert(soldiers.every(u=>u.order?.kind==='attackMove'),id+' dispatches an idle search patrol');assert.deepEqual(p.stock,before);
 const goal={x:soldiers[0].order.x,y:soldiers[0].order.y};g.time+=20;soldiers.forEach(u=>u.x+=1.1);AI.competences.huntSweep(g,p,ctx,AI.configFor(id));assert.equal(soldiers[0].order.x,goal.x);assert.equal(soldiers[0].order.y,goal.y,'Do not redirect a marching patrol');
}
console.log('PASS every playable tier dispatches and retains idle search patrols without free resources');
{
 p.explored.fill(1);g.forgetExploredCount(p);p.aiState={};g.time=8400;const u=g.entities.find(e=>e.kind==='unit'),ctx=AI.context(g,p);ctx.targets=[];
 const q=AI.explorationGoal(g,p,u,ctx);assert(q?.key.startsWith('revisit:'),'Search already charted ground when no enemy location is known');assert(!g.visible(p.id,q));
}
console.log('PASS fully charted maps still receive reconnaissance of unseen areas');
