'use strict';
// Upper-tier decision competences: economic judgement, finishing and timing.
// They must buy at normal prices through the normal queue, read only the
// player's own knowledge, and leave Standard (the baseline) untouched.
const assert=require('node:assert/strict'),D=require('../src/data.js'),{Game}=require('../src/simulation.js'),AI=require('../src/ai.js');
let count=0;function test(name,fn){fn();count++;console.log('PASS '+name);}
const flags=['goalRealism','spendDown','workforceSpend','huntSweep','armyAware','productionGrowth','economicTargeting','fieldControl','homeTowers','decoyFeint','timingPush','adaptivePush'];
function arena(){const g=new Game({size:48,seed:17,startPositions:'ring',factions:['humans','humans'],difficulty:'standard'});g.players.forEach(p=>p.ai=false);g.entities=[];g.map.forEach(t=>Object.assign(t,{water:false,height:0}));g.players.forEach((p,i)=>{p.home={x:i?42:5,y:i?42:5};p.knowledge={};p.visible.fill(0);p.explored.fill(0);p.knownNav.fill(0);p.knownTiles.fill(0);});g.spawnBuilding('humans_b0',0,5,5,true);g.spawnBuilding('humans_b0',1,42,42,true);g.rebuildNav();g.updateVision();return g;}

test('Standard stays fixed; upper-tier inheritance respects the active calibration boundary',()=>{
 const standard=AI.configFor('standard');for(const f of flags)assert(!standard[f],'Standard must stay the unmodified baseline: '+f);
 for(const id of ['gentle','relaxed','easy'])for(const f of flags)assert(!AI.configFor(id)[f],id+' must not exceed Standard with '+f);
 const upper=['standard','challenging','veteran','expert','master','nightmare','apocalypse'].map(AI.configFor);
 // Calibrate Challenging first; the user explicitly froze the other tiers until
 // this pair passes. Its new defensive skill has not yet been promoted upward.
 assert.equal(upper[1].homeTowers,true);assert(!upper[2].homeTowers);
 for(let i=1;i<upper.length;i++){for(const f of flags){if(i===2&&f==='homeTowers')continue;assert(!upper[i-1][f]||upper[i][f],upper[i].id+' lost '+f);}assert((upper[i].spendDownFloat||Infinity)<=(upper[i-1].spendDownFloat||Infinity));}
 for(const c of AI.levels)assert.deepEqual(c.economyRates,{gather:1,production:1});
});

test('Spend-down queues a combat unit at its normal price only when the bank is large',()=>{
 const g=arena(),p=g.players[0],b=g.spawnBuilding('humans_b2',0,10,6,true);g.rebuildNav();const config=AI.configFor('challenging'),ctx=AI.context(g,p);
 p.stock=[200,0,0,0];AI.competences.spendDown(g,p,ctx,config);assert.equal(b.queue.length,0,'a small bank is not spent down');
 p.stock=[400,50,0,0];const before=[...p.stock];AI.competences.spendDown(g,p,AI.context(g,p),config);assert.equal(b.queue.length,1);
 const u=D.units[b.queue[0].type];assert(!u.worker&&u.damage>0);assert.deepEqual(p.stock,before.map((v,i)=>v-u.cost[i]),'paid exactly the listed cost');
});

test('Goal realism shelves a savings goal whose missing resource has no income, but keeps a fundable one',()=>{
 const g=arena(),p=g.players[0],s=p.aiState={economy:{goal:'research:x',goalAt:0,goalCost:[100,0,0,200],failedSites:{}}};p.stock=[800,0,0,10];p.gathered=[500,0,0,0];
 const st={};for(let t=0;t<=40;t+=5){g.time=t;p.gathered[0]+=40;AI.competences.goalRealism(g,p,st);}
 assert.equal(s.economy.goal,null,'starved goal released');assert(s.economy.failedSites['research:x']>g.time);
 const h=arena(),q=h.players[0],e=q.aiState={economy:{goal:'research:y',goalAt:0,goalCost:[100,0,0,200],failedSites:{}}};q.stock=[800,0,0,10];q.gathered=[500,0,0,0];
 const st2={};for(let t=0;t<=40;t+=5){h.time=t;q.gathered[3]+=30;q.stock[3]+=30;AI.competences.goalRealism(h,q,st2);}
 assert.equal(e.economy.goal,'research:y','a goal with real income is kept');
});

test('Army-aware timing waits while the observed enemy army is stronger and the AI never reads hidden units',()=>{
 const run=hidden=>{const g=arena(),p=g.players[0];for(let i=0;i<3;i++)g.spawnUnit('humans_u2',0,12+i,12);if(hidden)for(let i=0;i<8;i++)g.spawnUnit('humans_u2',1,40-i,38);g.rebuildNav();g.updateVision();g.time=300;p.attackAt=0;AI.competences.armyAware(g,p,AI.context(g,p),AI.configFor('expert'));return p.attackAt;};
 assert.equal(run(false),run(true),'unseen enemies do not change the decision');
 const g=arena(),p=g.players[0];for(let i=0;i<3;i++)g.spawnUnit('humans_u2',0,12+i,12);for(let i=0;i<8;i++)g.spawnUnit('humans_u2',1,16+i*.4,14);g.rebuildNav();g.updateVision();g.time=300;p.attackAt=0;
 const ctx=AI.context(g,p);assert(ctx.knownEnemies.length>=8);AI.competences.armyAware(g,p,ctx,AI.configFor('expert'));assert(p.attackAt>g.time,'outnumbered army holds');
});

test('Hunt sweep sends idle troops toward reachable unseen ground when no enemy structure is known',()=>{
 const g=arena(),p=g.players[0];const us=[];for(let i=0;i<8;i++)us.push(g.spawnUnit('humans_u2',0,8+i%4,8+Math.floor(i/4)));g.rebuildNav();g.updateVision();g.time=400;p.knowledge={};
 const ctx=AI.context(g,p);ctx.targets=[];AI.competences.huntSweep(g,p,ctx,AI.configFor('veteran'));
 const moving=us.filter(u=>u.order?.kind==='attackMove');assert(moving.length>=4,'search groups dispatched');
 assert(new Set(moving.map(u=>u.order.face.toFixed(3))).size>=2,'separate groups head in different directions');assert(/Sweeping/.test(p.plan));
});
test('Field control stations a guard at an exposed own Ore collector',()=>{
 const g=arena(),p=g.players[0];g.spawnBuilding('humans_orewell',0,24,8,true);const us=[];for(let i=0;i<8;i++)us.push(g.spawnUnit('humans_u2',0,7+i%4,9+Math.floor(i/4)));g.rebuildNav();g.updateVision();g.time=300;
 AI.competences.fieldControl(g,p,AI.context(g,p),AI.configFor('expert'));const sent=us.filter(u=>u.order?.kind==='attackMove');assert(sent.length>=2&&sent.length<8,'part of the army guards the field');
});
test('Home towers are paid for at normal cost only against a stronger observed army',()=>{
 const g=arena(),p=g.players[0];g.spawnBuilding('humans_b2',0,3,16,true);g.spawnUnit('humans_u0',0,7,7);g.spawnUnit('humans_u2',0,8,8);for(let i=0;i<6;i++)g.spawnUnit('humans_u2',1,11+i*.4,11);g.rebuildNav();g.updateVision();g.time=300;p.stock=[500,0,0,0];
 const ctx=AI.context(g,p);assert(ctx.knownEnemies.length>=6);AI.competences.homeTowers(g,p,ctx,AI.configFor('master'));
 const tower=g.entities.find(e=>e.owner===0&&e.kind==='building'&&D.buildings[e.type].kind==='defense');assert(tower,'tower foundation placed');assert.equal(p.stock[0],500-D.buildings[tower.type].cost[0]);
 const h=arena(),q=h.players[0];h.spawnUnit('humans_u0',0,7,7);for(let i=0;i<8;i++)h.spawnUnit('humans_u2',0,8+i*.4,8);for(let i=0;i<3;i++)h.spawnUnit('humans_u2',1,11+i*.4,11);h.rebuildNav();h.updateVision();h.time=300;q.stock=[500,0,0,0];
 AI.competences.homeTowers(h,q,AI.context(h,q),AI.configFor('master'));assert(!h.entities.some(e=>e.owner===0&&e.kind==='building'&&D.buildings[e.type].kind==='defense'),'no tower when our army is stronger');
});
test('A decoy feint detaches a few fast troops toward a different known target and leaves the main force intact',()=>{
 const g=arena(),p=g.players[0];const force=[];for(let i=0;i<16;i++)force.push(g.spawnUnit('humans_u2',0,10+i%4,10+Math.floor(i/4)));g.rebuildNav();g.updateVision();g.time=300;
 p.operation={ids:force.map(u=>u.id),initial:16,phase:'assemble',changed:300,rally:{x:12,y:12},target:{id:1,x:42,y:42},flank:[]};
 const ctx=AI.context(g,p);ctx.targets=[{id:1,x:42,y:42,score:100},{id:2,x:42,y:15,score:60}];AI.competences.decoyFeint(g,p,ctx,AI.configFor('nightmare'));
 assert(p.aiFeint&&p.aiFeint.ids.length>=2&&p.aiFeint.ids.length<=4);assert.equal(p.aiFeint.target,2);assert.equal(p.operation.ids.length,16-p.aiFeint.ids.length);
 for(const id of p.aiFeint.ids)assert(!p.operation.ids.includes(id));
});
console.log('TOTAL '+count+' decision-competence groups passed');
